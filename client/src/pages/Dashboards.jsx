import { Link, useNavigate } from 'react-router-dom';
import { CHECK_LABEL, DAY } from '@shared/logic.js';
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

function useAttention() {
  const { L, me, open } = useStore();
  const d = L.d, now = L.now(), items = [];
  d.tickets.filter(t => t.status === 'Open' && (t.level === 3 || t.assignedTo === me.id)).sort((a, b) => a.slaDueAt - b.slaDueAt).forEach(t => items.push({
    tone: L.ticketOverdue(t) ? 'red' : 'amber', ic: '🔔',
    text: <><b>{t.subject}</b>: {L.name(t.customerId)} ({t.jobId}). {t.escalations.length > 0 && `Escalated ${t.escalations.length}× because nobody answered. `}{L.ticketOverdue(t) ? <b className="red-t">Overdue by {F.dur(now - t.slaDueAt)}</b> : 'Due ' + F.rel(t.slaDueAt)}</>,
    act: <><button className="btn sm primary" onClick={() => open(<D.AckTicketDialog id={t.id} />)}>Acknowledge</button><button className="btn sm ghost" onClick={() => open(<D.CallDialog toId={t.customerId} jobId={t.jobId} />)}>📞</button></>,
  }));
  d.commitments.filter(c => L.commitState(c) === 'Overdue').sort((a, b) => (b.byId === me.id) - (a.byId === me.id) || a.dueAt - b.dueAt).forEach(c => items.push({
    tone: 'red', ic: '⏰',
    text: <>{c.byId === me.id ? <b>Your promise</b> : <><b>{L.name(c.byId)}</b>'s promise</>} to {L.name(c.customerId)} is overdue: “{c.text}” (due {F.rel(c.dueAt)})</>,
    act: <><button className="btn sm ghost" onClick={() => open(<D.CallDialog toId={c.customerId} jobId={c.jobId} />)}>📞 Call</button></>,
  }));
  d.jobs.filter(j => j.status === 'Confirmed' && j.moveAt < now + 3 * DAY && (!j.captainId || !j.vehicleId || !j.crewIds.length)).sort((a, b) => a.moveAt - b.moveAt).forEach(j => items.push({
    tone: 'amber', ic: '⚠', text: <><b>{j.id}</b> moves {F.smart(j.moveAt)}. Still needs: {[!j.captainId && 'captain', !j.vehicleId && 'vehicle', !j.crewIds.length && 'crew'].filter(Boolean).join(', ')}</>,
    act: <button className="btn sm" onClick={() => open(<D.AssignDialog jobId={j.id} />)}>Assign team</button>,
  }));
  d.pings.filter(p => p.status === 'Missed' && !p.ackAt && L.isToday(p.createdAt)).forEach(p => items.push({
    tone: 'amber', ic: '📵', text: <><b>{L.name(p.toId)}</b> did not acknowledge: “{p.message}” ({F.rel(p.createdAt)})</>,
    act: <button className="btn sm ghost" onClick={() => open(<D.CallDialog toId={p.toId} jobId={p.jobId} />)}>📞 Call</button>,
  }));
  d.jobs.filter(j => j.rating && j.rating <= 3 && !j.reviewReply && j.reviewAt > now - 30 * DAY).forEach(j => items.push({
    tone: 'amber', ic: '★', text: <>{j.rating}★ review from <b>{L.name(j.customerId)}</b> has no reply yet: “{j.review}”</>,
    act: <button className="btn sm" onClick={() => open(<D.ReplyDialog jobId={j.id} />)}>Reply</button>,
  }));
  const fu = d.leads.filter(l => !['Won', 'Lost'].includes(l.status) && l.followUpAt && l.followUpAt <= now);
  if (fu.length) items.push({ tone: 'grey', ic: '🎯', text: <><b>{fu.length} lead follow-up{fu.length > 1 ? 's' : ''}</b> overdue. Leads go cold without a call.</>, act: <Link className="btn sm" to="/leads">Open leads</Link> });
  return items;
}

function StaffBoard({ roles, limit }) {
  const { L, open } = useStore();
  const rows = L.staff(roles).filter(u => u.active).map(u => ({ u, s: L.staffStats(u.id) })).filter(r => r.s.score !== null).sort((a, b) => a.s.score - b.s.score);
  return <div className="table-wrap"><table className="tbl"><thead><tr><th>Person</th><th className="c">Score</th><th className="c" data-tip="Pings acknowledged within SLA">Pings</th><th className="c" data-tip="Tickets acknowledged within SLA">Tickets</th><th className="c">Promises</th></tr></thead><tbody>
    {(limit ? rows.slice(0, limit) : rows).map(({ u, s }) => <tr key={u.id} className="click" onClick={() => open(<D.StaffDetailDialog id={u.id} />)}><td><Person id={u.id} /></td><td className="c"><Score s={s.score} /></td><td className="c">{F.pct(s.pings.rate)}</td><td className="c">{F.pct(s.tickets.rate)}{s.tickets.escalatedAway > 0 && <small className="block red-t">{s.tickets.escalatedAway} escalated</small>}</td><td className="c">{F.pct(s.commits.rate)}</td></tr>)}
  </tbody></table></div>;
}
function TodayMoves() {
  const { L } = useStore();
  const list = L.d.jobs.filter(j => (L.isToday(j.moveAt) || L.isActive(j)) && j.status !== 'Cancelled').sort((a, b) => a.moveAt - b.moveAt);
  return <JobsTable list={list} empty="No moves today." />;
}
const greet = ts => { const h = new Date(ts).getHours(); return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; };

/* ================= OWNER ================= */
export function OwnerDash() {
  useTitle('Owner Dashboard');
  const { L, me, open, act } = useStore();
  const nav = useNavigate();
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
  const handed = d.jobs.filter(j => (j.handovers || []).length).length;
  const myOpen = d.commitments.filter(c => c.byId === me.id && c.status === 'Open');
  const myOver = myOpen.filter(c => L.commitState(c) === 'Overdue').length;
  const toTop = d.tickets.filter(t => t.status === 'Open' && t.level === 3).length;
  const missing = d.jobs.filter(j => j.status !== 'Cancelled').reduce((s, j) => s + j.items.filter(i => i.status === 'missing').length, 0);
  const tracked = active.reduce((s, j) => s + j.items.length, 0);
  const p30 = d.pings.filter(p => p.createdAt > now - 30 * DAY && p.status !== 'Pending');
  const pRate = p30.length ? p30.filter(p => p.status === 'Acknowledged').length / p30.length : null;
  const missedToday = d.pings.filter(p => p.status === 'Missed' && L.isToday(p.createdAt)).length;
  const worst = L.staff('crew').map(u => ({ u, s: L.staffStats(u.id) })).filter(x => x.s.pings.rate !== null).sort((a, b) => a.s.pings.rate - b.s.pings.rate)[0];
  const ms = L.staffStats(me.id);
  const att = useAttention();
  const stageData = ['Confirmed', 'Packing', 'Loaded', 'In Transit', 'Unloaded', 'Delivered'].map(s => ({ label: s, value: d.jobs.filter(j => j.status === s).length }));
  const fun = ['New', 'Contacted', 'Survey Scheduled', 'Quoted', 'Won', 'Lost'].map(s => ({ label: s, value: d.leads.filter(l => l.status === s).length, tone: s === 'Lost' ? 'muted' : '' }));
  return <>
    <div className="hello"><div><h2>Good {greet(now)}, {me.name}</h2>
      <p className="muted">{today.length} move{today.length !== 1 ? 's' : ''} today · {active.length} in progress · {att.length ? <b className="red-t">{att.length} item{att.length > 1 ? 's' : ''} need your attention</b> : 'all clear'}</p></div>
      <div className="row gap wrap">
        <button className="btn" onClick={() => act('updateSettings', { patch: { ownerAvailable: !d.settings.ownerAvailable } }, d.settings.ownerAvailable ? `You're marked unavailable. Top-level escalations now go to ${L.name(d.settings.delegateId)}.` : 'You are available again.')} data-tip="When you're busy, owner-level escalations go to your delegate, so customers are never left waiting">{d.settings.ownerAvailable ? '🟢 I’m available' : '🟠 Unavailable (delegating)'}</button>
        <button className="btn primary" onClick={() => open(<D.NewJobDialog />)}>+ New booking</button>
      </div></div>
    <div className="kpis">
      <Kpi label="Moves today" value={today.length} sub={`${today.filter(j => L.isActive(j)).length} running · ${today.filter(j => j.status === 'Confirmed').length} yet to start`} to="/dispatch" icon="🚚" />
      <Kpi label="Collected this month" value={F.moneyK(rev)} sub={revLast ? `${rev >= revLast ? '▲' : '▼'} ${F.pct(Math.abs(rev - revLast) / revLast)} vs last month (${F.moneyK(revLast)})` : ''} to="/payments" icon="₹" />
      <Kpi label="Outstanding dues" value={F.moneyK(dues)} sub={`${dueJobs} delivered job${dueJobs !== 1 ? 's' : ''} with balance`} tone={dues ? 'amber' : ''} to="/payments" icon="⌛" />
      <Kpi label="Customer rating" value={avg.toFixed(2) + ' ★'} sub={`${rated.length} reviews · ${F.pct(rated.filter(j => j.rating >= 4).length / (rated.length || 1))} are 4★ or 5★`} to="/reviews" icon="★" />
    </div>
    <h3 className="sec-title">Your 4 problems, measured live</h3>
    <div className="probs">
      <Link className="prob" to="/jobs"><div className="ph"><span>🧭</span>Supervisor coordination</div><div className="pv">{withCap}/{live.length}</div><div className="ps">live and next-48h jobs with one accountable Move Captain</div><div className="pf">{handovers ? <b className="amber-t">{handovers} handover{handovers > 1 ? 's' : ''} awaiting acceptance</b> : 'No pending handovers'} · {handed} formal handover{handed !== 1 ? 's' : ''} logged</div></Link>
      <Link className={`prob ${myOver || toTop ? 'bad' : ''}`} to="/commitments"><div className="ph"><span>📞</span>Your callbacks & promises</div><div className="pv">{myOver ? <span className="red-t">{myOver} overdue</span> : `${myOpen.length} open`}</div><div className="ps">{toTop} request{toTop !== 1 ? 's are' : ' is'} at owner level right now</div><div className="pf">Your record: {F.pct(ms.commits.rate)} of promises kept on time · {ms.commits.broken} broken</div></Link>
      <Link className={`prob ${missing ? 'bad' : ''}`} to="/jobs"><div className="ph"><span>📦</span>Missing items</div><div className="pv">{missing ? <span className="red-t">{missing} flagged</span> : '0 missing'}</div><div className="ps">{tracked} items tracked across {active.length} live moves</div><div className="pf">Every item is scanned at pack → load → unload → delivery</div></Link>
      <Link className={`prob ${missedToday ? 'bad' : ''}`} to="/pings"><div className="ph"><span>📣</span>Crew answering calls</div><div className="pv">{F.pct(pRate)}</div><div className="ps">of pings acknowledged within {d.settings.pingSlaMin} min (last 30 days)</div><div className="pf">{missedToday ? <b className="red-t">{missedToday} missed today</b> : 'None missed today'} · slowest: {worst ? worst.u.name : '—'}</div></Link>
    </div>
    <div className="grid2">
      <Section title="Needs your attention" count={att.length}><AttentionList items={att} /></Section>
      <Section title="Collections, last 6 months" actions={<Link className="btn sm ghost" to="/reports">Reports →</Link>}><BarChart data={months} fmt={F.moneyK} height={200} /></Section>
    </div>
    <Section title="Today's moves" actions={<Link className="btn sm ghost" to="/dispatch">Dispatch board →</Link>}><TodayMoves /></Section>
    <div className="grid3">
      <Section title="Jobs by stage"><HBar data={stageData} onClick={() => nav('/jobs')} /></Section>
      <Section title="Lead funnel"><HBar data={fun} onClick={() => nav('/leads')} /></Section>
      <Section title="Accountability, lowest first" actions={<Link className="btn sm ghost" to="/staff">All staff →</Link>}><StaffBoard roles={['ops', 'sup', 'crew']} limit={6} /></Section>
    </div>
  </>;
}

/* ================= OPS ================= */
export function OpsDash() {
  useTitle('Ops Dashboard');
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
    <div className="hello"><div><h2>Operations: {F.day(now)}</h2><p className="muted">{today.length} moves today · {openT.length} open requests · {fu.length} follow-ups due</p></div>
      <div className="row gap wrap"><button className="btn" onClick={() => open(<D.LeadDialog />)}>+ New lead</button><button className="btn" onClick={() => open(<D.PingDialog />)}>📣 Ping crew</button><button className="btn primary" onClick={() => open(<D.NewJobDialog />)}>+ New booking</button></div></div>
    <div className="kpis six">
      <Kpi label="New leads (24h)" value={newLeads} to="/leads" icon="🎯" />
      <Kpi label="Follow-ups due" value={fu.length} tone={fu.length ? 'amber' : ''} to="/leads" icon="☎" />
      <Kpi label="Moves today" value={today.length} to="/dispatch" icon="🚚" />
      <Kpi label="Unassigned (72h)" value={unassigned.length} tone={unassigned.length ? 'red' : ''} to="/dispatch" icon="⚠" />
      <Kpi label="Open requests" value={openT.length} sub={`${openT.filter(t => L.ticketOverdue(t)).length} overdue`} tone={openT.some(t => L.ticketOverdue(t)) ? 'red' : ''} to="/tickets" icon="🔔" />
      <Kpi label="Field staff checked in" value={`${inCount}/${field.length}`} sub={notIn.length ? `${notIn.length} on duty today not in yet` : 'All on-duty staff in'} tone={notIn.length ? 'amber' : ''} to="/staff" icon="🕘" />
    </div>
    <Section title="Today's moves" actions={<Link className="btn sm ghost" to="/dispatch">Dispatch →</Link>}><TodayMoves /></Section>
    <div className="grid2">
      <Section title="Request queue" count={openT.length} actions={<Link className="btn sm ghost" to="/tickets">All →</Link>}><TicketList list={openT.slice(0, 6)} empty="No open requests 🎉" /></Section>
      <div className="stack">
        <Section title="On duty but not checked in" count={notIn.length}>{notIn.length ? <div className="plist">{notIn.map(u => { const j = L.busy(u, now); return <div key={u} className="prow"><Person id={u} sub={`${L.user(u).skill || L.roleOf(u)}${j ? ' · ' + j.id : ''}`} /><span className="row gap"><button className="btn sm ghost" onClick={() => open(<D.CallDialog toId={u} jobId={j?.id} />)}>📞 Call</button><button className="btn sm" onClick={() => open(<D.PingDialog toId={u} jobId={j?.id || ''} message="Please check in and confirm you are on the way" />)}>📣 Ping</button></span></div>; })}</div> : <Empty>Everyone on duty has checked in.</Empty>}</Section>
        <Section title="Unassigned upcoming jobs" count={unassigned.length}>{unassigned.length ? <div className="plist">{unassigned.map(j => <div key={j.id} className="prow"><span><b><Link to={'/job/' + j.id}>{j.id}</Link></b> · {j.type} · {F.smart(j.moveAt)}<small className="block muted">{j.from.area} → {j.to.area} · needs {[!j.captainId && 'captain', !j.vehicleId && 'vehicle', !j.crewIds.length && 'crew'].filter(Boolean).join(', ')}</small></span><button className="btn sm primary" onClick={() => open(<D.AssignDialog jobId={j.id} />)}>Assign</button></div>)}</div> : <Empty>All upcoming jobs are staffed.</Empty>}</Section>
      </div>
    </div>
    <Section title="Lead follow-ups due" count={fu.length}>{fu.length ? <div className="plist">{fu.map(l => <div key={l.id} className="prow"><span><b><Link to={'/lead/' + l.id}>{l.name}</Link></b> · {l.type} · {l.fromArea} → {l.to} <Pill>{l.status}</Pill><small className="block red-t">Follow-up was due {F.rel(l.followUpAt)} · {L.name(l.assignedTo)}</small></span><button className="btn sm" onClick={() => open(<D.LeadCallDialog id={l.id} />)}>📞 Log call</button></div>)}</div> : <Empty>No overdue follow-ups.</Empty>}</Section>
  </>;
}

/* ================= SUPERVISOR ================= */
function SupJobCard({ j }) {
  const { L, open } = useStore();
  const c = L.items(j), g = L.stageGate(j), cust = L.cust(j.customerId) || {}, chk = L.activeCheck(j);
  return <div className="card jobcard">
    <div className="jc-head"><div><Link to={'/job/' + j.id}><b>{j.id}</b></Link> · {j.type} <StagePill s={j.status} /><div className="muted small">{F.smart(j.moveAt)} · {j.from.area} → {j.to.area}</div></div>
      <div className="row gap"><button className="btn sm ghost" onClick={() => open(<D.CallDialog toId={j.customerId} jobId={j.id} />)}>📞 {(cust.name || '').split(' ')[0]}</button><Link className="btn sm primary" to={`/job/${j.id}?tab=inv`}>📦 Scan items</Link></div></div>
    <Stepper job={j} />
    {j.brief && <div className="brief">📝 {j.brief}</div>}
    <div className="jc-grid">
      <div><span className="lbl">Items</span>{chk.length ? chk.map(k => <div key={k} className="mini-prog"><span>{CHECK_LABEL[k]}</span><Progress done={c[k]} total={c.active} /><b>{c[k]}/{c.active}</b></div>) : <div className="small">{c.total} items{c.missing > 0 && <b className="red-t"> · {c.missing} missing</b>}</div>}</div>
      <div><span className="lbl">Next step</span>{g.next ? (g.ok ? <button className="btn sm primary" onClick={() => open(<AdvanceConfirm j={j} />)}>Mark “{g.next}”</button> : <><div className="small muted">Before “{g.next}”:</div><ul className="reasons">{g.reasons.map(r => <li key={r}>{r}</li>)}</ul></>) : <span className="muted small">—</span>}</div>
    </div>
    <span className="lbl">Crew</span>
    <div className="crew-chips">{j.crewIds.map(u => { const ci = L.checkedIn(u); const pend = L.d.pings.find(p => p.toId === u && !p.ackAt && p.createdAt > L.now() - DAY); return <span key={u} className={`cchip ${ci ? 'in' : 'out'}`}><Avatar id={u} size="xs" /> {L.name(u)} <small>{ci ? 'in ' + F.time(ci.at) : 'not checked in'}{pend ? ' · ping ' + (pend.status === 'Missed' ? 'missed' : 'pending') : ''}</small><button className="lnk" onClick={() => open(<D.CallDialog toId={u} jobId={j.id} />)} data-tip="Call">📞</button><button className="lnk" onClick={() => open(<D.PingDialog toId={u} jobId={j.id} />)} data-tip="Ping">📣</button></span>; })}{!j.crewIds.length && <span className="muted small">No crew assigned</span>}</div>
  </div>;
}
export function AdvanceConfirm({ j }) {
  const { L, act } = useStore();
  const g = L.stageGate(j);
  if (g.next === 'Delivered') return <D.OtpDialog jobId={j.id} />;
  return <D.ConfirmDialog title={`Mark ${j.id} as “${g.next}”?`} msg={{ Packing: 'Crew has started packing. The customer will be notified.', Loaded: 'Every item has been scanned onto the vehicle.', 'In Transit': 'The vehicle is leaving now. The customer will be notified.', Unloaded: 'Every item has been scanned off the vehicle. The customer will be asked to verify delivery.', Closed: 'Payment is complete and nothing is pending. Close the job?' }[g.next]} yes={`Mark ${g.next}`} onYes={() => act('advanceStage', { jobId: j.id }, `${j.id} → ${g.next}`)} />;
}
export function SupDash() {
  useTitle('My Day');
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
    <div className="hello"><div><h2>Hello {me.name.split(' ')[0]} 👋</h2><p className="muted">You are Move Captain for {live.length} job{live.length !== 1 ? 's' : ''} today. Each one is yours from packing to delivery.</p></div>
      <div className="row gap">{ci ? <Pill tone="green">Checked in {F.time(ci.at)}</Pill> : <button className="btn primary" onClick={() => act('checkIn', {}, r => r.late ? 'Checked in (late)' : 'Checked in ✓')}>🕘 Check in</button>}<span className="score-big"><Score s={s.score} /><small>My score</small></span></div></div>
    {myPings.map(p => <div key={p.id} className={`ping-card ${p.status === 'Missed' ? 'missed' : ''}`}><div><b>📣 {L.name(p.fromId)}:</b> {p.message}<small className="block">{p.status === 'Missed' ? 'Missed. Reply now.' : 'Acknowledge ' + F.rel(p.dueAt)}</small></div><button className="btn primary" onClick={() => open(<D.AckPingDialog id={p.id} />)}>Acknowledge</button></div>)}
    {hand.map(j => <div key={j.id} className="handover-card"><div><b>🤝 Handover request for <Link to={'/job/' + j.id}>{j.id}</Link></b> from {L.name(j.handover.fromId)}<p>“{j.handover.note}”</p><small className="muted">Requested {F.rel(j.handover.at)} by {L.name(j.handover.by)}. {L.name(j.handover.fromId)} stays accountable until you accept.</small></div><button className="btn primary" onClick={() => act('acceptHandover', { jobId: j.id }, `You are now Move Captain of ${j.id}`)}>Accept & become captain</button></div>)}
    {tickets.length > 0 && <Section title="My open requests" count={tickets.length}><TicketList list={tickets} /></Section>}
    {live.length ? live.map(j => <SupJobCard key={j.id} j={j} />) : <div className="card pad"><Empty icon="🚚">No live job for you today.</Empty></div>}
    <div className="grid2">
      <Section title="My promises to customers" count={promises.length} actions={<button className="btn sm" onClick={() => open(<D.CommitDialog />)}>+ Log promise</button>}><CommitTable list={promises} empty="No open promises." /></Section>
      <Section title="Upcoming">{upcoming.length || surveys.length ? <div className="plist">
        {surveys.map(l => <div key={l.id} className="prow"><span>📋 <b>Site survey</b> · {l.name} · {l.fromArea}<small className="block muted">{F.smart(l.surveyAt)} · {l.phone}</small></span></div>)}
        {upcoming.map(j => <div key={j.id} className="prow"><span><Link to={'/job/' + j.id}><b>{j.id}</b></Link> · {j.type} · {j.captainId === me.id ? 'Captain' : 'Crew'}<small className="block muted">{F.smart(j.moveAt)} · {j.from.area} → {j.to.area}</small></span><StagePill s={j.status} /></div>)}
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
    <div className="crew-top">{ci ? <div className="big-ok">✅ Checked in at {F.time(ci.at)}</div> : <button className="big-btn" onClick={() => act('checkIn', {}, r => r.late ? 'Checked in (late — office notified)' : 'Checked in ✓')}>🕘 CHECK IN NOW<small>Tap when you reach the site or start duty</small></button>}</div>
    {pend.length > 0 && <h3 className="sec-title">📣 Messages waiting for you</h3>}
    {pend.map(p => <div key={p.id} className={`ping-card big ${p.status === 'Missed' ? 'missed' : ''}`}><div><small>{L.name(p.fromId)} · {F.rel(p.createdAt)}{p.jobId ? ' · ' + p.jobId : ''}</small><p>{p.message}</p><small className={p.status === 'Missed' ? 'red-t' : ''}>{p.status === 'Missed' ? `⚠ You missed the ${d.settings.pingSlaMin}-minute window. Reply now.` : '⏱ Reply ' + F.rel(p.dueAt)}</small></div>
      <div className="quick">{['On my way', 'Reached', 'Done', '15 min late'].map(r => <button key={r} className={`btn ${r === 'On my way' ? 'primary' : ''}`} onClick={() => act('ackPing', { id: p.id, reply: r }, x => x.late ? 'Sent (late reply)' : 'Acknowledged ✓')}>{r}</button>)}</div></div>)}
    <h3 className="sec-title">Today's work</h3>
    {todayJ.length ? todayJ.map(j => { const c = L.items(j); const chk = L.activeCheck(j); const k = chk[chk.length - 1]; return <div key={j.id} className="card jobcard">
      <div className="jc-head"><div><b>{j.id}</b> · {j.type} <StagePill s={j.status} /><div className="muted small">{F.smart(j.moveAt)}</div></div></div>
      <div className="addr"><div><span className="lbl">Pickup</span>{j.from.addr}<small className="block muted">Floor {j.from.floor} · {j.from.lift ? 'Lift available' : 'No lift'}</small></div><div><span className="lbl">Drop</span>{j.to.addr}<small className="block muted">Floor {j.to.floor} · {j.to.lift ? 'Lift available' : 'No lift'}</small></div></div>
      {j.brief && <div className="brief">📝 {j.brief}</div>}
      <div className="row gap wrap">{j.captainId && <button className="btn" onClick={() => open(<D.CallDialog toId={j.captainId} jobId={j.id} />)}>📞 Captain: {L.name(j.captainId)}</button>}{k && k !== 'delivered' && <Link className="btn primary" to={`/job/${j.id}?tab=inv`}>📦 Scan items ({c[k]}/{c.active} {CHECK_LABEL[k].toLowerCase()})</Link>}<Link className="btn ghost" to={'/job/' + j.id}>Open job</Link></div>
    </div>; }) : <div className="card pad"><Empty icon="🌤">No job assigned for today.</Empty></div>}
    <div className="grid2">
      <Section title="Coming up">{next.length ? <div className="plist">{next.map(j => <div key={j.id} className="prow"><span><b>{F.day(j.moveAt)}</b> {F.time(j.moveAt)}<small className="block muted">{j.id} · {j.from.area} → {j.to.area} · Captain {L.name(j.captainId)}</small></span></div>)}</div> : <Empty>Nothing scheduled.</Empty>}</Section>
      <Section title="My performance" actions={<Link className="btn sm ghost" to="/me">Details →</Link>}>
        <div className="mini-stats"><div><b>{F.pct(s.pings.rate)}</b><small>Pings answered on time</small></div><div><b>{F.mins(s.pings.avgMin)}</b><small>Avg response</small></div><div><b>{s.pings.missed}</b><small>Missed</small></div><div><Score s={s.score} /><small className="block">Score</small></div></div>
        <p className="small muted pad-x">Answering quickly raises your score. Your supervisors and the owner can see it.</p>
      </Section>
    </div>
  </>;
}

export function MyPerformance() { useTitle('My Performance'); const { me } = useStore(); return <PerfBody uid={me.id} />; }
