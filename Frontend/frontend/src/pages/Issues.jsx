import { Badge, Card, Empty, SearchBox, Select } from '../components/ui';

export default function Issues({ issues, query, setQuery, filter, setFilter, selectedIssue, setSelectedIssue }) {
  return <>
<Card title="Issue queue" extra={<span className="muted">{issues.length} issues</span>}><div className="filters"><SearchBox value={query} onChange={setQuery} placeholder="Search issues, labels, repositories…"/><Select value={filter} onChange={setFilter} options={['all','active','pending','completed','failed']}/></div><div className="tablewrap"><table><thead><tr><th>Issue</th><th>Repository</th><th>Priority</th><th>Labels</th><th>Assigned agent</th><th>Status</th></tr></thead><tbody>{issues.map(i=><tr key={i.id} className="clickrow" onClick={()=>setSelectedIssue(selectedIssue===i.id?null:i.id)}><td><button className="rowbtn" aria-expanded={selectedIssue===i.id}>#{i.number} {i.title}</button>{selectedIssue===i.id&&<div className="history"><b>Execution history</b>{i.history.map((h,j)=><p key={j}>• {h}</p>)}</div>}</td><td>{i.repository}</td><td><Badge value={i.priority}/></td><td>{i.labels.map(l=><span className="tag" key={l}>{l}</span>)}</td><td>{i.agent}</td><td><Badge value={i.status}/></td></tr>)}</tbody></table>{!issues.length&&<Empty text="No issues match your filters."/>}</div></Card>
  </>;
}
