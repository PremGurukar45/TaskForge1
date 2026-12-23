"use strict";
import { useMemo, useState } from "react";
import { AlertCircle, Bot, Github, GitBranch, HardDrive, LayoutDashboard, RefreshCw, ShieldCheck, Terminal, FileText, WifiOff } from "lucide-react";
import { Badge, Empty } from "./components/ui";
import { useSnapshot } from "./hooks/useSnapshot";
import NewTask from "./components/NewTask";
import Dashboard from "./pages/Dashboard";
import Agents from "./pages/Agents";
import Issues from "./pages/Issues";
import Workflows from "./pages/Workflows";
import Quality from "./pages/Quality";
import Recovery from "./pages/Recovery";
import History from "./pages/History";
import MorningReport from "./pages/MorningReport";
const nav = [{ name: "Overview", icon: LayoutDashboard }, { name: "Agents", icon: Bot }, { name: "GitHub Issues", icon: Github }, { name: "Workflow", icon: GitBranch }, { name: "Quality", icon: ShieldCheck }, { name: "Recovery", icon: HardDrive }, { name: "Run Logs", icon: Terminal }, { name: "Morning Report", icon: FileText }];
const descriptions = { Overview: "", Agents: "Live status and handoff history for all five autonomous agents.", "GitHub Issues": "Search, filter, and inspect issue execution history.", Workflow: "Follow each stage from issue intake to morning reporting.", Quality: "Review actual SonarQube metrics when the backend provides them.", Recovery: "Inspect checkpoint persistence and interruption recovery evidence.", "Run Logs": "Search and export timestamped agent execution events.", "Morning Report": "Review overnight outcomes, incidents, and next actions." };
export default function App() {
  const [page, setPage] = useState("Overview");
  const [isDemo, setDemo] = useState(import.meta.env.VITE_DEMO_MODE === "true");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [agentFilter, setAgentFilter] = useState("all");
  const [runFilter, setRunFilter] = useState("all");
  const [selectedIssue, setSelectedIssue] = useState(null);
  const { data, loading, error, reload } = useSnapshot(isDemo);
  const issues = useMemo(() => data?.issues.filter((i) => `${i.number} ${i.title} ${i.repository} ${i.labels.join(" ")} ${i.agent}`.toLowerCase().includes(query.toLowerCase()) && (filter === "all" || i.status === filter)) ?? [], [data, query, filter]);
  const logs = useMemo(() => data?.logs.filter((l) => `${l.message} ${l.type} ${l.taskId} ${l.runId}`.toLowerCase().includes(query.toLowerCase()) && (filter === "all" || l.severity === filter) && (agentFilter === "all" || l.agent === agentFilter) && (runFilter === "all" || l.runId === runFilter)) ?? [], [data, query, filter, agentFilter, runFilter]);
  const changePage = (p) => {
    setPage(p);
    setQuery("");
    setFilter("all");
    setAgentFilter("all");
    setRunFilter("all");
  };
  return <div className="app"><header className="topbar"><div className="brand"><div className="brandicon"><Bot size={22} /></div><div><b>TaskForge</b><small>Night Shift Hackathon</small></div></div><div className="top-actions"><button className="button secondary" onClick={() => {
    sessionStorage.clear();
    location.reload();
  }}>Sign out</button><span className={`mode ${isDemo ? "demo" : "live"}`}>{isDemo ? "Demo data" : error ? "Disconnected" : "Live"}</span><label className="switchlabel"><input type="checkbox" checked={isDemo} onChange={(e) => {
    setDemo(e.target.checked);
    setSelectedIssue(null);
    changePage(page);
  }} />Demo</label>{!isDemo && <button className="iconbtn" disabled={loading} onClick={() => reload()} aria-label="Refresh"><RefreshCw size={18} /></button>}</div></header><nav className="tabs" aria-label="Main navigation">{nav.map(({ name, icon: Icon }) => <button key={name} className={`navitem ${page === name ? "selected" : ""}`} aria-current={page === name ? "page" : void 0} onClick={() => changePage(name)}><Icon size={17} /><span>{name}</span></button>)}</nav><main className="main"><div className="content"><div className="pageheading"><div><h1>{page === "Overview" ? "Mission Control" : page}</h1><p>{page === "Overview" ? "Monitor autonomous execution, agent handoffs, and verifiable evidence." : descriptions[page]}</p></div>{data && <div className="run-pill"><span className="pulse" /> {data.runId ?? "No run"} <Badge value={data.status} /></div>}</div>{isDemo && <div className="notice"><AlertCircle size={18} /><div><b>Demonstration mode</b><span> All activity, timestamps, durations and quality metrics shown here are deterministic sample data, not hackathon execution evidence.</span></div></div>}{loading && <div className="state"><RefreshCw className="spin" /> Connecting to backend…</div>}{error && !isDemo && <div className="state error"><WifiOff size={28} /><h3>Live backend unavailable</h3><p>{error}</p><button className="button" onClick={() => reload()}>Retry connection</button><button className="button secondary" onClick={() => setDemo(true)}>Explore demo data</button></div>}{!loading && !error && !data && <Empty text="No live run data is available." />}{data && <>
{!isDemo && (page === "Overview" || page === "GitHub Issues") && <NewTask onCreated={reload} />}
{page === "Overview" && <Dashboard data={data} changePage={changePage} setSelectedIssue={setSelectedIssue} />}
{page === "Agents" && <Agents data={data} />}
{page === "GitHub Issues" && <Issues {...{ issues, query, setQuery, filter, setFilter, selectedIssue, setSelectedIssue }} />}
{page === "Workflow" && <Workflows data={data} />}
{page === "Quality" && <Quality data={data} />}
{page === "Recovery" && <Recovery data={data} />}
{page === "Run Logs" && <History {...{ data, logs, query, setQuery, filter, setFilter, agentFilter, setAgentFilter, runFilter, setRunFilter }} />}
{page === "Morning Report" && <MorningReport data={data} />}
</>}</div><footer>TaskForge · Night Shift Hackathon <span>{isDemo ? "Sample data only" : "Backend evidence view"}</span></footer></main></div>;
}
