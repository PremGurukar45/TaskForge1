import { FileText } from 'lucide-react';
import { Card, Empty, DownloadButton, Lines } from '../components/ui';
import { fmt, val, duration, exportFile } from '../components/format';

export default function MorningReport({ data }) {
  return <>
{(data.report?(r=>{const total=(r.completed??0)+(r.failed??0)+(r.pending??0);const parts=[['Completed',r.completed,'completed'],['Failed',r.failed,'failed'],['Pending',r.pending,'pending']];return <div className="report">
<section className="hero"><div className="herotop"><div><h2>{val(r.completed)} of {total} tasks completed overnight</h2><p>{val(r.failed)} failed, {val(r.pending)} pending. Quality: {val(r.quality)}.</p></div><div className="clock"><strong>{duration(r.durationSeconds)}</strong><span>elapsed</span></div></div>
<div className="outcome" aria-hidden="true">{parts.map(([name,n,c])=><i key={name} className={c} style={{flexGrow:n??0}}/>)}</div><div className="legend">{parts.map(([name,n,c])=><span key={name}><i className={c}/>{name}: <b>{val(n)}</b></span>)}</div>
<div className="herotop"><p>Started {fmt(r.start)}<br/>{r.end?`Ended ${fmt(r.end)}`:'End time not recorded'}</p><div className="controls"><button className="button" onClick={()=>window.print()}><FileText size={16}/>Save as PDF</button>{data.capabilities.reportExport&&<DownloadButton label="Export JSON" onClick={()=>exportFile('taskforge-report.json',r)}/>}</div></div></section>
<div className="grid two"><Card title="Do these next"><ol className="actions">{r.nextActions.map((x,i)=><li key={i}>{x}</li>)}</ol>{!r.nextActions.length&&<Empty/>}</Card><Card title="Problems encountered"><div className="problems"><Lines items={r.problems}/></div></Card><Card title="Recovery events"><ul className="track">{r.recovery.map((x,i)=><li key={i}>{x}</li>)}</ul>{!r.recovery.length&&<Empty/>}</Card><Card title="Agent handoffs"><ul className="track">{r.handoffs.map((x,i)=><li key={i}>{x}</li>)}</ul>{!r.handoffs.length&&<Empty/>}</Card></div></div>})(data.report):<Empty text="Morning report not yet generated."/>)}
  </>;
}
