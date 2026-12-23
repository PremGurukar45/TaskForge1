import { Activity, AlertCircle, ClipboardList, ShieldCheck } from 'lucide-react';
import { Badge, Card, Metric, Detail } from '../components/ui';
import { fmt, val } from '../components/format';

export default function Quality({ data }) {
  return <>
<><div className="metrics"><Metric label="Quality gate" value={val(data.quality.gate)} icon={ShieldCheck}/><Metric label="Bugs" value={val(data.quality.bugs)} icon={AlertCircle}/><Metric label="Code smells" value={val(data.quality.smells)} icon={Activity}/><Metric label="Quality issues" value={val(data.quality.issues)} icon={ClipboardList}/></div><Card title="SonarQube Cloud analysis" extra={data.quality.url?<a className="link" href={data.quality.url} target="_blank" rel="noreferrer">Open project ↗</a>:<span className="muted">Project link unavailable</span>}><div className="detailgrid"><Detail label="Last analysis" value={fmt(data.quality.lastAnalysis)}/><Detail label="Coverage" value={data.quality.coverage===null?'Unavailable':`${data.quality.coverage}%`}/><Detail label="Duplications" value={data.quality.duplications===null?'Unavailable':`${data.quality.duplications}%`}/><Detail label="Gate status" value={<Badge value={val(data.quality.gate)}/>}/></div></Card></>
  </>;
}
