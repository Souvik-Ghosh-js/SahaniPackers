'use client';
import { useState } from 'react';
import { Compass, Timer, ScanLine, Megaphone, ArrowRight } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { useDemoAccounts } from '../components/Layout.jsx';
import { F } from '../lib/format.js';

const Av = ({ name, id }) => { const hue = [...String(id)].reduce((s, c) => s + c.charCodeAt(0), 0) * 47 % 360; return <span className="avatar sm" style={{ background: `hsl(${hue} 45% 92%)`, color: `hsl(${hue} 50% 30%)` }}>{F.initials(name)}</span>; };

export default function Login() {
  const { login } = useStore();
  const acc = useDemoAccounts();
  const [tab, setTab] = useState('staff');
  const [err, setErr] = useState('');
  const [f, setF] = useState({ u: '', p: '', b: '', m: '' });
  const go = async (kind, body) => { setErr(''); const r = await login(kind, body); if (r.error) setErr(r.error); };
  const sla = acc?.sla || { ticket: 30, ping: 10 };
  const sw = t => { setTab(t); setErr(''); };
  return <div className="login">
    <div className="login-hero">
      <div className="brand"><div className="logo">SP</div><div><b>Sahani Packers & Movers</b><small>Kankurgachi, Kolkata</small></div></div>
      <div>
        <h1>Every move has one owner.<br />No missed calls, no missing items.</h1>
        <p className="lead-p">Owner, office, supervisors, crew and customers work from one shared record of every move.</p>
      </div>
      <div className="fixes">
        <div className="fix"><Compass size={18} /><b>One captain per job</b><small>Changing captain needs a written handover the new captain accepts.</small></div>
        <div className="fix"><Timer size={18} /><b>Callbacks can't be ignored</b><small>Unacknowledged after {sla.ticket} min, a request moves up to Ops, then Owner.</small></div>
        <div className="fix"><ScanLine size={18} /><b>Every item scanned</b><small>A move can't advance while any item is unaccounted for.</small></div>
        <div className="fix"><Megaphone size={18} /><b>Crew must answer pings</b><small>Unanswered after {sla.ping} min is marked missed and hits their score.</small></div>
      </div>
    </div>
    <div className="login-side"><div className="login-box">
      <h2>Sign in</h2>
      <p>Each role has its own login.</p>
      <div className="seg"><button className={tab === 'staff' ? 'cur' : ''} onClick={() => sw('staff')}>Staff</button><button className={tab === 'customer' ? 'cur' : ''} onClick={() => sw('customer')}>Customer</button></div>
      {tab === 'staff' ? <>
        <form onSubmit={e => { e.preventDefault(); go('staff', { username: f.u, password: f.p }); }}>
          <label>Username<input value={f.u} onChange={e => setF({ ...f, u: e.target.value })} placeholder="e.g. owner" autoComplete="username" /></label>
          <label>Password<input type="password" value={f.p} onChange={e => setF({ ...f, p: e.target.value })} placeholder="••••••" autoComplete="current-password" /></label>
          <div className="err">{err}</div>
          <button className="btn primary block lg">Log in <ArrowRight size={16} /></button>
        </form>
        <div className="demo-list"><div className="field-label">Demo accounts</div>
          {acc ? acc.staff.map(s => <button key={s.username} className="acc" onClick={() => go('staff', { username: s.username, password: s.password })}><Av name={s.name} id={s.id} /><span className="acc-t"><b>{s.name}</b> <span className="faint">· {s.title}</span><small>{s.hint}</small></span><code>{s.username}</code></button>) : <div className="faint small">Connecting to the API…</div>}
        </div>
      </> : <>
        <form onSubmit={e => { e.preventDefault(); go('customer', { bookingId: f.b, phone: f.m }); }}>
          <label>Booking ID<input value={f.b} onChange={e => setF({ ...f, b: e.target.value })} placeholder="e.g. SPM-24155" /></label>
          <label>Registered mobile number<input value={f.m} onChange={e => setF({ ...f, m: e.target.value })} placeholder="10-digit mobile" /></label>
          <div className="err">{err}</div>
          <button className="btn primary block lg">Track my move <ArrowRight size={16} /></button>
          <p className="faint xs mt">In production an OTP is sent to this number.</p>
        </form>
        <div className="demo-list"><div className="field-label">Demo customers</div>
          {acc && acc.customers.map(c => <button key={c.id} className="acc" onClick={() => go('customer', { bookingId: c.jobId, phone: c.phone })}><Av name={c.name} id={c.id} /><span className="acc-t"><b>{c.name}</b> <span className="faint">· {c.status}</span><small>{c.route}</small></span><code>{c.jobId}</code></button>)}
        </div>
      </>}
    </div></div>
  </div>;
}
