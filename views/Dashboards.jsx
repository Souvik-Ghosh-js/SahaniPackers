'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus, Phone, Megaphone, BellRing, AlarmClock, AlertTriangle, PhoneOff, Star, Target, Truck, IndianRupee, Hourglass, Users, ScanLine, Compass,
  ArrowRight, ClipboardList, Clock, CheckCircle2, StickyNote, UserPlus, Handshake, CircleDot, PhoneCall, Sun, TrendingUp, TrendingDown,
} from 'lucide-react';
import { CHECK_LABEL, DAY } from '../lib/logic.js';
import { useStore, useTitle } from '../lib/store.jsx';
import { F } from '../lib/format.js';
import { Kpi, Section, BarChart, HBar, Score, Person, Pill, StagePill, Stepper, Progress, Empty, Avatar } from '../components/ui.jsx';
import { JobsTable, TicketList, CommitTable, AttentionList, PerfBody } from '../components/tables.jsx';
import * as D from '../components/dialogs.jsx';

export function monthRevenue(L, n = 6) {
  const now = L.now(); const d = new Date(now); const out = [];
  const pays = L.d.jobs.flatMap(j => j.payments);
  for (let k = n - 1; k >= 0; k--) {
    const s = new Date(d.getFullYear(), d.getMonth() - k, 1).getTime(), e = new Date(d.getFullYear(), d.getMonth() - k + 1, 1).getTime();
    const ps = pays.filter(p => p.at >= s && p.at < e && p.at <= now);
    out.push({ label: new Date(s).toLocaleDateString('en-IN', { month: 'short' }), value: ps.reduce((a, p) => a + p.amount, 0), tip: `${ps.length} payments`, hl: k === 0 });
  }
  return out;
}

const CallBtn = ({ onClick, label }) => <button className="btn sm" onClick={onClick} aria-label={label || 'Call'} data-tip={label ? undefined : 'Call'}><Phone size={13} />{label}</button>;

function useAttention() {
  const { L, me, open } = useStore();
  const d = L.d, now = L.now(), items = [];
  d.tickets.filter(t => t.status === 'Open' && (t.level === 3 || t.assignedTo === me.id)).sort((a, b) => a.slaDueAt - b.slaDueAt).forEach(t => items.push({
    tone: L.ticketOverdue(t) ? 'red' : 'amber', ic: BellRing,
    title: <>{t.subject}{L.ticketOverdue(t) ? <Pill dot tone="red">Overdue {F.dur(now - t.slaDueAt)}</Pill> : <Pill dot tone="amber">Due {F.rel(t.slaDueAt)}</Pill>}</>,
    sub: <>{L.name(t.customerId)} · {t.jobId}{t.escalations.length > 0 && ` · escalated ${t.escalations.length}×, nobody answered`}</>,
    act: <><button className="btn sm primary" onClick={() => open(<D.AckTicketDialog id={t.id} />)}>Acknowledge</button><CallBtn onClick={() => open(<D.CallDialog toId={t.customerId} jobId={t.jobId} />)} /></>,
  }));
  d.commitments.filter(c => L.commitState(c) === 'Overdue').sort((a, b) => (b.byId === me.id) - (a.byId === me.id) || a.dueAt - b.dueAt).forEach(c => items.push({
    tone: 'red', ic: AlarmClock,
    title: <>{c.byId === me.id ? 'Your promise is overdue' : `${L.name(c.byId)}'s promise is overdue`}</>,
    sub: <>“{c.text}” to {L.name(c.customerId)} · due {F.rel(c.dueAt)}</>,
    act: <CallBtn label="Call" onClick={() => open(<D.CallDialog toId={c.customerId} jobId={c.jobId} />)} />,
  }));
  d.jobs.filter(j => j.status === 'Confirmed' && j.moveAt < now + 3 * DAY && (!j.captainId || !j.vehicleId || !j.crewIds.length)).sort((a, b) => a.moveAt - b.moveAt).forEach(j => items.push({
    tone: 'amber', ic: AlertTriangle, title: <>{j.id} needs a team</>,
    sub: <>Moves {F.smart(j.moveAt)} · missing {[!j.captainId && 'captain', !j.vehicleId && 'vehicle', !j.crewIds.length && 'crew'].filter(Boolean).join(', ')}</>,
    act: <button className="btn sm" onClick={() => open(<D.AssignDialog jobId={j.id} />)}>Assign team</button>,
  }));
  d.pings.filter(p => p.status === 'Missed' && !p.ackAt && L.isToday(p.createdAt)).forEach(p => items.push({
    tone: 'amber', ic: PhoneOff, title: <>{L.name(p.toId)} missed a ping</>, sub: <>“{p.message}” · {F.rel(p.createdAt)}</>,
    act: <CallBtn label="Call" onClick={() => open(<D.CallDialog toId={p.toId} jobId={p.jobId} />)} />,
  }));
  d.jobs.filter(j => j.rating && j.rating <= 3 && !j.reviewReply && j.reviewAt > now - 30 * DAY).forEach(j => items.push({
    tone: 'amber', ic: Star, title: <>{j.rating}★ review from {L.name(j.customerId)} needs a reply</>, sub: <>“{j.review}”</>,
    act: <button className="btn sm" onClick={() => open(<D.ReplyDialog jobId={j.id} />)}>Reply</button>,
  }));
  const fu = d.leads.filter(l => !['Won', 'Lost'].includes(l.status) && l.followUpAt && l.followUpAt <= now);
  if (fu.length) items.push({ tone: '', ic: Target, title: <>{fu.length} lead follow-up{fu.length > 1 ? 's' : ''} overdue</>, sub: 'Leads go cold without a call', act: <Link className="btn sm" href="/leads">Open leads</Link> });
  return items;
}

function StaffBoard({ roles, limit }) {
  const { L, open } = useStore();
  const rows = L.staff(roles).filter(u => u.active).map(u => ({ u, s: L.staffStats(u.id) })).filter(r => r.s.score !== null).sort((a, b) => a.s.score - b.s.score);
  return <div className="table-wrap"><table className="tbl"><thead><tr><th>Person</th><th className="r" data-tip="Pings acknowledged within SLA">Pings</th><th className="r" data-tip="Promises kept on time">Promises</th><th className="r">Score</th></tr></thead><tbody>
    {(limit ? rows.slice(0, limit) : rows).map(({ u, s }) => <tr key={u.id} className="click" onClick={() => open(<D.StaffDetailDialog id={u.id} />)}><td><Person id={u.id} /></td><td className="r num">{F.pct(s.pings.rate)}</td><td className="r num">{F.pct(s.commits.rate)}</td><td className="r"><Score s={s.score} /></td></tr>)}
  </tbody></table></div>;
}
function TodayMoves() {
  const { L } = useStore();
  const list = L.d.jobs.filter(j => (L.isToday(j.moveAt) || L.isActive(j)) && j.status !== 'Cancelled').sort((a, b) => a.moveAt - b.moveAt);
  return <JobsTable list={list} empty="No moves today." />;
}
const greet = ts => { const h = new Date(ts).getHours(); return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; };
const More = ({ to, children = 'View all' }) => <Link className="btn sm ghost" href={to}>{children}<ArrowRight size={13} /></Link>;

function Health({ to, icon: Ic, label, ok, value, sub, foot }) {
  return <Link className="hcard" href={to}>
    <div className="hcard-top"><span className="hic"><Ic size={15} />{label}</span><span className={`status-dot ${ok ? 'green-t' : 'red-t'}`}>{ok ? 'On track' : 'Action'}</span></div>
    <div className="hval">{value}</div><div className="hs">{sub}</div><div className="hf">{foot}</div>
  </Link>;
}

/* ================= OWNER ================= */
export function OwnerDash() {
  useTitle('Dashboard');
  const { L, me, open, act } = useStore();
  const router = useRouter(); const nav = h => router.push(h);
  const d = L.d, now = L.now();
  const today = d.jobs.filter(j => L.isToday(j.moveAt) && j.status !== 'Cancelled');
  const active = d.jobs.filter(j => L.isActive(j));
  const months = monthRevenue(L);
  const rev = months[5].value, revLast = months[4].value;
  const delivered = d.jobs.filter(j => ['Delivered', 'Closed'].includes(j.status));
  const dues = delivered.reduce((s, j) => s + L.balance(j), 0), dueJobs = delivered.filter(j => L.balance(j) > 0).length;
  const rated = d.jobs.filter(j => j.rating); const avg = rated.reduce((s, j) => s + j.rating, 0) / (rated.length || 1);
  const live = d.jobs.filter(j => L.isActive(j) || (j.status === 'Confirmed' && j.moveAt < now + 2 * DAY));
  const withCap = live.filter(j => j.captainId).length;
  const handovers = d.jobs.filter(j => j.handover && !j.handover.acceptedAt).length;
  const myOpen = d.commitments.filter(c => c.byId === me.id && c.status === 'Open');
  const myOver = myOpen.filter(c => L.commitState(c) === 'Overdue').length;
  const toTop = d.tickets.filter(t => t.status === 'Open' && t.level === 3).length;
  const missing = d.jobs.filter(j => j.status !== 'Cancelled').reduce((s, j) => s + j.items.filter(i => i.status === 'missing').length, 0);
  const tracked = active.reduce((s, j) => s + j.items.length, 0);
  const p30 = d.pings.filter(p => p.createdAt > now - 30 * DAY && p.status !== 'Pending');
  const pRate = p30.length ? p30.filter(p => p.status === 'Acknowledged').length / p30.length : null;
  const missedToday = d.pings.filter(p => p.status === 'Missed' && L.isToday(p.createdAt)).length;
  const ms = L.staffStats(me.id);
  const att = useAttention();
  const stageData = ['Confirmed', 'Packing', 'Loaded', 'In Transit', 'Unloaded', 'Delivered'].map(s => ({ label: s, value: d.jobs.filter(j => j.status === s).length }));
  const fun = ['New', 'Contacted', 'Survey Scheduled', 'Quoted', 'Won', 'Lost'].map(s => ({ label: s, value: d.leads.filter(l => l.status === s).length, tone: s === 'Lost' ? 'muted' : '' }));
  const up = rev >= revLast;
  return <>
    <div className="page-head"><div><h2>Good {greet(now)}, {me.name}</h2>
      <p>{today.length} move{today.length !== 1 ? 's' : ''} today · {active.length} in progress · {att.length ? <span className="red-t">{att.length} need{att.length === 1 ? 's' : ''} attention</span> : 'all clear'}</p></div>
      <div className="row gap wrap">
        <button className="btn" onClick={() => act('updateSettings', { patch: { ownerAvailable: !d.settings.ownerAvailable } }, d.settings.ownerAvailable ? `Marked unavailable. Owner-level escalations now go to ${L.name(d.settings.delegateId)}.` : 'You are available again.')} data-tip="While you're unavailable, owner-level escalations go to your delegate"><CircleDot size={14} className={d.settings.ownerAvailable ? 'green-t' : 'amber-t'} />{d.settings.ownerAvailable ? 'Available' : 'Away · delegating'}</button>
        <button className="btn primary" onClick={() => open(<D.NewJobDialog />)}><Plus size={15} />New booking</button>
      </div></div>
    <div className="kpis">
      <Kpi label="Moves today" value={today.length} sub={`${today.filter(j => L.isActive(j)).length} running · ${today.filter(j => j.status === 'Confirmed').length} to start`} to="/dispatch" icon={Truck} />
      <Kpi label="Collected this month" value={F.moneyK(rev)} sub={revLast ? <span className="row gap-sm">{up ? <TrendingUp size={13} className="green-t" /> : <TrendingDown size={13} className="red-t" />}{F.pct(Math.abs(rev - revLast) / revLast)} vs last month</span> : ''} to="/payments" icon={IndianRupee} />
      <Kpi label="Outstanding dues" value={F.moneyK(dues)} sub={`${dueJobs} delivered job${dueJobs !== 1 ? 's' : ''}`} tone={dues ? 'amber' : ''} to="/payments" icon={Hourglass} />
      <Kpi label="Customer rating" value={avg.toFixed(2)} sub={`${rated.length} reviews · ${F.pct(rated.filter(j => j.rating >= 4).length / (rated.length || 1))} are 4★+`} to="/reviews" icon={Star} />
    </div>
    <div className="sec-title">Problem tracker</div>
    <div className="health">
      <Health to="/jobs" icon={Compass} label="Supervisor coordination" ok={withCap === live.length && !handovers} value={`${withCap}/${live.length}`} sub="live jobs with one captain" foot={handovers ? <span className="amber-t">{handovers} handover{handovers > 1 ? 's' : ''} awaiting acceptance</span> : 'No pending handovers'} />
      <Health to="/commitments" icon={PhoneCall} label="Your callbacks" ok={!myOver && !toTop} value={myOver ? <span className="red-t">{myOver} overdue</span> : `${myOpen.length} open`} sub={`${toTop} request${toTop !== 1 ? 's' : ''} at owner level`} foot={`${F.pct(ms.commits.rate)} of your promises kept on time`} />
      <Health to="/jobs" icon={ScanLine} label="Missing items" ok={!missing} value={missing ? <span className="red-t">{missing} flagged</span> : '0 missing'} sub={`${tracked} items tracked in ${active.length} live moves`} foot="Scanned at pack, load, unload, delivery" />
      <Health to="/pings" icon={Megaphone} label="Crew answering" ok={!missedToday} value={F.pct(pRate)} sub={`pings answered in ${d.settings.pingSlaMin} min (30d)`} foot={missedToday ? <span className="red-t">{missedToday} missed today</span> : 'None missed today'} />
    </div>
    <div className="grid-6-4">
      <Section title="Needs attention" count={att.length} countTone={att.length ? 'red' : ''}><AttentionList items={att} /></Section>
      <Section title="Collections" sub="last 6 months" actions={<More to="/reports">Reports</More>}><BarChart data={months} fmt={F.moneyK} height={190} /></Section>
    </div>
    <Section title="Today's moves" actions={<More to="/dispatch">Dispatch</More>}><TodayMoves /></Section>
    <div className="grid3">
      <Section title="Jobs by stage"><HBar data={stageData} onClick={() => nav('/jobs')} /></Section>
      <Section title="Lead funnel"><HBar data={fun} onClick={() => nav('/leads')} /></Section>
      <Section title="Lowest scores" actions={<More to="/staff">Staff</More>}><StaffBoard roles={['ops', 'sup', 'crew']} limit={5} /></Section>
    </div>
  </>;
}

/* ================= OPS ================= */
export function OpsDash() {
  useTitle('Dashboard');
  const { L, open } = useStore();
  const d = L.d, now = L.now();
  const newLeads = d.leads.filter(l => l.createdAt > now - DAY && l.createdAt <= now).length;
  const fu = d.leads.filter(l => !['Won', 'Lost'].includes(l.status) && l.followUpAt && l.followUpAt <= now).sort((a, b) => a.followUpAt - b.followUpAt);
  const today = d.jobs.filter(j => L.isToday(j.moveAt) && j.status !== 'Cancelled');
  const unassigned = d.jobs.filter(j => j.status === 'Confirmed' && j.moveAt < now + 3 * DAY && (!j.captainId || !j.vehicleId || !j.crewIds.length)).sort((a, b) => a.moveAt - b.moveAt);
  const openT = d.tickets.filter(t => t.status === 'Open').sort((a, b) => a.slaDueAt - b.slaDueAt);
  const onDuty = [...new Set(d.jobs.filter(j => (L.isToday(j.moveAt) || L.isActive(j)) && j.status !== 'Cancelled').flatMap(j => [j.captainId, ...j.crewIds]).filter(Boolean))];
  const field = L.staff(['sup', 'crew']).filter(u => u.active);
  const inCount = field.filter(u => L.checkedIn(u.id)).length;
  const notIn = onDuty.filter(u => !L.checkedIn(u));
  return <>
    <div className="page-head"><div><h2>Operations</h2><p>{F.day(now)} · {today.length} moves · {openT.length} open requests · {fu.length} follow-ups due</p></div>
      <div className="row gap wrap"><button className="btn" onClick={() => open(<D.LeadDialog />)}><UserPlus size={15} />New lead</button><button className="btn" onClick={() => open(<D.PingDialog />)}><Megaphone size={15} />Ping crew</button><button className="btn primary" onClick={() => open(<D.NewJobDialog />)}><Plus size={15} />New booking</button></div></div>
    <div className="kpis k6">
      <Kpi label="New leads (24h)" value={newLeads} to="/leads" icon={Target} />
      <Kpi label="Follow-ups due" value={fu.length} tone={fu.length ? 'amber' : ''} to="/leads" icon={PhoneCall} />
      <Kpi label="Moves today" value={today.length} to="/dispatch" icon={Truck} />
      <Kpi label="Unassigned (72h)" value={unassigned.length} tone={unassigned.length ? 'red' : ''} to="/dispatch" icon={AlertTriangle} />
      <Kpi label="Open requests" value={openT.length} sub={`${openT.filter(t => L.ticketOverdue(t)).length} overdue`} tone={openT.some(t => L.ticketOverdue(t)) ? 'red' : ''} to="/tickets" icon={BellRing} />
      <Kpi label="Checked in" value={`${inCount}/${field.length}`} sub={notIn.length ? `${notIn.length} on duty not in` : 'All on duty are in'} tone={notIn.length ? 'amber' : ''} to="/staff" icon={Users} />
    </div>
    <Section title="Today's moves" actions={<More to="/dispatch">Dispatch</More>}><TodayMoves /></Section>
    <div className="grid2">
      <Section title="Request queue" count={openT.length} actions={<More to="/tickets" />}><TicketList list={openT.slice(0, 6)} empty="No open requests." /></Section>
      <div className="stack">
        <Section title="On duty, not checked in" count={notIn.length} countTone={notIn.length ? 'red' : ''}>{notIn.length ? <div className="list">{notIn.map(u => { const j = L.busy(u, now); return <div key={u} className="li"><div className="li-main"><Person id={u} sub={`${L.user(u).skill || L.roleOf(u)}${j ? ' · ' + j.id : ''}`} /></div><div className="li-act"><CallBtn label="Call" onClick={() => open(<D.CallDialog toId={u} jobId={j?.id} />)} /><button className="btn sm" onClick={() => open(<D.PingDialog toId={u} jobId={j?.id || ''} message="Please check in and confirm you are on the way" />)}><Megaphone size={13} />Ping</button></div></div>; })}</div> : <Empty icon={CheckCircle2}>Everyone on duty has checked in.</Empty>}</Section>
        <Section title="Unassigned upcoming jobs" count={unassigned.length}>{unassigned.length ? <div className="list">{unassigned.map(j => <div key={j.id} className="li"><div className="li-main"><div className="li-title"><Link className="link" href={'/job/' + j.id}>{j.id}</Link><span className="faint">· {j.type}</span></div><div className="li-sub">{F.smart(j.moveAt)} · {j.from.area} → {j.to.area} · needs {[!j.captainId && 'captain', !j.vehicleId && 'vehicle', !j.crewIds.length && 'crew'].filter(Boolean).join(', ')}</div></div><div className="li-act"><button className="btn sm primary" onClick={() => open(<D.AssignDialog jobId={j.id} />)}>Assign</button></div></div>)}</div> : <Empty icon={CheckCircle2}>All upcoming jobs are staffed.</Empty>}</Section>
      </div>
    </div>
    <Section title="Lead follow-ups due" count={fu.length}>{fu.length ? <div className="list">{fu.map(l => <div key={l.id} className="li"><div className="li-main"><div className="li-title"><Link className="link" href={'/lead/' + l.id}>{l.name}</Link><Pill>{l.status}</Pill></div><div className="li-sub">{l.type} · {l.fromArea} → {l.to} · <span className="red-t">due {F.rel(l.followUpAt)}</span> · {L.name(l.assignedTo)}</div></div><div className="li-act"><button className="btn sm" onClick={() => open(<D.LeadCallDialog id={l.id} />)}><Phone size={13} />Log call</button></div></div>)}</div> : <Empty icon={CheckCircle2}>No overdue follow-ups.</Empty>}</Section>
  </>;
}

/* ================= SUPERVISOR ================= */
function SupJobCard({ j }) {
  const { L, open } = useStore();
  const c = L.items(j), g = L.stageGate(j), cust = L.cust(j.customerId) || {}, chk = L.activeCheck(j);
  return <div className="card jobcard">
    <div className="jc-head"><div><div className="row gap"><Link href={'/job/' + j.id}><b>{j.id}</b></Link><span className="faint">· {j.type}</span><StagePill s={j.status} /></div><div className="faint small">{F.smart(j.moveAt)} · {j.from.area} → {j.to.area}</div></div>
      <div className="row gap"><button className="btn sm" onClick={() => open(<D.CallDialog toId={j.customerId} jobId={j.id} />)}><Phone size={13} />{(cust.name || '').split(' ')[0]}</button><Link className="btn sm primary" href={`/job/${j.id}?tab=inv`}><ScanLine size={14} />Scan items</Link></div></div>
    <Stepper job={j} />
    {j.brief && <div className="brief"><StickyNote size={14} />{j.brief}</div>}
    <div className="jc-body">
      <div><span className="lbl-s">Items</span>{chk.length ? chk.map(k => <div key={k} className="mini-prog"><span>{CHECK_LABEL[k]}</span><Progress done={c[k]} total={c.active} /><b>{c[k]}/{c.active}</b></div>) : <div className="small">{c.total} items{c.missing > 0 && <span className="red-t"> · {c.missing} missing</span>}</div>}</div>
      <div><span className="lbl-s">Next step</span>{g.next ? (g.ok ? <button className="btn sm primary" onClick={() => open(<AdvanceConfirm j={j} />)}>Mark “{g.next}”</button> : <><div className="small muted">Before “{g.next}”:</div><ul className="reasons">{g.reasons.map(r => <li key={r}>{r}</li>)}</ul></>) : <span className="faint small">None</span>}</div>
    </div>
    <div className="crew-row">{j.crewIds.map(u => { const ci = L.checkedIn(u); const pend = L.d.pings.find(p => p.toId === u && !p.ackAt && p.createdAt > L.now() - DAY); return <span key={u} className={`cchip ${ci ? 'in' : 'out'}`}><span className="s-dot" /><span>{L.name(u)}</span><small>{ci ? F.time(ci.at) : 'not in'}{pend ? ' · ping ' + (pend.status === 'Missed' ? 'missed' : 'pending') : ''}</small><button className="btn sm icon ghost" onClick={() => open(<D.CallDialog toId={u} jobId={j.id} />)} data-tip="Call" aria-label="Call"><Phone size={13} /></button><button className="btn sm icon ghost" onClick={() => open(<D.PingDialog toId={u} jobId={j.id} />)} data-tip="Ping" aria-label="Ping"><Megaphone size={13} /></button></span>; })}{!j.crewIds.length && <span className="faint small">No crew assigned</span>}</div>
  </div>;
}
export function AdvanceConfirm({ j }) {
  const { L, act } = useStore();
  const g = L.stageGate(j);
  if (g.next === 'Delivered') return <D.OtpDialog jobId={j.id} />;
  return <D.ConfirmDialog title={`Mark ${j.id} as “${g.next}”?`} msg={{ Packing: 'Crew has started packing. The customer will be notified.', Loaded: 'Every item has been scanned onto the vehicle.', 'In Transit': 'The vehicle is leaving now. The customer will be notified.', Unloaded: 'Every item has been scanned off the vehicle. The customer will be asked to verify delivery.', Closed: 'Payment is complete and nothing is pending. Close the job?' }[g.next]} yes={`Mark ${g.next}`} onYes={() => act('advanceStage', { jobId: j.id }, `${j.id} moved to ${g.next}`)} />;
}
function PingBanner({ p, big }) {
  const { L, open, act } = useStore();
  const missed = p.status === 'Missed';
  return <div className={`banner ping-card ${missed ? 'red' : 'amber'} ${big ? 'big' : ''}`}>
    <div className="b-main"><span className="b-ic"><Megaphone size={17} /></span><div>
      <div className="faint small">{L.name(p.fromId)} · {F.rel(p.createdAt)}{p.jobId ? ' · ' + p.jobId : ''}</div>
      <div className="msg">{p.message}</div>
      <div className={`small ${missed ? 'red-t' : 'amber-t'}`}>{missed ? `Missed the ${L.d.settings.pingSlaMin}-minute window. Reply now.` : 'Reply ' + F.rel(p.dueAt)}</div>
    </div></div>
    {big ? <div className="quick">{['On my way', 'Reached', 'Done', '15 min late'].map(r => <button key={r} className={`btn ${r === 'On my way' ? 'primary' : ''}`} onClick={() => act('ackPing', { id: p.id, reply: r }, x => x.late ? 'Sent (late reply)' : 'Acknowledged')}>{r}</button>)}</div>
      : <button className="btn primary" onClick={() => open(<D.AckPingDialog id={p.id} />)}>Acknowledge</button>}
  </div>;
}
export function SupDash() {
  useTitle('My day');
  const { L, me, open, act } = useStore();
  const d = L.d, now = L.now();
  const mine = L.jobsOf(me.id);
  const hand = d.jobs.filter(j => j.handover && !j.handover.acceptedAt && j.handover.toId === me.id);
  const live = mine.filter(j => j.captainId === me.id && (L.isActive(j) || (L.isToday(j.moveAt) && j.status === 'Confirmed')));
  const upcoming = mine.filter(j => j.status === 'Confirmed' && !L.isToday(j.moveAt) && j.moveAt > now).sort((a, b) => a.moveAt - b.moveAt);
  const tickets = d.tickets.filter(t => t.assignedTo === me.id && t.status !== 'Resolved').sort((a, b) => a.slaDueAt - b.slaDueAt);
  const promises = d.commitments.filter(c => c.byId === me.id && c.status === 'Open').sort((a, b) => a.dueAt - b.dueAt);
  const myPings = d.pings.filter(p => p.toId === me.id && !p.ackAt && p.createdAt > now - DAY);
  const surveys = d.leads.filter(l => l.surveyBy === me.id && l.status === 'Survey Scheduled');
  const s = L.staffStats(me.id), ci = L.checkedIn(me.id);
  return <>
    <div className="page-head"><div><h2>Hello, {me.name.split(' ')[0]}</h2><p>Captain of {live.length} job{live.length !== 1 ? 's' : ''} today. Each one is yours from packing to delivery.</p></div>
      <div className="row gap">{ci ? <Pill dot tone="green">Checked in {F.time(ci.at)}</Pill> : <button className="btn primary" onClick={() => act('checkIn', {}, r => r.late ? 'Checked in (late)' : 'Checked in')}><Clock size={15} />Check in</button>}<span className="row gap-sm faint small">My score <Score s={s.score} /></span></div></div>
    {myPings.map(p => <PingBanner key={p.id} p={p} />)}
    {hand.map(j => <div key={j.id} className="banner blue handover-card"><div className="b-main"><span className="b-ic"><Handshake size={17} /></span><div><b>Handover request for <Link className="link" href={'/job/' + j.id}>{j.id}</Link></b> <span className="muted">from {L.name(j.handover.fromId)}</span><p className="quote">“{j.handover.note}”</p><small className="faint">Requested {F.rel(j.handover.at)}. {L.name(j.handover.fromId)} stays accountable until you accept.</small></div></div><button className="btn primary" onClick={() => act('acceptHandover', { jobId: j.id }, `You are now captain of ${j.id}`)}>Accept & become captain</button></div>)}
    {tickets.length > 0 && <Section title="My open requests" count={tickets.length}><TicketList list={tickets} /></Section>}
    {live.length ? live.map(j => <SupJobCard key={j.id} j={j} />) : <div className="card"><Empty icon={Truck}>No live job for you today.</Empty></div>}
    <div className="grid2">
      <Section title="My promises" count={promises.length} actions={<button className="btn sm" onClick={() => open(<D.CommitDialog />)}><Plus size={14} />Log promise</button>}><CommitTable list={promises} empty="No open promises." /></Section>
      <Section title="Upcoming">{upcoming.length || surveys.length ? <div className="list">
        {surveys.map(l => <div key={l.id} className="li"><span className="li-ic blue"><ClipboardList size={15} /></span><div className="li-main"><div className="li-title">Site survey · {l.name}</div><div className="li-sub">{F.smart(l.surveyAt)} · {l.fromArea} · {l.phone}</div></div></div>)}
        {upcoming.map(j => <div key={j.id} className="li"><span className="li-ic"><Truck size={15} /></span><div className="li-main"><div className="li-title"><Link className="link" href={'/job/' + j.id}>{j.id}</Link><span className="faint">· {j.type} · {j.captainId === me.id ? 'Captain' : 'Crew'}</span></div><div className="li-sub">{F.smart(j.moveAt)} · {j.from.area} → {j.to.area}</div></div><StagePill s={j.status} /></div>)}
      </div> : <Empty>Nothing scheduled.</Empty>}</Section>
    </div>
  </>;
}

/* ================= CREW ================= */
export function CrewHome() {
  useTitle('Today');
  const { L, me, act, open } = useStore();
  const d = L.d, now = L.now();
  const ci = L.checkedIn(me.id);
  const pend = d.pings.filter(p => p.toId === me.id && !p.ackAt && p.createdAt > now - DAY).sort((a, b) => a.createdAt - b.createdAt);
  const mine = L.jobsOf(me.id).filter(j => !['Closed', 'Cancelled'].includes(j.status));
  const todayJ = mine.filter(j => L.isToday(j.moveAt) || L.isActive(j));
  const next = mine.filter(j => j.moveAt > now && !L.isToday(j.moveAt)).sort((a, b) => a.moveAt - b.moveAt);
  const s = L.staffStats(me.id);
  return <>
    {ci ? <div className="checked"><CheckCircle2 size={20} />Checked in at {F.time(ci.at)}</div>
      : <button className="checkin" onClick={() => act('checkIn', {}, r => r.late ? 'Checked in late. Office notified.' : 'Checked in')}><Clock size={22} /><span>Check in now<small>Tap when you reach the site or start duty</small></span></button>}
    {pend.length > 0 && <div className="sec-title">Messages waiting for you <span className="count red">{pend.length}</span></div>}
    {pend.map(p => <PingBanner key={p.id} p={p} big />)}
    <div className="sec-title">Today's work</div>
    {todayJ.length ? todayJ.map(j => { const c = L.items(j); const chk = L.activeCheck(j); const k = chk[chk.length - 1]; return <div key={j.id} className="card jobcard">
      <div className="jc-head"><div><div className="row gap"><b>{j.id}</b><span className="faint">· {j.type}</span><StagePill s={j.status} /></div><div className="faint small">{F.smart(j.moveAt)}</div></div></div>
      <div className="addr" style={{ marginTop: 12 }}><div><span className="lbl-s">Pickup</span>{j.from.addr}<span className="faint small block">Floor {j.from.floor} · {j.from.lift ? 'Lift' : 'No lift'}</span></div><div><span className="lbl-s">Drop</span>{j.to.addr}<span className="faint small block">Floor {j.to.floor} · {j.to.lift ? 'Lift' : 'No lift'}</span></div></div>
      {j.brief && <div className="brief"><StickyNote size={14} />{j.brief}</div>}
      <div className="row gap wrap px pb">{k && k !== 'delivered' && <Link className="btn primary" href={`/job/${j.id}?tab=inv`}><ScanLine size={15} />Scan items ({c[k]}/{c.active} {CHECK_LABEL[k].toLowerCase()})</Link>}{j.captainId && <button className="btn" onClick={() => open(<D.CallDialog toId={j.captainId} jobId={j.id} />)}><Phone size={14} />Captain {L.name(j.captainId)}</button>}<Link className="btn ghost" href={'/job/' + j.id}>Open job</Link></div>
    </div>; }) : <div className="card"><Empty icon={Sun}>No job assigned for today.</Empty></div>}
    <div className="grid2">
      <Section title="Coming up">{next.length ? <div className="list">{next.map(j => <div key={j.id} className="li"><div className="li-main"><div className="li-title">{F.day(j.moveAt)}, {F.time(j.moveAt)}</div><div className="li-sub">{j.id} · {j.from.area} → {j.to.area} · Captain {L.name(j.captainId)}</div></div></div>)}</div> : <Empty>Nothing scheduled.</Empty>}</Section>
      <Section title="My performance" actions={<More to="/me">Details</More>}>
        <div className="mini-stats"><div><b>{F.pct(s.pings.rate)}</b><small>On time</small></div><div><b>{F.mins(s.pings.avgMin)}</b><small>Avg reply</small></div><div><b>{s.pings.missed}</b><small>Missed</small></div><div><Score s={s.score} /><small className="block" style={{ marginTop: 4 }}>Score</small></div></div>
      </Section>
    </div>
  </>;
}

export function MyPerformance() { useTitle('My performance'); const { me } = useStore(); return <PerfBody uid={me.id} />; }
