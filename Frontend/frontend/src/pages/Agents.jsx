import { Badge, Card, Empty, Detail } from '../components/ui';
import { fmt, val } from '../components/format';

export default function Agents({ data }) {
  return <>
<div className="agentgrid">{data.agents.length?data.agents.map(a=><Card key={a.id} title={a.name} extra={<Badge value={a.status}/>}><p className="muted">{a.responsibility}</p><div className="detailgrid"><Detail label="Current task" value={val(a.currentTask)}/><Detail label="Last activity" value={fmt(a.lastActivity)}/><Detail label="Completed" value={val(a.completed)}/><Detail label="Failed" value={val(a.failed)}/></div><h3 className="sectionlabel">Handoff history</h3>{a.handoffs.length?<div className="tags">{a.handoffs.map((h,i)=><span className="tag" key={i}>{h}</span>)}</div>:<p className="muted">No handoffs recorded</p>}</Card>):<Empty/>}</div>
  </>;
}
