import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { DAY, MIN } from '@shared/logic.js';
import { useStore } from '../lib/store.jsx';
import { api } from '../lib/api.js';
import { F } from '../lib/format.js';
import { Avatar, Pill } from './ui.jsx';
import { ConfirmDialog } from './dialogs.jsx';

const NAV = {
  owner: [['/', '◧', 'Owner Dashboard'], ['/tickets', '🔔', 'Escalations & Callbacks', 'tickets'], ['/commitments', '🤝', 'Promise Tracker', 'commit'], ['/jobs', '🚚', 'Jobs / Moves'], ['/dispatch', '🗓', 'Dispatch Board', 'unassigned'], ['/leads', '🎯', 'Leads & Quotes', 'leads'], ['/pings', '📣', 'Crew Pings & Calls', 'pings'], ['/staff', '👥', 'Staff Accountability'], ['/fleet', '🚛', 'Fleet'], ['/payments', '₹', 'Payments'], ['/reviews', '★', 'Reviews'], ['/reports', '📊', 'Reports'], ['/settings', '⚙', 'Settings']],
  ops: [['/', '◧', 'Ops Dashboard'], ['/leads', '🎯', 'Leads & Quotes', 'leads'], ['/jobs', '🚚', 'Jobs / Moves'], ['/dispatch', '🗓', 'Dispatch Board', 'unassigned'], ['/tickets', '🔔', 'Escalations & Callbacks', 'tickets'], ['/commitments', '🤝', 'Promise Tracker', 'commit'], ['/pings', '📣', 'Crew Pings & Calls', 'pings'], ['/staff', '👥', 'Staff Accountability'], ['/fleet', '🚛', 'Fleet'], ['/payments', '₹', 'Payments'], ['/reviews', '★', 'Reviews'], ['/reports', '📊', 'Reports']],
  sup: [['/', '◧', 'My Day'], ['/jobs', '🚚', 'My Jobs'], ['/tickets', '🔔', 'My Tickets', 'tickets'], ['/commitments', '🤝', 'My Promises', 'commit'], ['/pings', '📣', 'Pings & Calls', 'pings'], ['/me', '📈', 'My Performance']],
  crew: [['/', '◧', 'Today'], ['/jobs', '🚚', 'My Schedule'], ['/pings', '📣', 'My Pings', 'pings'], ['/me', '📈', 'My Performance']],
  customer: [['/', '◧', 'Track My Move'], ['/items', '📦', 'My Items'], ['/help', '🆘', 'Help & Callbacks', 'ctickets'], ['/payments', '₹', 'Payments & Invoice'], ['/review', '★', 'Rate Your Move']],
};

function useBadge() {
  const { L, me, now } = useStore();
  return key => {
    const d = L.d, t = now(), all = ['owner', 'ops'].includes(me.role);
    switch (key) {
      case 'tickets': return d.tickets.filter(x => x.status === 'Open' && (all || x.assignedTo === me.id)).length;
      case 'commit': return d.commitments.filter(c => L.commitState(c) === 'Overdue' && (all || c.byId === me.id)).length;
      case 'pings': return me.role === 'crew' ? d.pings.filter(p => p.toId === me.id && !p.ackAt && p.createdAt > t - DAY).length : d.pings.filter(p => p.status === 'Pending' && (all || p.fromId === me.id || p.toId === me.id)).length;
      case 'leads': return d.leads.filter(l => !['Won', 'Lost'].includes(l.status) && l.followUpAt && l.followUpAt <= t).length;
      case 'unassigned': return d.jobs.filter(j => j.status === 'Confirmed' && j.moveAt < t + 3 * DAY && (!j.captainId || !j.vehicleId || !j.crewIds.length)).length;
      case 'ctickets': return d.tickets.filter(x => x.customerId === me.id && x.status !== 'Resolved').length;
      default: return 0;
    }
  };
}

export function useDemoAccounts() {
  const [acc, setAcc] = useState(null);
  useEffect(() => { api('/demo/accounts').then(setAcc).catch(() => setAcc({ staff: [], customers: [] })); }, []);
  return acc;
}

export default function Layout({ children }) {
  const { me, L, title, logout, demo, login, open, act, now, clockOffset, toast } = useStore();
  const [navOpen, setNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [q, setQ] = useState('');
  const badge = useBadge();
  const loc = useLocation(); const nav = useNavigate();
  const acc = useDemoAccounts();
  useEffect(() => { setNavOpen(false); setNotifOpen(false); window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => { const c = e => { if (!e.target.closest('.notif-wrap')) setNotifOpen(false); }; document.addEventListener('click', c); return () => document.removeEventListener('click', c); }, []);
  const S = L.d.settings;
  const notifs = L.d.notifications.filter(n => n.at <= now() + MIN).sort((a, b) => b.at - a.at);
  const unread = notifs.filter(n => !n.read).length;
  const openNotif = async n => { setNotifOpen(false); if (!n.read) act('markRead', { id: n.id }); if (n.link) nav(n.link.replace(/^#/, '')); };
  const switchUser = async v => {
    if (!v) return;
    const [kind, a, b] = v.split('|');
    const r = kind === 'staff' ? await login('staff', { username: a, password: b }) : await login('customer', { bookingId: a, phone: b });
    if (r.error) toast(r.error, 'err'); else { nav('/'); toast('Switched user', 'info'); }
  };
  return <div className={`app ${navOpen ? 'nav-open' : ''}`}>
    <aside className="sidebar">
      <div className="brand"><div className="logo">SP</div><div><b>Sahani Packers</b><small>& Movers · Ops CRM</small></div></div>
      <div className="me"><Avatar id={me.id} /><div><b>{me.name}</b><small>{me.kind === 'customer' ? 'Customer · ' + me.jobId : L.roleOf(me.id)}</small></div></div>
      <nav>{NAV[me.role].map(([to, ic, label, b]) => { const n = b ? badge(b) : 0; return <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => isActive || (to === '/jobs' && loc.pathname.startsWith('/job/')) || (to === '/leads' && loc.pathname.startsWith('/lead/')) ? 'cur' : ''}><span className="ic">{ic}</span><span>{label}</span>{n > 0 && <span className={`nb ${['tickets', 'commit', 'ctickets'].includes(b) ? 'red' : ''}`}>{n}</span>}</NavLink>; })}</nav>
      <div className="side-foot"><button className="btn ghost block" onClick={logout}>⎋ Log out</button></div>
    </aside>
    <div className="nav-scrim" onClick={() => setNavOpen(false)} />
    <div className="main">
      <div className="demo-bar">
        <span className="demo-tag">DEMO</span>
        <span className="demo-clock" data-tip="Simulated server clock — fast-forward to watch SLAs expire and requests escalate automatically">🕒 {F.day(now())}, {F.time(now())}{clockOffset ? <em> (+{Math.round(clockOffset / MIN)} min)</em> : ''}</span>
        <button className="chip" onClick={() => demo('clock', { min: 15 }, 'Clock +15 min — escalation engine ran')}>⏩ +15 min</button>
        <button className="chip" onClick={() => demo('clock', { min: 60 }, 'Clock +1 hour — escalation engine ran')}>⏩ +1 hr</button>
        {clockOffset ? <button className="chip" onClick={() => demo('clock', { min: 0 }, 'Back to real time')}>↺ Real time</button> : null}
        <span className="spacer" />
        {!S.ownerAvailable && <Pill tone="amber">Owner unavailable → L3 goes to {L.name(S.delegateId)}</Pill>}
        <select className="chip" value="" onChange={e => switchUser(e.target.value)} aria-label="Switch demo user">
          <option value="">Switch user…</option>
          {acc && <optgroup label="Staff">{acc.staff.map(s => <option key={s.username} value={`staff|${s.username}|${s.password}`}>{s.name} — {s.title}</option>)}</optgroup>}
          {acc && <optgroup label="Customers">{acc.customers.map(c => <option key={c.id} value={`cust|${c.jobId}|${c.phone}`}>{c.name} — Customer ({c.status})</option>)}</optgroup>}
        </select>
        <button className="chip" onClick={() => open(<ConfirmDialog title="Reset demo data?" msg="All changes made by everyone are discarded and fresh demo data is generated on the server." yes="Reset" danger onYes={async () => { await demo('reset', {}, 'Demo data reset'); nav('/'); }} />)}>Reset demo data</button>
      </div>
      <header className="topbar">
        <button className="icon-btn hamb" onClick={() => setNavOpen(o => !o)} aria-label="Menu">☰</button>
        <h1>{title}</h1>
        <span className="spacer" />
        {['owner', 'ops', 'sup'].includes(me.role) && <form className="search" onSubmit={e => { e.preventDefault(); if (q.trim()) nav('/search?q=' + encodeURIComponent(q.trim())); }}><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search jobs, customers, phone, item tags…" /></form>}
        <div className="notif-wrap">
          <button className="icon-btn" onClick={() => setNotifOpen(o => !o)} aria-label="Notifications">🔔{unread > 0 && <span className="dotn">{unread > 99 ? '99+' : unread}</span>}</button>
          {notifOpen && <div className="notif-pop">
            <div className="np-head"><b>Notifications</b><span><a href="#" onClick={e => { e.preventDefault(); act('markAllRead'); }}>Mark all read</a> · <a href="#/notifications" onClick={() => setNotifOpen(false)}>View all</a></span></div>
            {notifs.slice(0, 12).map(n => <div key={n.id} className={`np-item ${n.read ? '' : 'unread'}`} onClick={() => openNotif(n)}><div>{n.text}</div><small>{F.rel(n.at)}</small></div>)}
            {!notifs.length && <div className="pad muted">No notifications</div>}
          </div>}
        </div>
      </header>
      <main className="view">{children}</main>
    </div>
  </div>;
}

