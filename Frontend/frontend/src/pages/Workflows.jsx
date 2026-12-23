import { CheckCircle2 } from 'lucide-react';
import { Badge, Card, Empty } from '../components/ui';

export default function Workflows({ data }) {
  return <>
<div className="grid two"><Card title="Execution pipeline"><div className="workflow">{data.steps.length?data.steps.map((s,i)=><div className="step" key={s.id}><div className={`stepicon ${s.status}`}>{s.status==='completed'?<CheckCircle2 size={20}/>:i+1}</div><div className="stepbody"><b>{s.label}</b><div><Badge value={s.status}/>{s.attempts!==undefined&&<span className="muted"> · {s.attempts} attempts</span>}</div>{s.handoff&&<small>Handoff → {s.handoff}</small>}</div></div>):<Empty/>}</div></Card><Card title="Handoffs & retries"><p className="muted">Trace agent-to-agent transitions and retry attempts from the backend.</p>{data.agents.flatMap(a=>a.handoffs.map(h=>`${a.name} → ${h}`)).map((h,i)=><div className="feed" key={i}><span className="dot info"/><div>{h}</div></div>)}{!data.agents.some(a=>a.handoffs.length)&&<Empty/>}</Card></div>
  </>;
}
