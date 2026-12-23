"use strict";
import { AlertCircle, Download, Search } from "lucide-react";
export function Badge({ value }) {
  const c = /completed|passed|recovered|info/i.test(value) ? "good" : /failed|error|critical/i.test(value) ? "bad" : /active|warning|high|recovering/i.test(value) ? "warn" : "neutral";
  return <span className={`badge ${c}`}>{value}</span>;
}
export function Card({ title, children, extra }) {
  return <section className="card"><div className="cardhead"><h2>{title}</h2>{extra}</div>{children}</section>;
}
export function Empty({ text = "No records available." }) {
  return <div className="empty"><AlertCircle size={24} /><p>{text}</p></div>;
}
export function Metric({ label, value, icon: Icon, sub }) {
  return <div className="metric"><div className="metric-top"><span>{label}</span><Icon size={18} /></div><strong>{value}</strong>{sub && <small>{sub}</small>}</div>;
}
export function DownloadButton({ onClick, label }) {
  return <button className="button secondary" onClick={onClick}><Download size={15} />{label}</button>;
}
export function Detail({ label, value }) {
  return <div className="detail"><span>{label}</span><b>{value}</b></div>;
}
export function SearchBox({ value, onChange, placeholder }) {
  return <label className="search"><Search size={17} /><input aria-label="Search" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} /></label>;
}
export function Select({ value, onChange, options }) {
  return <select aria-label="Filter" value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o} value={o}>{o === "all" ? "All" : o}</option>)}</select>;
}
export function Lines({ items }) {
  return items.length ? <ul className="lines">{items.map((x, i) => <li key={i}>{x}</li>)}</ul> : <Empty />;
}
