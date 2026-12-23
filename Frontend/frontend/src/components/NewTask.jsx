import { useState } from 'react';
import { createTask } from '../services/api';
import { Card } from './ui';

export default function NewTask({ onCreated }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const box = { display: 'block', width: '100%', marginBottom: 10, padding: 10, borderRadius: 8, color: '#111', background: '#fff' };
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMessage('');
    try {
      const ids = await createTask(title, description);
      setMessage(`Saved. Task ${ids.issueId}, workflow ${ids.runId}`);
      setTitle(''); setDescription(''); onCreated();
    } catch (err) { setMessage(`Error: ${err.message}`); }
    setBusy(false);
  };
  return <Card title="Create task"><form onSubmit={submit}>
    <input style={box} aria-label="Task title" placeholder="Task title" value={title} onChange={e => setTitle(e.target.value)} required />
    <textarea style={box} aria-label="Description" placeholder="Description" rows={3} value={description} onChange={e => setDescription(e.target.value)} />
    <button className="button" disabled={busy}>{busy ? 'Submitting…' : 'Create task'}</button>
    {message && <p className="muted">{message}</p>}
  </form></Card>;
}
