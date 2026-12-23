import { logStep } from "./runLog.js";
import { mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  AgentWorkflowRunner,
  OmegaRuntime,
  SqliteWorkflowRunStore,
  ToolRegistry,
  defineWorkflow,
  tool,
  toolStep,
  workflowRunStoreToolJournal,
} from "@future-agi/omega-core";

import { getDatabase, databasePath } from "../database/database.js";
import {
  saveCheckpoint,
  loadLatestCheckpoint,
} from "../persistence/checkpointStore.js";

const RUNS_DIR = process.env.RUNS_DIR ||
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../runs");

const CALCULATOR = `def calculate(a, op, b):
    for x in (a, b):
        if isinstance(x, bool) or not isinstance(x, (int, float)):
            raise TypeError("numbers only")
    if op == "+":
        return a + b
    if op == "-":
        return a - b
    if op == "*":
        return a * b
    if op == "/":
        if b == 0:
            raise ValueError("cannot divide by zero")
        return a / b
    raise ValueError("unknown operator")
`;

const CALCULATOR_TEST = `import unittest
from calculator import calculate

class CalculatorTest(unittest.TestCase):
    def test_operations(self):
        self.assertEqual(calculate(6, "+", 2), 8)
        self.assertEqual(calculate(6, "-", 2), 4)
        self.assertEqual(calculate(6, "*", 2), 12)
        self.assertEqual(calculate(6, "/", 2), 3)

    def test_bad_input(self):
        with self.assertRaises(ValueError):
            calculate(1, "/", 0)
        with self.assertRaises(TypeError):
            calculate("1", "+", 2)
        with self.assertRaises(ValueError):
            calculate(1, "^", 2)
`;

let storePromise;

async function getRunStore() {
  if (!storePromise) {
    storePromise = SqliteWorkflowRunStore.open(databasePath);
  }
  return storePromise;
}

function addEvent(db, runId, type, message, agentId = null, data = {}) {
  logStep(runId, type, message, agentId);
  db.prepare(`
    INSERT INTO workflow_events
      (run_id, event_type, agent_id, message, data_json)
    VALUES (?, ?, ?, ?, ?)
  `).run(runId, type, agentId, message, JSON.stringify(data));
}

function isSupported(issue) {
  return /calculator/i.test(`${issue.title} ${issue.body}`);
}

function createWorkflow(runId, issue, db, testConfig = {}) {
  const supported = isSupported(issue);
  const outDir = path.join(RUNS_DIR, runId, "output");

  const triage = tool({
    name: "triage_issue",
    description: "Classify a development issue.",
    annotations: { idempotent: true },
    execute: () => {
      const text = `${issue.title} ${issue.body}`.toLowerCase();

      const category =
        /security|injection|authentication|password/.test(text) ? "security" :
        /dashboard|frontend|interface/.test(text) ? "frontend" :
        /performance|speed|loading/.test(text) ? "performance" :
        /documentation|readme/.test(text) ? "documentation" :
        /bug|error|crash|fix/.test(text) ? "bug" : "feature";

      db.prepare(`
        UPDATE issues SET category = ?, task_status = 'triaged',
        updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run(category, issue.id);

      addEvent(db, runId, "agent.completed",
        `Issue classified as ${category}`, "triage-agent", { category });

      return { agent: "Triage Agent", category };
    },
  });

  const priority = tool({
    name: "prioritize_issue",
    description: "Determine issue priority.",
    annotations: { idempotent: true },
    execute: () => {
      const text = `${issue.title} ${issue.body}`.toLowerCase();

      const level =
        /injection|security breach|data loss/.test(text) ? "critical" :
        /authentication|login|crash|urgent/.test(text) ? "high" :
        /performance|feature|improve|add/.test(text) ? "medium" : "low";

      db.prepare(`
        UPDATE issues SET priority = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(level, issue.id);

      addEvent(db, runId, "agent.completed",
        `Priority set to ${level}`, "priority-agent", { priority: level });

      return { agent: "Priority Agent", priority: level };
    },
  });

  const assignment = tool({
    name: "assign_issue",
    description: "Assign the issue to the execution agent.",
    annotations: { idempotent: true },
    execute: () => {
      db.prepare(`
        UPDATE issues SET assignee_agent_id = 'execution-agent',
        task_status = 'assigned', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(issue.id);

      db.prepare(`
        UPDATE agents SET current_issue_id = ?,
        last_active_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
        WHERE id = 'assignment-agent'
      `).run(issue.id);

      addEvent(db, runId, "agent.completed",
        "Issue assigned to Execution Agent", "assignment-agent");

      return { agent: "Assignment Agent", assignedTo: "execution-agent" };
    },
  });

  const execution = tool({
    name: "execute_issue",
    description: "Run the TaskForge demonstration execution stage.",
    annotations: { idempotent: true },
    execute: () => {
      const currentRun = db.prepare(
        "SELECT retry_count FROM workflow_runs WHERE id = ?"
      ).get(runId);

      const failuresBeforeSuccess = Number(
        testConfig.failuresBeforeSuccess || 0
      );

      if (Number(currentRun?.retry_count || 0) < failuresBeforeSuccess) {
        throw new Error("Simulated execution failure for retry testing");
      }

      db.prepare(`
        UPDATE issues SET task_status = 'in_progress',
        updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run(issue.id);

      db.prepare(`
        UPDATE agents SET status = 'running',
        current_issue_id = ?, last_active_at = CURRENT_TIMESTAMP
        WHERE id = 'execution-agent'
      `).run(issue.id);

      if (!supported) {
        const note = "Unsupported task type: nothing was executed.";
        addEvent(db, runId, "agent.completed", note, "execution-agent", { mode: "unsupported" });
        return { agent: "Execution Agent", status: "unsupported", message: note };
      }

      mkdirSync(outDir, { recursive: true });
      writeFileSync(path.join(outDir, "calculator.py"), CALCULATOR);
      writeFileSync(path.join(outDir, "test_calculator.py"), CALCULATOR_TEST);

      const message = `Wrote calculator.py and test_calculator.py from a fixed template to ${outDir}`;
      addEvent(db, runId, "agent.completed", message, "execution-agent", { mode: "template", outDir });
      return { agent: "Execution Agent", status: "executed", message };
    },
  });

  const validation = tool({
    name: "validate_issue",
    description: "Validate and finalize the workflow.",
    annotations: { idempotent: true },
    execute: () => {
      const current = db.prepare(
        "SELECT category, assignee_agent_id FROM issues WHERE id = ?"
      ).get(issue.id);

      if (!current?.category || !current?.assignee_agent_id) {
        throw new Error("Issue validation failed");
      }

      let report = "Not validated: unsupported task type.";
      if (supported) {
        const check = spawnSync("python3", ["-m", "unittest", "-v"], { cwd: outDir, encoding: "utf8", timeout: 15000 });
        if (check.status !== 0) {
          throw new Error(`Tests failed: ${check.stderr || check.error?.message}`);
        }
        report = `Validation passed. ${check.stderr.match(/Ran \d+ tests?/)?.[0]}, exit code 0.`;
      }

      db.prepare("UPDATE issues SET task_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
        .run(supported ? "completed" : "blocked", issue.id);

      db.prepare(`
        UPDATE agents SET status = 'idle', current_issue_id = NULL,
        updated_at = CURRENT_TIMESTAMP
        WHERE id IN ('assignment-agent', 'execution-agent')
      `).run();

      addEvent(db, runId, "agent.completed", report, "validation-agent", { valid: supported });
      return { agent: "Validation Agent", valid: supported, report };
    },
  });

  const app = defineWorkflow({
    name: "TaskForge Multi-Agent Workflow",
    steps: [
      toolStep("triage", triage),
      toolStep("priority", priority),
      toolStep("assignment", assignment),
      toolStep("execution", execution),
      toolStep("validation", validation),
    ],
  });

  const registry = new ToolRegistry();
  app.tools.forEach((item) => registry.register(item));

  return { app, registry };
}

export async function executeWorkflow(runId, { resume = false } = {}) {
  const db = getDatabase();

  const run = db.prepare(
    "SELECT * FROM workflow_runs WHERE id = ?"
  ).get(runId);

  if (!run) throw new Error("Workflow run not found");

  const issue = db.prepare(
    "SELECT * FROM issues WHERE id = ?"
  ).get(run.issue_id);

  if (!issue) throw new Error("Workflow issue not found");

  try {
    db.prepare(`
      UPDATE workflow_runs SET status = 'running',
      started_at = COALESCE(started_at, CURRENT_TIMESTAMP),
      error = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(runId);

    addEvent(db, runId, "workflow.started",
      resume ? "Workflow resumed" : "Workflow started");

    const runStore = await getRunStore();
    const journal = workflowRunStoreToolJournal(runStore, runId);

    if (!journal) throw new Error("SQLite tool journal unavailable");

    const storedInput = JSON.parse(run.input_json || "{}");
    const { app, registry } = createWorkflow(
      runId, issue, db, storedInput
    );

    const runner = new AgentWorkflowRunner({
      runtime: new OmegaRuntime({ tools: registry }),
      journal,
      durability: "sync",
      onCheckpoint: async (checkpoint) => {
        await saveCheckpoint(runId, checkpoint);

        db.prepare(`
          UPDATE workflow_runs SET checkpoint_json = ?,
          current_step = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(
          JSON.stringify(checkpoint),
          checkpoint.nextNodeIds?.[0] || checkpoint.phase,
          runId
        );

        addEvent(db, runId, "workflow.checkpointed",
          `Checkpoint saved: ${checkpoint.phase}`,
          null,
          { checkpointId: checkpoint.id, superstep: checkpoint.superstep });

        const delay = Number(process.env.TASKFORGE_STEP_DELAY_MS || 0);
        if (delay > 0) await new Promise((done) => setTimeout(done, delay));
      },
    });

    const input = {
      input: JSON.stringify({
        issueId: issue.id,
        title: issue.title,
        body: issue.body,
      }),
    };

    let result;

    if (resume) {
      const checkpoint = await loadLatestCheckpoint(runId);
      if (!checkpoint) throw new Error("No resumable checkpoint found");

      result = await runner.resume(app.workflow, input, {
        checkpoint,
        runId,
      });
    } else {
      result = await runner.run(app.workflow, input);
    }

    let status = result.status === "succeeded" ? "succeeded" : "failed";
    const blocked = status === "succeeded" && !isSupported(issue);
    if (blocked) status = "waiting";

    db.prepare(`
      UPDATE workflow_runs SET status = ?,
      output_json = ?, current_step = NULL,
      completed_at = CURRENT_TIMESTAMP,
      updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(status, JSON.stringify(result.output ?? {}), runId);

    if (blocked) {
      db.prepare("UPDATE workflow_runs SET error = ? WHERE id = ?")
        .run("Blocked: unsupported task type", runId);
    }

    if (status === "failed") {
      db.prepare(`
        UPDATE issues SET task_status = 'failed',
        updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run(issue.id);
    }

    db.prepare(`
      UPDATE agents SET status = 'idle', current_issue_id = NULL,
      updated_at = CURRENT_TIMESTAMP
      WHERE id IN ('assignment-agent', 'execution-agent')
    `).run();

    addEvent(db, runId, "workflow.finished", `Workflow ${status}`);

    return result;
  } catch (error) {
    db.prepare(`
      UPDATE workflow_runs SET status = 'failed',
      error = ?, completed_at = CURRENT_TIMESTAMP,
      updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(error.message, runId);

    db.prepare(`
      UPDATE issues SET task_status = 'failed',
      updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(issue.id);

    db.prepare(`
      UPDATE agents SET status = 'idle', current_issue_id = NULL,
      updated_at = CURRENT_TIMESTAMP
      WHERE id IN ('assignment-agent', 'execution-agent')
    `).run();

    addEvent(db, runId, "workflow.failed", error.message);

    throw error;
  }
}
