import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RUNS_DIR = process.env.RUNS_DIR ||
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../runs");

export function logStep(runId, type, message, agentId = null) {
  const dir = path.join(RUNS_DIR, runId);
  mkdirSync(dir, { recursive: true });
  const line = [new Date().toISOString(), type, agentId || "system",
    String(message).replace(/\s+/g, " ")].join(" | ");
  appendFileSync(path.join(dir, "run.log"), line + "\n");
}
