'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '../lib/nav.js';
import { Users, Clock, TrendingUp, AlertTriangle, Bus, Route, CheckCircle2, Wrench, IndianRupee, CalendarDays, Hourglass, Lock, Star, Sparkles, MessageSquare, Download, Plus, Phone, Search as SearchIcon, CornerDownRight, Info } from 'lucide-react';
import { MIN, DAY, LEAD_SOURCES, CHECKS, CHECK_LABEL } from '../lib/logic.js';
import { useStore, useTitle } from '../lib/store.jsx';
import { F, downloadCsv } from '../lib/format.js';
import { Section, Seg, Kpi, Pill, Person, Score, Stars, Empty, BarChart, HBar, StagePill, useForm } from '../components/ui.jsx';
import { JobsTable, TicketList } from '../components/tables.jsx';
import * as D from '../components/dialogs.jsx';
import { monthRevenue } from './Dashboards.jsx';

/* ================= STAFF ================= */
export function StaffPage() {
  useTitle('Staff');
  const { L, me, open, act } = useStore();
  const [role, setRole] = useState('all');
  const owner = me.role === 'owner';
  const rows = L.d.users.filter(u => u.role !== 'owner' && (role === 'all' || u.role === role)).map(u => ({ u, s: L.staffStats(u.id), ci: L.checkedIn(u.id) }));
  const field = L.d.users.filter(u => ['sup', 'crew'].includes(u.role) && u.active);
  const scored = rows.filter(r => r.s.score !== null && r.u.active);
  const avg = scored.length ? Math.round(scored.reduce((s, r) => s + r.s.score, 0) / scored.length) : null;
  return <>
    <div className="page-head"><div><h2>Staff accountability</h2><p>Score = pings answered on time, tickets acknowledged on time and promises kept.</p></div>
      <div className="row gap"><button className="btn" onClick={() => downloadCsv('staff.csv', [['Name', 'Role', 'Phone', 'Score', 'Ping rate', 'Ticket rate', 'Promise rate', 'Jobs', 'Active'], ...rows.map(({ u, s }) => [u.name, u.title, u.phone, s.score ?? '', F.pct(s.pings.rate), F.pct(s.tickets.rate), F.pct(s.commits.rate), s.jobs, u.active ? 'yes' : 'no'])])}><Download size={15} />Export</button>{owner && <button className="btn primary" onClick={() => open(<D.StaffDialog />)}><Plus size={15} />Add staff</button>}</div></div>
    <div className="kpis">
      <Kpi label="Active staff" value={L.d.users.filter(u => u.active && u.role !== 'owner').length} icon={Users} />
      <Kpi label="Field staff checked in" value={`${field.filter(u => L.checkedIn(u.id)).length}/${field.length}`} icon={Clock} />
      <Kpi label="Average score" value={avg ?? '—'} icon={TrendingUp} />
      <Kpi label="Need coaching" value={scored.filter(r => r.s.score < 65).length} sub="score below 65" tone={scored.some(r => r.s.score < 65) ? 'red' : ''} icon={AlertTriangle} />
    </div>
    <div className="card">
      <div className="toolbar"><Seg value={role} onChange={setRole} options={[['all', 'All'], ['ops', 'Office'], ['sup', 'Captains'], ['crew', 'Crew']]} /></div>
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Person</th><th>Phone</th>{owner && <th>Login</th>}<th>Today</th><th className="r">Pings</th><th className="r">Tickets</th><th className="r">Promises</th><th className="r">Jobs</th><th className="r">Score</th><th /></tr></thead><tbody>
        {rows.sort((a, b) => (b.u.active - a.u.active) || ((a.s.score ?? 101) - (b.s.score ?? 101))).map(({ u, s, ci }) => <tr key={u.id} style={!u.active ? { opacity: .5 } : undefined}>
          <td style={{ cursor: 'pointer' }} onClick={() => open(<D.StaffDetailDialog id={u.id} />)}><Person id={u.id} /></td><td className="small num muted">{u.phone}</td>
          {owner && <td><code>{u.username}</code></td>}
          <td>{['sup', 'crew'].includes(u.role) ? (ci ? <Pill dot tone="green">In {F.time(ci.at)}</Pill> : <Pill dot tone="grey">Not in</Pill>) : <span className="faint">—</span>}</td>
          <td className="r num">{F.pct(s.pings.rate)}{s.pings.total > 0 && <span className="sub">{s.pings.onTime}/{s.pings.total}</span>}</td>
          <td className="r num">{F.pct(s.tickets.rate)}{s.tickets.escalatedAway > 0 && <span className="sub red-t">{s.tickets.escalatedAway} escalated</span>}</td>
          <td className="r num">{F.pct(s.commits.rate)}</td><td className="r num">{s.jobs}</td>
          <td className="r"><Score s={s.score} /></td>
          <td className="r nowrap"><div className="row gap-sm" style={{ justifyContent: 'flex-end' }}><button className="btn sm ghost" onClick={() => open(<D.StaffDetailDialog id={u.id} />)}>Details</button>{u.id !== me.id && <button className="btn sm icon ghost" onClick={() => open(<D.CallDialog toId={u.id} />)} aria-label="Call" data-tip="Call"><Phone size={14} /></button>}{owner && <button className="btn sm ghost" onClick={() => act('toggleStaff', { id: u.id }, r => r.active ? `${u.name} activated` : `${u.name} deactivated (cannot log in)`)}>{u.active ? 'Deactivate' : 'Activate'}</button>}</div></td>
        </tr>)}
      </tbody></table></div>
    </div>
  </>;
}

/* ================= FLEET ================= */
export function Fleet() {
  useTitle('Fleet');
  const { L, open } = useStore();
  const now = L.now();
  const rows = L.d.vehicles.map(v => ({ v, st: L.vehicleStatus(v), next: L.d.jobs.filter(j => j.vehicleId === v.id && j.status === 'Confirmed' && j.moveAt > now && j.moveAt < now + 7 * DAY).sort((a, b) => a.moveAt - b.moveAt), trips: L.d.jobs.filter(j => j.vehicleId === v.id && j.status === 'Closed').length }));
  return <>
    <div className="page-head"><div><h2>Fleet</h2><p>Vehicles, drivers and availability.</p></div><button className="btn primary" onClick={() => open(<D.VehicleDialog />)}><Plus size={15} />Add vehicle</button></div>
    <div className="kpis">
      <Kpi label="Vehicles" value={rows.length} icon={Bus} />
      <Kpi label="On a job now" value={rows.filter(r => r.st.tone === 'blue').length} icon={Route} />
      <Kpi label="Available today" value={rows.filter(r => r.st.tone === 'green').length} icon={CheckCircle2} />
      <Kpi label="In maintenance" value={rows.filter(r => r.v.maintenance).length} tone={rows.some(r => r.v.maintenance) ? 'amber' : ''} icon={Wrench} />
    </div>
    <div className="card">
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Vehicle</th><th>Driver</th><th>Status</th><th>Next 7 days</th><th className="r">Trips (6 mo)</th><th /></tr></thead><tbody>
        {rows.map(({ v, st, next, trips }) => <tr key={v.id}><td><b>{v.number}</b><span className="sub">{v.type}</span></td><td>{v.driverId ? <Person id={v.driverId} sub={L.user(v.driverId)?.phone} /> : '—'}</td>
          <td>{st.job ? <Link href={'/job/' + st.job.id}><Pill dot tone={st.tone}>{st.label}</Pill></Link> : <Pill dot tone={st.tone}>{st.label}</Pill>}{v.notes && <span className="sub">{v.notes}</span>}</td>
          <td className="small">{next.length ? next.map(j => <div key={j.id}><Link className="link" href={'/job/' + j.id}>{j.id}</Link> <span className="faint">· {F.day(j.moveAt)}</span></div>) : <span className="faint">Free</span>}</td>
          <td className="r num">{trips}</td>
          <td className="r"><button className="btn sm ghost" onClick={() => open(<D.MaintDialog id={v.id} />)}>{v.maintenance ? 'Back in service' : <><Wrench size={13} />Maintenance</>}</button></td></tr>)}
      </tbody></table></div>
    </div>
  </>;
}

/* ================= PAYMENTS ================= */
export function Payments() {
  useTitle('Payments');
  const { L, open } = useStore();
  const router = useRouter(); const nav = h => router.push(h);
  const [mode, setMode] = useState('all');
  const m = monthRevenue(L, 2);
  const now = L.now();
  const pays = L.d.jobs.flatMap(j => j.payments.map(p => ({ ...p, job: j }))).filter(p => p.at <= now).sort((a, b) => b.at - a.at);
  const outstanding = L.d.jobs.filter(j => !['Cancelled'].includes(j.status) && L.balance(j) > 0 && ['Delivered', 'Closed', 'Unloaded', 'In Transit', 'Loaded', 'Packing'].includes(j.status)).sort((a, b) => L.balance(b) - L.balance(a));
  const advance = L.d.jobs.filter(j => j.status === 'Confirmed').reduce((s, j) => s + L.paid(j), 0);
  const shown = pays.filter(p => mode === 'all' || p.mode === mode).slice(0, 120);
  return <>
    <div className="page-head"><div><h2>Payments</h2><p>Collections, dues and advances.</p></div><button className="btn" onClick={() => downloadCsv('payments.csv', [['ID', 'Date', 'Job', 'Customer', 'Mode', 'Ref', 'Amount', 'Recorded by'], ...pays.map(p => [p.id, F.dt(p.at), p.job.id, L.name(p.job.customerId), p.mode, p.ref, p.amount, L.name(p.by)])])}><Download size={15} />Export</button></div>
    <div className="kpis">
      <Kpi label="Collected this month" value={F.money(m[1].value)} icon={IndianRupee} />
      <Kpi label="Last month" value={F.money(m[0].value)} icon={CalendarDays} />
      <Kpi label="Outstanding" value={F.money(outstanding.reduce((s, j) => s + L.balance(j), 0))} sub={`${outstanding.length} live or delivered jobs`} tone="amber" icon={Hourglass} />
      <Kpi label="Advances held" value={F.money(advance)} sub="upcoming jobs" icon={Lock} />
    </div>
    <div className="grid2">
      <Section title="Outstanding balances" count={outstanding.length}>{outstanding.length ? <div className="table-wrap"><table className="tbl"><thead><tr><th>Job</th><th>Stage</th><th className="r">Balance</th><th /></tr></thead><tbody>{outstanding.map(j => <tr key={j.id}><td style={{ cursor: 'pointer' }} onClick={() => nav('/job/' + j.id + '?tab=pay')}><b>{j.id}</b><span className="sub">{L.name(j.customerId)} · total {F.money(j.amount)}</span></td><td><StagePill s={j.status} /></td><td className="r num strong">{F.money(L.balance(j))}</td><td className="r nowrap"><div className="row gap-sm" style={{ justifyContent: 'flex-end' }}><button className="btn sm primary" onClick={() => open(<D.PaymentDialog jobId={j.id} />)}>Record</button><button className="btn sm icon ghost" onClick={() => open(<D.CallDialog toId={j.customerId} jobId={j.id} />)} aria-label="Call" data-tip="Call"><Phone size={14} /></button></div></td></tr>)}</tbody></table></div> : <Empty icon={CheckCircle2}>No dues.</Empty>}</Section>
      <Section title="Received" actions={<Seg value={mode} onChange={setMode} options={[['all', 'All'], ['UPI', 'UPI'], ['Cash', 'Cash'], ['Bank transfer', 'Bank'], ['Card', 'Card']]} />}>
        <div className="table-wrap"><table className="tbl"><tbody>{shown.map(p => <tr key={p.id} className="click" onClick={() => nav('/job/' + p.job.id + '?tab=pay')}><td className="nowrap">{F.smart(p.at)}<span className="sub">{p.id}</span></td><td>{p.job.id}<span className="sub">{L.name(p.job.customerId)}</span></td><td className="muted">{p.mode}</td><td className="r num strong">{F.money(p.amount)}</td></tr>)}</tbody></table></div>
      </Section>
    </div>
  </>;
}

/* ================= REVIEWS ================= */
export function Reviews() {
  useTitle('Reviews');
  const { L, open, act } = useStore();
  const [f, setF] = useState('all');
  const rated = L.d.jobs.filter(j => j.rating).sort((a, b) => b.reviewAt - a.reviewAt);
  const avg = rated.reduce((s, j) => s + j.rating, 0) / (rated.length || 1);
  const shown = rated.filter(j => f === 'all' || (f === 'low' ? j.rating <= 3 : !j.reviewReply));
  const pending = L.d.jobs.filter(j => ['Closed', 'Delivered'].includes(j.status) && !j.rating).sort((a, b) => b.deliveryAt - a.deliveryAt).slice(0, 12);
  const words = ['supervisor', 'call', 'missing', 'delay', 'owner'].map(w => ({ label: `“${w}”`, value: rated.filter(j => j.rating <= 4 && j.review.toLowerCase().includes(w)).length }));
  return <>
    <div className="page-head"><div><h2>Reviews</h2><p>What customers say, and who still needs a reply.</p></div></div>
    <div className="kpis">
      <Kpi label="Average rating" value={avg.toFixed(2)} sub={`${rated.length} reviews`} icon={Star} />
      <Kpi label="5-star share" value={F.pct(rated.filter(j => j.rating === 5).length / (rated.length || 1))} icon={Sparkles} />
      <Kpi label="3★ or below" value={rated.filter(j => j.rating <= 3).length} tone="amber" icon={AlertTriangle} />
      <Kpi label="Awaiting reply" value={rated.filter(j => !j.reviewReply).length} icon={MessageSquare} />
    </div>
    <div className="grid3">
      <Section title="Distribution"><HBar data={[5, 4, 3, 2, 1].map(r => ({ label: `${r} star${r > 1 ? 's' : ''}`, value: rated.filter(j => j.rating === r).length }))} /></Section>
      <Section title="Mentions in 4★ and below"><HBar data={words} /></Section>
      <Section title="Ask for a review" count={pending.length}>{pending.length ? <div className="list">{pending.map(j => <div key={j.id} className="li"><div className="li-main"><div className="li-title">{L.name(j.customerId)}</div><div className="li-sub">{j.id} · delivered {F.rel(j.deliveryAt)}{j.reviewRequestedAt ? ' · asked ' + F.rel(j.reviewRequestedAt) : ''}</div></div><button className="btn sm" onClick={() => act('requestReview', { jobId: j.id }, 'Review request sent')}>Request</button></div>)}</div> : <Empty>Everyone has reviewed.</Empty>}</Section>
    </div>
    <Section title="Reviews" actions={<Seg value={f} onChange={setF} options={[['all', 'All'], ['low', '3★ and below'], ['unreplied', 'Not replied']]} />}>
      <div className="list">{shown.map(j => <div key={j.id} className="li start"><div className="li-main"><div className="li-title"><Stars r={j.rating} />{L.name(j.customerId)}<span className="faint small" style={{ fontWeight: 400 }}>· {j.id} · {F.date(j.reviewAt)} · captain {L.name(j.captainId)}</span></div><div style={{ marginTop: 4 }}>“{j.review}”</div>{j.reviewReply && <div className="small muted row gap-sm start" style={{ marginTop: 6 }}><CornerDownRight size={13} style={{ marginTop: 2 }} /><span><b>Reply:</b> {j.reviewReply}</span></div>}</div><button className="btn sm ghost" onClick={() => open(<D.ReplyDialog jobId={j.id} />)}>{j.reviewReply ? 'Edit reply' : 'Reply'}</button></div>)}{!shown.length && <Empty>No reviews here.</Empty>}</div>
    </Section>
  </>;
}

/* ================= REPORTS ================= */
export function Reports() {
  useTitle('Reports');
  const { L } = useStore();
  const now = L.now();
  const rev = monthRevenue(L, 6);
  const d = new Date(now);
  const jobsPerMonth = Array.from({ length: 6 }, (_, i) => { const k = 5 - i; const s = new Date(d.getFullYear(), d.getMonth() - k, 1).getTime(), e = new Date(d.getFullYear(), d.getMonth() - k + 1, 1).getTime(); return { label: new Date(s).toLocaleDateString('en-IN', { month: 'short' }), value: L.d.jobs.filter(j => j.moveAt >= s && j.moveAt < e && j.status !== 'Cancelled').length, hl: k === 0 }; });
  const types = ['1BHK', '2BHK', '3BHK', '4BHK', 'Office', 'Car Transport'].map(t => ({ label: t, value: L.d.jobs.filter(j => j.type === t).length }));
  const tt = ['Callback', 'Delay', 'Billing', 'Missing item', 'Damage', 'Complaint'].map(t => ({ label: t, value: L.d.tickets.filter(x => x.type === t).length }));
  const src = LEAD_SOURCES.map(s => { const ls = L.d.leads.filter(l => l.source === s); const w = ls.filter(l => l.status === 'Won').length, lo = ls.filter(l => l.status === 'Lost').length; return { s, n: ls.length, w, lo, rate: w + lo ? w / (w + lo) : null }; }).filter(x => x.n);
  const caps = L.staff('sup').map(u => { const js = L.d.jobs.filter(j => j.captainId === u.id && j.status === 'Closed'); const r = js.filter(j => j.rating); const tk = L.d.tickets.filter(t => js.some(j => j.id === t.jobId)); return { u, n: js.length, avg: r.length ? r.reduce((s, j) => s + j.rating, 0) / r.length : null, tk: tk.length, miss: tk.filter(t => t.type === 'Missing item').length, rev: js.reduce((s, j) => s + j.amount, 0) }; });
  const ex = (name, rows) => downloadCsv(name, rows);
  return <>
    <div className="page-head"><div><h2>Reports</h2><p>Last 6 months. Exports open in Excel or Google Sheets.</p></div>
      <div className="row gap-sm wrap">
        <button className="btn sm" onClick={() => ex('jobs.csv', [['Job', 'Customer', 'Type', 'From', 'To', 'Move date', 'Status', 'Captain', 'Amount', 'Paid', 'Rating'], ...L.d.jobs.map(j => [j.id, L.name(j.customerId), j.type, j.from.area, j.to.area, F.dt(j.moveAt), j.status, L.name(j.captainId), j.amount, L.paid(j), j.rating || ''])])}><Download size={13} />Jobs</button>
        <button className="btn sm" onClick={() => ex('payments.csv', [['ID', 'Date', 'Job', 'Mode', 'Amount'], ...L.d.jobs.flatMap(j => j.payments.map(p => [p.id, F.dt(p.at), j.id, p.mode, p.amount]))])}><Download size={13} />Payments</button>
        <button className="btn sm" onClick={() => ex('tickets.csv', [['ID', 'Type', 'Subject', 'Job', 'Created', 'Status', 'Escalations', 'Ack on time'], ...L.d.tickets.map(t => [t.id, t.type, t.subject, t.jobId, F.dt(t.createdAt), t.status, t.escalations.length, t.ackOnTime ? 'yes' : 'no'])])}><Download size={13} />Tickets</button>
        <button className="btn sm" onClick={() => ex('promises.csv', [['ID', 'Promise', 'By', 'Customer', 'Due', 'State'], ...L.d.commitments.map(c => [c.id, c.text, L.name(c.byId), L.name(c.customerId), F.dt(c.dueAt), L.commitState(c)])])}><Download size={13} />Promises</button>
        <button className="btn sm" onClick={() => ex('leads.csv', [['ID', 'Name', 'Source', 'Status', 'Quote'], ...L.d.leads.map(l => [l.id, l.name, l.source, l.status, l.quote?.total || ''])])}><Download size={13} />Leads</button>
      </div></div>
    <div className="grid2">
      <Section title="Collections by month"><BarChart data={rev} fmt={F.moneyK} /></Section>
      <Section title="Moves by month"><BarChart data={jobsPerMonth} /></Section>
    </div>
    <div className="grid3">
      <Section title="Jobs by type"><HBar data={types} /></Section>
      <Section title="Tickets by type"><HBar data={tt} /></Section>
      <Section title="Lead sources"><div className="table-wrap"><table className="tbl"><thead><tr><th>Source</th><th className="r">Leads</th><th className="r">Won</th><th className="r">Win rate</th></tr></thead><tbody>{src.map(x => <tr key={x.s}><td>{x.s}</td><td className="r num">{x.n}</td><td className="r num">{x.w}</td><td className="r num">{F.pct(x.rate)}</td></tr>)}</tbody></table></div></Section>
    </div>
    <Section title="Move captains" sub="closed jobs, last 6 months">
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Captain</th><th className="r">Jobs closed</th><th className="r">Avg rating</th><th className="r">Tickets</th><th className="r">Missing-item cases</th><th className="r">Revenue</th><th className="r">Score</th></tr></thead><tbody>{caps.map(x => <tr key={x.u.id}><td><Person id={x.u.id} /></td><td className="r num">{x.n}</td><td className="r num">{x.avg ? x.avg.toFixed(2) : '—'}</td><td className="r num">{x.tk}</td><td className="r num">{x.miss}</td><td className="r num">{F.money(x.rev)}</td><td className="r"><Score s={L.staffStats(x.u.id).score} /></td></tr>)}</tbody></table></div>
    </Section>
  </>;
}

/* ================= SETTINGS ================= */
export function Settings() {
  useTitle('Settings');
  const { L, act } = useStore();
  const S = L.d.settings;
  const [f, set, bind] = useForm({ ticketSlaMin: S.ticketSlaMin, pingSlaMin: S.pingSlaMin, ownerAvailable: S.ownerAvailable, delegateId: S.delegateId, opsId: S.opsId, labourRate: S.labourRate, gst: S.gst, ...S.company });
  const save = e => { e.preventDefault(); const { name, address, phone, gstin, email, ...rest } = f; act('updateSettings', { patch: { ...rest, ticketSlaMin: Math.max(1, Number(rest.ticketSlaMin)), pingSlaMin: Math.max(1, Number(rest.pingSlaMin)), labourRate: Number(rest.labourRate), gst: Number(rest.gst), company: { name, address, phone, gstin, email } } }, 'Settings saved'); };
  const office = L.staff(['ops']).filter(u => u.active);
  return <form onSubmit={save}>
    <div className="page-head"><div><h2>Settings</h2><p>Changes apply immediately for everyone.</p></div><button className="btn primary">Save settings</button></div>
    <div className="grid2">
      <Section title="Escalation rules">
        <div className="p">
          <div className="grid-form">
            <label>Acknowledge request within (min per level)<input type="number" min="1" {...bind('ticketSlaMin')} /></label>
            <label>Crew acknowledge pings within (min)<input type="number" min="1" {...bind('pingSlaMin')} /></label>
            <label>Level 2: Ops manager<select {...bind('opsId')}>{office.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
            <label>Owner's delegate<select {...bind('delegateId')}>{office.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
          </div>
          <label className="check"><input type="checkbox" {...bind('ownerAvailable', 'checkbox')} />Owner takes level-3 escalations</label>
          <div className="callout"><Info size={15} /><div>Captain → {L.name(f.opsId)} → {f.ownerAvailable ? 'Owner' : `${L.name(f.delegateId)} (delegate)`}, {f.ticketSlaMin} min each.</div></div>
        </div>
      </Section>
      <Section title="Pricing & company">
        <div className="p">
          <div className="grid-form">
            <label>Labour rate (₹ per crew per day)<input type="number" {...bind('labourRate')} /></label>
            <label>GST %<input type="number" {...bind('gst')} /></label>
            <label className="full">Business name<input {...bind('name')} /></label>
            <label className="full">Address<input {...bind('address')} /></label>
            <label>Phone<input {...bind('phone')} /></label><label>GSTIN<input {...bind('gstin')} /></label>
            <label className="full">Email<input {...bind('email')} /></label>
          </div>
        </div>
      </Section>
    </div>
  </form>;
}

/* ================= SEARCH ================= */
export function Search() {
  const [sp] = useQuery();
  const q = (sp.get('q') || '').trim().toLowerCase();
  useTitle(`Search: “${sp.get('q') || ''}”`);
  const { L, me } = useStore();
  const router = useRouter(); const nav = h => router.push(h);
  if (!q) return <div className="card"><Empty icon={SearchIcon}>Type in the search box above.</Empty></div>;
  const jobs = (['owner', 'ops'].includes(me.role) ? L.d.jobs : L.jobsOf(me.id));
  const items = [];
  jobs.forEach(j => j.items.forEach(it => { if (items.length < 40 && (it.tag.toLowerCase() === q || it.name.toLowerCase().includes(q))) items.push({ j, it }); }));
  const leads = L.d.leads.filter(l => [l.id, l.name, l.phone, l.fromArea, l.to].join(' ').toLowerCase().includes(q));
  const tickets = L.d.tickets.filter(t => [t.id, t.subject, L.name(t.customerId)].join(' ').toLowerCase().includes(q));
  return <>
    <Section title="Jobs"><JobsTable list={jobs} q={q} empty="No matching jobs" /></Section>
    {leads.length > 0 && <Section title="Leads" count={leads.length}><div className="table-wrap"><table className="tbl"><tbody>{leads.map(l => <tr key={l.id} className="click" onClick={() => nav('/lead/' + l.id)}><td><b>{l.name}</b><span className="sub">{l.id}</span></td><td className="num">{l.phone}</td><td>{l.fromArea} → {l.to}</td><td><Pill>{l.status}</Pill></td></tr>)}</tbody></table></div></Section>}
    {tickets.length > 0 && <Section title="Tickets" count={tickets.length}><TicketList list={tickets} /></Section>}
    {items.length > 0 && <Section title="Inventory items" count={items.length}><div className="table-wrap"><table className="tbl"><tbody>{items.map(({ j, it }) => <tr key={j.id + it.id} className="click" onClick={() => nav(`/job/${j.id}?tab=inv`)}><td><span className="tag">{it.tag}</span></td><td>{it.name}</td><td>{j.id} · {L.name(j.customerId)}</td><td>{it.status === 'missing' ? <Pill dot tone="red">Missing</Pill> : it.status === 'damaged' ? <Pill dot tone="amber">Damaged</Pill> : (CHECKS.filter(k => it.chk[k + 'At']).map(k => CHECK_LABEL[k]).pop() || 'Not packed')}</td></tr>)}</tbody></table></div></Section>}
  </>;
}

/* ================= NOTIFICATIONS ================= */
export function Notifications() {
  useTitle('Notifications');
  const { L, act } = useStore();
  const router = useRouter(); const nav = h => router.push(h);
  const list = L.d.notifications.filter(n => n.at <= L.now() + MIN).sort((a, b) => b.at - a.at);
  return <Section title="All notifications" count={list.length} actions={<button className="btn sm" onClick={() => act('markAllRead', {}, 'All marked read')}>Mark all read</button>}>
    {list.length ? <div>{list.map(n => <div key={n.id} className={`notif ${n.read ? '' : 'unread'}`} onClick={() => { if (!n.read) act('markRead', { id: n.id }); if (n.link) nav(n.link.replace(/^#/, '')); }}><span className="ndot" /><div>{n.text}<small>{F.smart(n.at)} · {F.rel(n.at)}</small></div></div>)}</div> : <Empty>Nothing yet.</Empty>}
  </Section>;
}
