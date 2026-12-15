import { useState } from 'react';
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
  return <div className="login">
    <div className="login-hero">
      <div className="brand big"><div className="logo">SP</div><div><b>Sahani Packers & Movers</b><small>175/1/B/2 MM Rd, Kankurgachi, Kolkata 700054</small></div></div>
      <h1>Every move. One owner.<br />No missed calls. No missing items.</h1>
      <p className="lead-p">The operations system for the whole business. Owner, office, supervisors, crew and customers all work from one shared record.</p>
      <div className="fixes">
        <div><span>🧭</span><div><b>One Move Captain per job</b><small>One supervisor is accountable from packing to delivery. Changing captain needs a written handover that the new captain must accept.</small></div></div>
        <div><span>⏱</span><div><b>Every callback has a deadline</b><small>A request not acknowledged in {sla.ticket} min moves up automatically: Captain → Ops Manager → Owner. Every promise to a customer is logged and tracked.</small></div></div>
        <div><span>📦</span><div><b>Every item tagged & scanned</b><small>Items are checked at packing, loading, unloading and delivery. A move can't go to the next stage while any item is unaccounted for.</small></div></div>
        <div><span>📣</span><div><b>Crew must acknowledge pings</b><small>A ping not answered in {sla.ping} min is marked missed. The captain is alerted and it lowers that crew member's score.</small></div></div>
      </div>
    </div>
    <div className="login-wrap"><div className="login-card card">
      <div className="tabs"><button className={tab === 'staff' ? 'cur' : ''} onClick={() => { setTab('staff'); setErr(''); }}>Staff login</button><button className={tab === 'customer' ? 'cur' : ''} onClick={() => { setTab('customer'); setErr(''); }}>Customer login</button></div>
      {tab === 'staff' ? <>
        <form onSubmit={e => { e.preventDefault(); go('staff', { username: f.u, password: f.p }); }}>
          <label>Username<input value={f.u} onChange={e => setF({ ...f, u: e.target.value })} placeholder="e.g. owner" autoComplete="username" /></label>
          <label>Password<input type="password" value={f.p} onChange={e => setF({ ...f, p: e.target.value })} placeholder="••••••" autoComplete="current-password" /></label>
          <div className="err">{err}</div>
          <button className="btn primary block">Log in</button>
        </form>
        <div className="demo-acc"><div className="muted small">Demo accounts: tap one to log in. Each role has its own login.</div>
          {acc ? acc.staff.map(s => <button key={s.username} className="acc" onClick={() => go('staff', { username: s.username, password: s.password })}><Av name={s.name} id={s.id} /><span><b>{s.name}</b> · {s.title}<small>{s.hint} · <code>{s.username} / {s.password}</code></small></span></button>) : <div className="muted small">Connecting to the API…</div>}
        </div>
      </> : <>
        <form onSubmit={e => { e.preventDefault(); go('customer', { bookingId: f.b, phone: f.m }); }}>
          <label>Booking ID<input value={f.b} onChange={e => setF({ ...f, b: e.target.value })} placeholder="e.g. SPM-24155" /></label>
          <label>Registered mobile number<input value={f.m} onChange={e => setF({ ...f, m: e.target.value })} placeholder="10-digit mobile" /></label>
          <div className="err">{err}</div>
          <button className="btn primary block">Track my move</button>
          <p className="muted small">In production an OTP is sent to this number.</p>
        </form>
        <div className="demo-acc"><div className="muted small">Demo customers: tap one to log in</div>
          {acc && acc.customers.map(c => <button key={c.id} className="acc" onClick={() => go('customer', { bookingId: c.jobId, phone: c.phone })}><Av name={c.name} id={c.id} /><span><b>{c.name}</b> · {c.jobId}<small>{c.status} · {c.route} · <code>{c.phone}</code></small></span></button>)}
        </div>
      </>}
    </div></div>
  </div>;
}
