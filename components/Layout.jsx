'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, BellRing, Handshake, Truck, CalendarDays, Target, Megaphone, Users, Bus, IndianRupee, Star, BarChart3,
  Settings, TrendingUp, Package, LifeBuoy, LogOut, Search, Bell, Menu, Clock, FastForward, RotateCcw, ChevronDown, ChevronUp, RefreshCw, CalendarClock,
} from 'lucide-react';
import { DAY, MIN } from '../lib/logic.js';
import { useStore } from '../lib/store.jsx';
import { api } from '../lib/api.js';
import { F } from '../lib/format.js';
import { Avatar } from './ui.jsx';
import { ConfirmDialog } from './dialogs.jsx';

// [path, Icon, label, badgeKey] — strings start a new group
const NAV = {
  owner: ['Overview', ['/', LayoutDashboard, 'Dashboard'], ['/tickets', BellRing, 'Escalations', 'tickets'], ['/commitments', Handshake, 'Promises', 'commit'], ['/pings', Megaphone, 'Pings & calls', 'pings'],
    'Operations', ['/jobs', Truck, 'Jobs'], ['/dispatch', CalendarDays, 'Dispatch', 'unassigned'], ['/leads', Target, 'Leads', 'leads'],
    'Business', ['/staff', Users, 'Staff'], ['/fleet', Bus, 'Fleet'], ['/payments', IndianRupee, 'Payments'], ['/reviews', Star, 'Reviews'], ['/reports', BarChart3, 'Reports'], ['/settings', Settings, 'Settings']],
  ops: ['Overview', ['/', LayoutDashboard, 'Dashboard'], ['/tickets', BellRing, 'Escalations', 'tickets'], ['/commitments', Handshake, 'Promises', 'commit'], ['/pings', Megaphone, 'Pings & calls', 'pings'],
    'Operations', ['/leads', Target, 'Leads', 'leads'], ['/jobs', Truck, 'Jobs'], ['/dispatch', CalendarDays, 'Dispatch', 'unassigned'],
    'Business', ['/staff', Users, 'Staff'], ['/fleet', Bus, 'Fleet'], ['/payments', IndianRupee, 'Payments'], ['/reviews', Star, 'Reviews'], ['/reports', BarChart3, 'Reports']],
  sup: [['/', LayoutDashboard, 'My day'], ['/jobs', Truck, 'My jobs'], ['/tickets', BellRing, 'My tickets', 'tickets'], ['/commitments', Handshake, 'My promises', 'commit'], ['/pings', Megaphone, 'Pings & calls', 'pings'], ['/me', TrendingUp, 'My performance']],
  crew: [['/', LayoutDashboard, 'Today'], ['/jobs', CalendarClock, 'My schedule'], ['/pings', Megaphone, 'My pings', 'pings'], ['/me', TrendingUp, 'My performance']],
  customer: [['/', Truck, 'Track my move'], ['/items', Package, 'My items'], ['/help', LifeBuoy, 'Help & callbacks', 'ctickets'], ['/payments', IndianRupee, 'Payments'], ['/review', Star, 'Rate your move']],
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

function DemoDock() {
  const { L, demo, login, open, now, clockOffset, toast } = useStore();
  const [min, setMin] = useState(false);
  const router = useRouter(); const nav = h => router.push(h);
  const acc = useDemoAccounts();
  const S = L.d.settings;
  const switchUser = async v => {
    if (!v) return;
    const [kind, a, b] = v.split('|');
    const r = kind === 'staff' ? await login('staff', { username: a, password: b }) : await login('customer', { bookingId: a, phone: b });
    if (r.error) toast(r.error, 'err'); else { nav('/'); toast('Switched user', 'info'); }
  };
  if (min) return <div className="dock collapsed"><span className="dock-tag">DEMO</span><span className="clock"><Clock size={13} />{F.time(now())}</span><button className="min" onClick={() => setMin(false)} aria-label="Expand demo controls"><ChevronUp size={15} /></button></div>;
  return <div className="dock">
    <span className="dock-tag">DEMO</span>
    <span className="clock" data-tip="Simulated server clock. Fast-forward to watch SLAs expire and requests escalate on their own."><Clock size={13} />{F.day(now())}, {F.time(now())}{clockOffset ? <em>+{Math.round(clockOffset / MIN)}m</em> : ''}</span>
    <span className="sep" />
    <button onClick={() => demo('clock', { min: 15 }, 'Clock moved 15 min. Escalation engine ran.')} data-tip="Advance clock 15 minutes"><FastForward size={13} />+15 min</button>
    <button onClick={() => demo('clock', { min: 60 }, 'Clock moved 1 hour. Escalation engine ran.')} data-tip="Advance clock 1 hour"><FastForward size={13} />+1 hr</button>
    {clockOffset ? <button onClick={() => demo('clock', { min: 0 }, 'Back to real time')}><RotateCcw size={13} /><span className="hide-m">Real time</span></button> : null}
    <span className="sep" />
    {!S.ownerAvailable && <span className="hide-m" style={{ color: '#fdba74', padding: '0 6px' }} data-tip={`Owner unavailable: level-3 escalations go to ${L.name(S.delegateId)}`}>Owner away</span>}
    <select value="" onChange={e => switchUser(e.target.value)} aria-label="Switch demo user">
      <option value="">Switch user</option>
      {acc && <optgroup label="Staff">{acc.staff.map(s => <option key={s.username} value={`staff|${s.username}|${s.password}`}>{s.name} ({s.title})</option>)}</optgroup>}
      {acc && <optgroup label="Customers">{acc.customers.map(c => <option key={c.id} value={`cust|${c.jobId}|${c.phone}`}>{c.name} (customer, {c.status})</option>)}</optgroup>}
    </select>
    <button className="hide-m" onClick={() => open(<ConfirmDialog title="Reset demo data?" msg="Every change is discarded and fresh demo data is generated on the server." yes="Reset" danger onYes={async () => { await demo('reset', {}, 'Demo data reset'); nav('/'); }} />)}><RefreshCw size={13} />Reset demo data</button>
    <button className="min" onClick={() => setMin(true)} aria-label="Collapse demo controls"><ChevronDown size={15} /></button>
  </div>;
}

export default function Layout({ children }) {
  const { me, L, title, logout, act, now } = useStore();
  const [navOpen, setNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [q, setQ] = useState('');
  const badge = useBadge();
  const pathname = usePathname(); const router = useRouter(); const nav = h => router.push(h);
  useEffect(() => { setNavOpen(false); setNotifOpen(false); }, [pathname]);
  useEffect(() => { const c = e => { if (!e.target.closest('.notif-wrap')) setNotifOpen(false); }; document.addEventListener('click', c); return () => document.removeEventListener('click', c); }, []);
  const notifs = L.d.notifications.filter(n => n.at <= now() + MIN).sort((a, b) => b.at - a.at);
  const unread = notifs.filter(n => !n.read).length;
  const openNotif = async n => { setNotifOpen(false); if (!n.read) act('markRead', { id: n.id }); if (n.link) nav(n.link.replace(/^#/, '')); };
  const isCur = to => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(to + '/')) || (to === '/jobs' && pathname.startsWith('/job/')) || (to === '/leads' && pathname.startsWith('/lead/'));
  return <div className={`app ${navOpen ? 'nav-open' : ''}`}>
    <aside className="sidebar">
      <div className="brand"><div className="logo">SP</div><div><b>Sahani Packers</b><small>Operations</small></div></div>
      <nav className="nav">{NAV[me.role].map(item => {
        if (typeof item === 'string') return <div key={item} className="nav-group">{item}</div>;
        const [to, Ic, label, b] = item; const n = b ? badge(b) : 0;
        return <Link key={to} href={to} className={isCur(to) ? 'cur' : ''}><Ic size={17} strokeWidth={1.9} /><span>{label}</span>{n > 0 && <span className={`nb ${['tickets', 'commit', 'ctickets'].includes(b) ? 'red' : ''}`}>{n}</span>}</Link>;
      })}</nav>
      <div className="side-user">
        <Avatar id={me.id} />
        <div><b>{me.name}</b><small>{me.kind === 'customer' ? 'Customer · ' + me.jobId : L.roleOf(me.id)}</small></div>
        <button className="iconbtn" onClick={logout} aria-label="Log out" data-tip="Log out"><LogOut size={16} /></button>
      </div>
    </aside>
    <div className="nav-scrim" onClick={() => setNavOpen(false)} />
    <div className="main">
      <header className="topbar">
        <button className="iconbtn hamb" onClick={() => setNavOpen(o => !o)} aria-label="Menu"><Menu size={18} /></button>
        <h1>{title}</h1>
        <span className="spacer" />
        {['owner', 'ops', 'sup'].includes(me.role) && <form className="search-box" onSubmit={e => { e.preventDefault(); if (q.trim()) nav('/search?q=' + encodeURIComponent(q.trim())); }}><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search jobs, customers, phone, tags" /></form>}
        <div className="notif-wrap">
          <button className="iconbtn" onClick={() => setNotifOpen(o => !o)} aria-label="Notifications"><Bell size={18} />{unread > 0 && <span className="dotn">{unread > 99 ? '99+' : unread}</span>}</button>
          {notifOpen && <div className="popover">
            <div className="pop-head"><b>Notifications</b><span className="row gap"><a className="link" href="#" onClick={e => { e.preventDefault(); act('markAllRead'); }}>Mark all read</a><Link className="link" href="/notifications" onClick={() => setNotifOpen(false)}>View all</Link></span></div>
            {notifs.slice(0, 12).map(n => <div key={n.id} className={`notif ${n.read ? '' : 'unread'}`} onClick={() => openNotif(n)}><span className="ndot" /><div>{n.text}<small>{F.rel(n.at)}</small></div></div>)}
            {!notifs.length && <div className="empty">No notifications</div>}
          </div>}
        </div>
      </header>
      <main className="view">{children}</main>
    </div>
    <DemoDock />
  </div>;
}
