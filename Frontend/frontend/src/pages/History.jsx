import { Badge, Card, Empty, DownloadButton, SearchBox, Select } from '../components/ui';
import { fmt, exportFile } from '../components/format';

export default function History({ data, logs, query, setQuery, filter, setFilter, agentFilter, setAgentFilter, runFilter, setRunFilter }) {
  return <>
<Card title="Timestamped execution logs" extra={data.capabilities.logExport&&<DownloadButton label="Export JSON" onClick={()=>exportFile('taskforge-logs.json',logs)}/>}><div className="filters"><SearchBox value={query} onChange={setQuery} placeholder="Search messages, task IDs, events…"/><Select value={filter} onChange={setFilter} options={['all','info','warning','error']}/><Select value={agentFilter} onChange={setAgentFilter} options={['all',...new Set(data.logs.map(l=>l.agent))]}/><Select value={runFilter} onChange={setRunFilter} options={['all',...new Set(data.logs.map(l=>l.runId))]}/></div><div className="tablewrap"><table><thead><tr><th>Timestamp</th><th>Run ID</th><th>Agent</th><th>Task</th><th>Event</th><th>Message</th><th>Severity</th></tr></thead><tbody>{logs.map(l=><tr key={l.id}><td>{fmt(l.timestamp)}</td><td>{l.runId}</td><td>{l.agent}</td><td>{l.taskId}</td><td><code>{l.type}</code></td><td>{l.message}</td><td><Badge value={l.severity}/></td></tr>)}</tbody></table>{!logs.length&&<Empty text="No logs match your filters."/>}</div></Card>
  </>;
}
