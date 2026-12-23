import "dotenv/config";
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  AgentWorkflowRunner, OmegaRuntime, SqliteWorkflowRunStore, ToolRegistry,
  defineWorkflow, tool, toolStep, workflowRunStoreToolJournal,
} from "@future-agi/omega-core";
import { saveCheckpoint, loadLatestCheckpoint } from "../src/persistence/checkpointStore.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const runsDir = process.env.RUNS_DIR || path.resolve(root, "../runs");

function runTests() {
  const r = spawnSync("npm", ["test"], { cwd: root, encoding: "utf8", timeout: 120000 });
  const out = `${r.stdout}${r.stderr}`;
  const count = (key) => Number(out.match(new RegExp(`(?:ℹ|#) ${key} (\\d+)`))?.[1] ?? 0);
  return { exitCode: r.status, passed: count("pass"), failed: count("fail"), output: out.slice(-3000) };
}

async function nightly() {
  const runId = `nightly-${new Date().toLocaleDateString("en-CA")}`;
  const dir = path.join(runsDir, runId);
  mkdirSync(dir, { recursive: true });
  const file = (name) => path.join(dir, name);
  const log = (agent, message) => {
    const line = `${new Date().toISOString()} | ${agent} | ${message}`;
    console.log(line);
    appendFileSync(file("run.log"), line + "\n");
  };
  if (existsSync(file("report.md"))) return log("scheduler", "Already completed today, skipping");

  const analyst = tool({
    name: "repository_analyst",
    description: "Run the test suite and record findings.",
    annotations: { idempotent: true },
    execute: () => {
      log("repository-analyst", "Running tests");
      const result = runTests();
      writeFileSync(file("findings.json"), JSON.stringify(result, null, 2));
      log("repository-analyst", `Handoff saved: passed=${result.passed} failed=${result.failed}`);
      return { findings: "findings.json" };
    },
  });

  const maintainer = tool({
    name: "maintenance_validator",
    description: "Verify the analyst findings and write the morning report.",
    annotations: { idempotent: true },
    execute: () => {
      const found = JSON.parse(readFileSync(file("findings.json"), "utf8"));
      log("maintenance-validator", "Received findings, rerunning tests to verify");
      const check = runTests();
      const consistent = check.exitCode === found.exitCode && check.failed === found.failed;
      const healthy = consistent && check.exitCode === 0;
      writeFileSync(file("report.md"), [
        `# Morning report ${runId}`,
        `Generated: ${new Date().toISOString()}`,
        `Analyst: ${found.passed} passed, ${found.failed} failed, exit ${found.exitCode}`,
        `Validation: ${check.passed} passed, ${check.failed} failed, exit ${check.exitCode}`,
        `Status: ${healthy ? "HEALTHY" : "NEEDS ATTENTION"}`,
        "Code changes made: none",
      ].join("\n\n") + "\n");
      log("maintenance-validator", `Report written, healthy=${healthy}`);
      return { healthy };
    },
  });

  const app = defineWorkflow({
    name: "Nightly Repository Health",
    steps: [toolStep("analyze", analyst), toolStep("validate", maintainer)],
  });
  const registry = new ToolRegistry();
  app.tools.forEach((t) => registry.register(t));
  const store = await SqliteWorkflowRunStore.open(path.join(runsDir, "nightly.sqlite"));
  const runner = new AgentWorkflowRunner({
    runtime: new OmegaRuntime({ tools: registry }),
    journal: workflowRunStoreToolJournal(store, runId),
    durability: "sync",
    onCheckpoint: async (c) => {
      await saveCheckpoint(runId, c);
      log("checkpoint", `${c.phase} superstep=${c.superstep}`);
    },
  });
  const input = { input: runId };
  const checkpoint = await loadLatestCheckpoint(runId);
  log("scheduler", checkpoint ? "Resuming from checkpoint" : "Starting new run");
  const result = checkpoint
    ? await runner.resume(app.workflow, input, { checkpoint, runId })
    : await runner.run(app.workflow, input);
  log("scheduler", `Workflow ${result.status}`);
}

const at = process.env.NIGHTLY_AT || "02:00";
function schedule() {
  const [h, m] = at.split(":").map(Number);
  const next = new Date();
  next.setHours(h, m, 0, 0);
  if (next <= new Date()) next.setDate(next.getDate() + 1);
  console.log(`Next nightly run: ${next.toString()}`);
  setTimeout(() => nightly().catch(console.error).finally(schedule), next - new Date());
}

if (process.argv.includes("--now")) await nightly();
else schedule();
