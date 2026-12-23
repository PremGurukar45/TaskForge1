import { spawn } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = await mkdtemp(path.join(tmpdir(), "taskforge-crash-"));
const BASE = "http://localhost:5099/api";
const env = {
  ...process.env,
  PORT: "5099",
  TASKFORGE_DB_PATH: path.join(dir, "crash.sqlite"),
  RUNS_DIR: path.join(dir, "runs"),
  TASKFORGE_STEP_DELAY_MS: "3000",
};
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const log = (text) => console.log(new Date().toISOString(), text);
let server;

async function api(route, body) {
  const res = await fetch(BASE + route, body && {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await res.json()).data;
}

async function start() {
  server = spawn("node", ["src/server.js"], { env, stdio: "inherit" });
  for (let i = 0; i < 50; i++) {
    await sleep(200);
    if (server.exitCode !== null) break;
    try { await api("/health"); return; } catch {}
  }
  throw new Error("Server did not start");
}

async function waitFor(id, check) {
  for (let i = 0; i < 300; i++) {
    const run = await api("/runs/" + id);
    if (check(run)) return run;
    await sleep(200);
  }
  throw new Error("Timed out");
}

const done = (run, agent) => run.events.filter(
  (e) => e.event_type === "agent.completed" && e.agent_id === agent
).length;

try {
  await start();
  const issue = await api("/issues", { title: "Build a calculator" });
  const { id } = await api("/runs", { issueId: issue.id });
  await waitFor(id, (run) => done(run, "priority-agent") > 0);
  await sleep(1000);
  const before = await api("/runs/" + id);
  if (before.status !== "running") throw new Error("Run not running at kill time: " + before.status);

  const exited = new Promise((resolve) => server.once("exit", resolve));
  server.kill("SIGKILL");
  await exited;
  log("Server killed with SIGKILL at step: " + before.current_step);

  await start();
  log("Server restarted");
  const run = await waitFor(id, (r) => ["succeeded", "failed", "waiting"].includes(r.status));
  const agents = ["triage-agent", "priority-agent", "assignment-agent", "execution-agent", "validation-agent"];
  const counts = Object.fromEntries(agents.map((a) => [a, done(run, a)]));
  console.log(counts);
  const recovered = run.events.some((e) => e.event_type === "workflow.recovered");
  const passed = run.status === "succeeded" && recovered && Object.values(counts).every((n) => n === 1);
  log(`status=${run.status} recovered=${recovered}`);
  log(passed ? "CRASH TEST PASSED" : "CRASH TEST FAILED");
  log("Evidence folder: " + dir);
  process.exitCode = passed ? 0 : 1;
} finally {
  server?.kill("SIGKILL");
}
