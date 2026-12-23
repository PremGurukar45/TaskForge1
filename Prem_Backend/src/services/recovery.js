import { logStep } from "./runLog.js";
import { getDatabase } from "../database/database.js";
import { loadLatestCheckpoint } from "../persistence/checkpointStore.js";
import { runWorkflowWithRetries } from "./retryManager.js";

export async function recoverInterruptedRuns() {
  const db = getDatabase();
  const runs = db.prepare(
    "SELECT id FROM workflow_runs WHERE status IN ('running', 'queued')"
  ).all();

  for (const { id } of runs) {
    try {
      const checkpoint = await loadLatestCheckpoint(id);
      db.prepare(`
        INSERT INTO workflow_events (run_id, event_type, message, data_json)
        VALUES (?, 'workflow.recovered', ?, ?)
      `).run(
        id,
        checkpoint ? "Recovering from checkpoint" : "Restarting without checkpoint",
        JSON.stringify({ checkpointId: checkpoint?.id ?? null })
      );
      console.log(`Recovering run ${id}`);
      logStep(id, "workflow.recovered", "Recovering interrupted run");
      await runWorkflowWithRetries(id, { resume: Boolean(checkpoint) });
    } catch (error) {
      console.error(`Recovery failed for ${id}:`, error.message);
    }
  }
}
