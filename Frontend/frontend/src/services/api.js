const base = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5050").replace(/\/$/, "");

async function call(path, options = {}) {
  const res = await fetch(`${base}/api${path}`, { ...options, headers: { "Content-Type": "application/json" } });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) throw new Error(body?.error?.message || `Backend returned HTTP ${res.status}`);
  return body.data;
}

export async function createTask(title, description) {
  const issue = await call("/issues", { method: "POST", body: JSON.stringify({ title, body: description }) });
  const run = await call("/runs", { method: "POST", body: JSON.stringify({ issueId: issue.id }) });
  return { issueId: issue.id, runId: run.id };
}

const iso = (t) => (t ? t.replace(" ", "T") + "Z" : null);
const map = { succeeded: "completed", running: "active", queued: "pending", triaged: "active", assigned: "active", in_progress: "active" };
const st = (s) => map[s] || s;
const secs = (r) => r?.started_at ? Math.max(0, Math.round(((r.completed_at ? new Date(iso(r.completed_at)) : new Date()) - new Date(iso(r.started_at))) / 1000)) : null;

export async function loadSnapshot(signal) {
  const [rawAgents, rawIssues, runs] = await Promise.all(["/agents", "/issues", "/runs"].map((p) => call(p, { signal })));
  const details = await Promise.all(runs.slice(0, 10).map((r) => call(`/runs/${r.id}`, { signal })));
  const events = details.flatMap((d) => d.events).sort((a, b) => a.id - b.id);
  const issueOf = Object.fromEntries(runs.map((r) => [r.id, r.issue_id]));
  const names = Object.fromEntries(rawAgents.map((a) => [a.id, a.name]));
  const title = Object.fromEntries(rawIssues.map((i) => [i.id, i.title]));
  const order = ["triage-agent", "priority-agent", "assignment-agent", "execution-agent", "validation-agent"];
  const latest = details[0];
  const done = new Set(latest?.events.filter((e) => e.event_type === "agent.completed").map((e) => e.agent_id));
  const firstOpen = order.find((id) => !done.has(id));

  const agents = order.map((id) => rawAgents.find((a) => a.id === id)).filter(Boolean).map((a, n) => {
    const count = events.filter((e) => e.agent_id === a.id && e.event_type === "agent.completed").length;
    const next = names[order[n + 1]];
    return { id: a.id, name: a.name, responsibility: a.role, status: a.status === "running" ? "active" : a.status,
      currentTask: title[a.current_issue_id] || null, lastActivity: iso(a.last_active_at), completed: count, failed: null,
      handoffs: count && next ? [next] : [] };
  });

  const issues = rawIssues.map((i) => ({ id: i.id, number: i.number ?? i.id.slice(0, 4), title: i.title, repository: i.repo,
    priority: i.priority, labels: i.labels, agent: names[i.assignee_agent_id] || "Unassigned", status: st(i.task_status),
    history: events.filter((e) => issueOf[e.run_id] === i.id).map((e) => e.message) }));

  const logs = events.map((e) => ({ id: String(e.id), timestamp: iso(e.created_at), runId: e.run_id.slice(0, 8),
    agent: names[e.agent_id] || "System", taskId: (issueOf[e.run_id] || "").slice(0, 4), type: e.event_type, message: e.message,
    severity: /failed|dead_letter/.test(e.event_type) ? "error" : /retry/.test(e.event_type) ? "warning" : "info" }));

  const steps = latest ? order.map((id) => ({ id, label: names[id],
    status: done.has(id) ? "completed" : latest.status === "failed" && id === firstOpen ? "failed" : "pending" })) : [];

  let ok = 0, bad = 0;
  const activity = [...runs].reverse().filter((r) => r.completed_at).map((r) => {
    if (r.status === "succeeded") ok++; if (r.status === "failed") bad++;
    return { label: r.completed_at.slice(11, 16), completed: ok, failed: bad };
  });
  const hours = {};
  events.forEach((e) => { const h = e.created_at.slice(11, 13) + ":00"; hours[h] = (hours[h] || 0) + 1; });

  const recoveryLines = logs.filter((l) => /retry|dead_letter|resum/i.test(l.type + l.message)).map((l) => `${l.runId}: ${l.message}`);
  const completed = issues.filter((i) => i.status === "completed").length;
  const failed = issues.filter((i) => i.status === "failed").length;
  const pending = issues.length - completed - failed;
  const retried = details.find((d) => d.retry_count > 0);

  return {
    runId: latest ? latest.id.slice(0, 8) : null, status: latest ? st(latest.status) : "idle", durationSeconds: secs(latest),
    agents, issues, logs, steps, activity, timeline: Object.entries(hours).map(([time, n]) => ({ time, events: n })),
    quality: { gate: null, lastAnalysis: null, bugs: null, smells: null, coverage: null, duplications: null, issues: null, url: null },
    recovery: { runId: retried?.id.slice(0, 8) || null, checkpoint: iso(details.find((d) => d.checkpoint)?.updated_at),
      completed, pending, interruptedTask: retried ? title[retried.issue_id] : null,
      status: retried ? (retried.status === "succeeded" ? "Recovered" : st(retried.status)) : null,
      timestamp: iso(retried?.completed_at), events: recoveryLines },
    report: issues.length ? { start: iso(runs.at(-1)?.created_at), end: iso(latest?.completed_at), durationSeconds: secs(latest),
      completed, failed, pending, handoffs: [], recovery: recoveryLines,
      problems: details.filter((d) => d.error).map((d) => d.error),
      nextActions: issues.filter((i) => i.status === "failed").map((i) => `Investigate: ${i.title}`) } : null,
    capabilities: { start: false, stop: false, resume: false, logExport: true, reportExport: true },
  };
}

const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const lists = (v, keys) => isObj(v) && keys.every((k) => Array.isArray(v[k]));
export function isSnapshot(v) {
  if (!isObj(v) || !lists(v, ["agents", "issues", "logs", "steps", "activity", "timeline"])) return false;
  return typeof v.status === "string" && isObj(v.quality) && isObj(v.capabilities) && lists(v.recovery, ["events"]);
}
