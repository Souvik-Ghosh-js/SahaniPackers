'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { useQuery } from '../lib/nav.js';
import {
  Download, Plus, Phone, Megaphone, Handshake, BellRing, Users, KeyRound, Receipt, Lock, Package, MessageSquare, StickyNote, Pencil, Check,
  Star, Truck, AlertTriangle, ChevronLeft, ChevronRight, MapPin, CalendarDays, User, CheckCircle2, ArrowRightLeft, Search, ScanLine,
} from 'lucide-react';
import { CHECKS, CHECK_LABEL, DAY } from '../lib/logic.js';
import { useStore, useTitle } from '../lib/store.jsx';
import { F, downloadCsv } from '../lib/format.js';
import { Section, Seg, Pill, StagePill, Stepper, Person, Empty, Avatar, Progress, Kpi } from '../components/ui.jsx';
import { JobsTable, TicketList, CommitTable } from '../components/tables.jsx';
import * as D from '../components/dialogs.jsx';
import { AdvanceConfirm } from './Dashboards.jsx';

const isMgmt = me => ['owner', 'ops'].includes(me.role);
const Count = ({ n }) => <span className="n">{n}</span>;

/* ================= JOBS LIST ================= */
export function Jobs() {
  const { L, me, open } = useStore();
  useTitle(isMgmt(me) ? 'Jobs' : me.role === 'sup' ? 'My jobs' : 'My schedule');
  const [sp, setSp] = useQuery();
  const f = sp.get('f') || 'active';
  const [q, setQ] = useState('');
  const now = L.now();
  let all = isMgmt(me) ? L.d.jobs : L.jobsOf(me.id);
  const filters = {
    active: j => L.isActive(j) || (j.status === 'Confirmed' && L.isToday(j.moveAt)),
    upcoming: j => j.status === 'Confirmed' && j.moveAt > now && !L.isToday(j.moveAt),
    delivered: j => j.status === 'Delivered',
    issues: j => L.jobTickets(j, true).length > 0 || j.items.some(i => i.status === 'missing'),
    closed: j => j.status === 'Closed',
    cancelled: j => j.status === 'Cancelled',
    all: () => true,
  };
  const counts = Object.fromEntries(Object.entries(filters).map(([k, fn]) => [k, all.filter(fn).length]));
  const list = all.filter(filters[f]).sort((a, b) => f === 'closed' || f === 'all' ? b.moveAt - a.moveAt : a.moveAt - b.moveAt);
  const exportCsv = () => downloadCsv('jobs.csv', [['Job', 'Customer', 'Phone', 'Type', 'From', 'To', 'Km', 'Move date', 'Status', 'Captain', 'Amount', 'Paid', 'Balance', 'Items', 'Missing', 'Rating'],
    ...list.map(j => { const c = L.cust(j.customerId) || {}; const ic = L.items(j); return [j.id, c.name, c.phone, j.type, j.from.area, j.to.area, j.distanceKm, F.dt(j.moveAt), j.status, L.name(j.captainId), j.amount, L.paid(j), L.balance(j), ic.total, ic.missing, j.rating || '']; })]);
  const label = { active: 'Today & live', upcoming: 'Upcoming', delivered: 'Delivered', issues: 'With issues', closed: 'Closed', cancelled: 'Cancelled', all: 'All' };
  return <>
    {isMgmt(me) && <div className="page-head"><div><h2>Jobs</h2><p>Every move, from booking to closure.</p></div><div className="row gap"><button className="btn" onClick={exportCsv}><Download size={15} />Export CSV</button><button className="btn primary" onClick={() => open(<D.NewJobDialog />)}><Plus size={15} />New booking</button></div></div>}
    <div className="card">
      <div className="toolbar">
        <Seg value={f} onChange={v => setSp({ f: v })} options={Object.keys(filters).map(k => [k, <>{label[k]} {k !== 'all' && <Count n={counts[k]} />}</>])} />
        <span className="spacer" />
        <div className="search-box"><Search size={14} /><input type="search" placeholder="Name, phone, area, ID" value={q} onChange={e => setQ(e.target.value)} /></div>
      </div>
      <JobsTable list={list} q={q} noMoney={!isMgmt(me)} empty={q ? 'No match.' : 'No jobs in this view.'} />
    </div>
  </>;
}

/* ================= JOB DETAIL ================= */
export function JobDetail() {
  const { id } = useParams();
  const { L, me, open, act } = useStore();
  const [sp, setSp] = useQuery();
  const j = L.job(id);
  useTitle(j ? `${j.id} · ${L.name(j.customerId)}` : 'Job');
  if (!j) return <div className="card"><Empty icon={Lock}>Job not found, or not assigned to you.</Empty></div>;
  const tab = sp.get('tab') || 'overview';
  const mgmt = isMgmt(me), captain = j.captainId === me.id, crew = me.role === 'crew';
  const cust = L.cust(j.customerId) || {};
  const g = L.stageGate(j), c = L.items(j);
  const tickets = L.jobTickets(j), openT = tickets.filter(t => t.status !== 'Resolved');
  const commits = L.d.commitments.filter(x => x.jobId === j.id);
  const canAdvance = (mgmt || captain) && g.next && !(g.next === 'Closed' && !mgmt);
  const tabs = [['overview', 'Overview'], ['inv', <>Inventory <span className="count">{c.total}</span></>], ['coord', <>Coordination <span className="count">{j.notes.length}</span></>], !crew && ['issues', <>Tickets & promises {openT.length > 0 && <span className="count red">{openT.length}</span>}</>], mgmt && ['pay', 'Payments'], ['timeline', 'Timeline']].filter(Boolean);
  return <>
    <div className="card">
      <div className="job-head">
        <div><h2>{j.id} <StagePill s={j.status} />{j.intercity && <Pill tone="violet">Intercity</Pill>}</h2>
          <div className="meta"><span><User size={13} />{cust.name} · <span className="num">{cust.phone}</span></span><span><MapPin size={13} />{j.from.area} → {j.to.area}</span><span><CalendarDays size={13} />{F.smart(j.moveAt)}</span><span className="faint">{j.type}</span></div></div>
        <div className="actions jd-actions">
          {mgmt && j.status === 'Confirmed' && <button className="btn" onClick={() => open(<D.AssignDialog jobId={j.id} />)}><Users size={14} />Assign team</button>}
          {!crew && <button className="btn" onClick={() => open(<D.CallDialog toId={j.customerId} jobId={j.id} />)}><Phone size={14} />Customer</button>}
          {canAdvance && <button className="btn primary" disabled={!g.ok} onClick={() => open(<AdvanceConfirm j={j} />)} data-tip={g.ok ? '' : g.reasons.join(' • ')}>{g.next === 'Delivered' ? <><KeyRound size={14} />Verify delivery (OTP)</> : `Mark “${g.next}”`}</button>}
        </div>
      </div>
      <div className="actions px" style={{ paddingTop: 8 }}>
        {!crew && <button className="btn sm ghost" onClick={() => open(<D.CommitDialog jobId={j.id} />)}><Handshake size={14} />Log promise</button>}
        <button className="btn sm ghost" onClick={() => open(<D.RaiseTicketDialog jobId={j.id} />)}><BellRing size={14} />Raise ticket</button>
        {(mgmt || captain) && j.captainId && !['Closed', 'Cancelled'].includes(j.status) && !j.handover && <button className="btn sm ghost" onClick={() => open(<D.HandoverDialog jobId={j.id} />)}><ArrowRightLeft size={14} />Transfer captaincy</button>}
        {mgmt && <button className="btn sm ghost" onClick={() => open(<D.InvoiceDialog jobId={j.id} />)}><Receipt size={14} />Invoice</button>}
        {mgmt && j.status === 'Confirmed' && <button className="btn sm ghost" onClick={() => open(<D.RescheduleDialog jobId={j.id} />)}><CalendarDays size={14} />Reschedule</button>}
        {mgmt && j.status === 'Confirmed' && <button className="btn sm ghost" onClick={() => open(<D.CancelJobDialog jobId={j.id} />)}>Cancel job</button>}
      </div>
      <Stepper job={j} />
      {g.next && (mgmt || captain) && !g.ok && <div className="callout amber in-card"><AlertTriangle size={15} /><div>Before <b>“{g.next}”</b>: {g.reasons.join(' · ')}</div></div>}
      {j.handover && !j.handover.acceptedAt && <div className="banner blue handover-card in-card"><div className="b-main"><span className="b-ic"><Handshake size={17} /></span><div><b>Handover pending:</b> {L.name(j.handover.fromId)} → {L.name(j.handover.toId)}<p className="quote">“{j.handover.note}”</p><small className="faint">{L.name(j.handover.fromId)} stays accountable until {L.name(j.handover.toId)} accepts.</small></div></div>
        <div className="row gap">{j.handover.toId === me.id && <button className="btn primary" onClick={() => act('acceptHandover', { jobId: j.id }, `You are now captain of ${j.id}`)}>Accept handover</button>}{(mgmt || captain) && <button className="btn ghost" onClick={() => act('cancelHandover', { jobId: j.id }, 'Handover cancelled')}>Cancel</button>}</div></div>}
      <div className="tabs">{tabs.map(([k, l]) => <button key={k} className={tab === k ? 'cur' : ''} onClick={() => setSp({ tab: k })}>{l}</button>)}</div>
    </div>
    {tab === 'overview' && <Overview j={j} />}
    {tab === 'inv' && <Inventory j={j} />}
    {tab === 'coord' && <Coordination j={j} />}
    {tab === 'issues' && <>
      <Section title="Tickets" count={tickets.length} actions={<button className="btn sm" onClick={() => open(<D.RaiseTicketDialog jobId={j.id} />)}><Plus size={14} />Raise ticket</button>}><TicketList list={tickets.sort((a, b) => b.createdAt - a.createdAt)} empty="No tickets for this job." /></Section>
      <Section title="Promises to this customer" count={commits.length} actions={<button className="btn sm" onClick={() => open(<D.CommitDialog jobId={j.id} />)}><Plus size={14} />Log promise</button>}><CommitTable list={commits.sort((a, b) => b.dueAt - a.dueAt)} empty="No promises logged." /></Section>
    </>}
    {tab === 'pay' && mgmt && <PaymentsTab j={j} />}
    {tab === 'timeline' && <Section title="Timeline"><div className="timeline">{[...j.timeline].sort((a, b) => b.at - a.at).map((e, i) => <div key={i} className="tl"><span className={`tdot ${e.by === 'system' ? 'sys' : e.by?.startsWith('CU-') ? 'cus' : ''}`} /><div>{e.text}<small>{F.smart(e.at)} · {L.name(e.by)}{e.by && e.by !== 'system' ? ` (${L.roleOf(e.by)})` : ''}</small></div></div>)}</div></Section>}
  </>;
}

function ItemCounts({ j }) {
  const { L } = useStore();
  const c = L.items(j), active = L.activeCheck(j);
  return <div className="counts inv-sum">{CHECKS.map(k => <div key={k} className={active.includes(k) ? 'cur' : ''}><div className="lbl">{CHECK_LABEL[k]}</div><b>{c[k]}</b><span className="of">/{c.active}</span><Progress done={c[k]} total={c.active} /></div>)}</div>;
}

function Overview({ j }) {
  const { L, me, open } = useStore();
  const mgmt = isMgmt(me), cust = L.cust(j.customerId) || {}, v = L.vehicle(j.vehicleId), c = L.items(j);
  const team = [j.captainId, ...j.crewIds].filter(Boolean);
  const live = L.isToday(j.moveAt) || L.isActive(j);
  return <div className="grid2">
    <div className="stack">
      <Section title="Move details" actions={mgmt || j.captainId === me.id ? <button className="btn sm ghost" onClick={() => open(<D.BriefDialog jobId={j.id} />)}><Pencil size={13} />Brief</button> : null}>
        {j.brief && <div className="brief" style={{ marginTop: 16 }}><StickyNote size={14} />{j.brief}</div>}
        <dl className="kv">
          <dt>Customer</dt><dd>{cust.name} · <span className="num">{cust.phone}</span></dd>
          <dt>Pickup</dt><dd>{j.from.addr}<span className="faint small block">Floor {j.from.floor} · {j.from.lift ? 'lift' : 'no lift'}</span></dd>
          <dt>Drop</dt><dd>{j.to.addr}<span className="faint small block">Floor {j.to.floor} · {j.to.lift ? 'lift' : 'no lift'}</span></dd>
          <dt>Move date</dt><dd>{F.day(j.moveAt)}, {F.time(j.moveAt)}</dd>
          <dt>Delivery by</dt><dd>{F.day(j.deliveryAt)}, {F.time(j.deliveryAt)}</dd>
          <dt>Distance</dt><dd>{j.distanceKm} km {j.intercity && '(intercity)'}</dd>
          <dt>Insurance</dt><dd>{j.insurance ? `Declared ${F.money(j.declaredValue)}` : 'No'}</dd>
          {mgmt && <><dt>Amount</dt><dd className="num">{F.money(j.amount)} · paid {F.money(L.paid(j))} · balance <span className={L.balance(j) ? 'amber-t strong' : 'green-t strong'}>{F.money(L.balance(j))}</span></dd></>}
          {j.leadId && mgmt && <><dt>Lead</dt><dd><Link className="link" href={'/lead/' + j.leadId}>{j.leadId}</Link></dd></>}
        </dl>
      </Section>
      <Section title="Items" actions={<Link className="btn sm ghost" href={`/job/${j.id}?tab=inv`}>Open inventory</Link>}>
        <ItemCounts j={j} />
        {c.missing > 0 && <div className="callout red in-card"><AlertTriangle size={15} /><div>{c.missing} missing: {j.items.filter(i => i.status === 'missing').map(i => `${i.tag} ${i.name}`).join(', ')}</div></div>}
      </Section>
    </div>
    <Section title="Team" sub="one captain, accountable end to end" actions={mgmt && j.status === 'Confirmed' ? <button className="btn sm" onClick={() => open(<D.AssignDialog jobId={j.id} />)}>Edit team</button> : null}>
      <div className="list team">
        {team.length ? team.map(u => { const ci = L.checkedIn(u); const usr = L.user(u) || {}; return <div key={u} className="li"><div className="li-main"><Person id={u} sub={<>{u === j.captainId ? 'Move captain' : usr.skill || 'Crew'} · <span className="num">{usr.phone}</span>{live ? (ci ? ` · in ${F.time(ci.at)}` : ' · not checked in') : ''}</>} /></div>
          {u === j.captainId && <Pill tone="amber" icon={<Star size={11} />}>Captain</Pill>}
          {u !== me.id && <div className="li-act"><button className="btn sm icon ghost" onClick={() => open(<D.CallDialog toId={u} jobId={j.id} />)} data-tip="Call" aria-label="Call"><Phone size={14} /></button>{me.role !== 'crew' && <button className="btn sm icon ghost" onClick={() => open(<D.PingDialog toId={u} jobId={j.id} />)} data-tip="Ping" aria-label="Ping"><Megaphone size={14} /></button>}</div>}</div>; }) : <Empty icon={Users}>No team assigned yet.</Empty>}
        <div className="li"><span className="li-ic"><Truck size={15} /></span><div className="li-main"><div className="li-title">{v ? v.number : 'No vehicle'}</div><div className="li-sub">{v ? `${v.type} · driver ${L.name(v.driverId)}` : `Needs: ${j.vehicleType}`}</div></div></div>
      </div>
      {(j.handovers || []).length > 0 && <div className="px pb"><span className="lbl-s">Captaincy history</span>{j.handovers.map((h, i) => <div key={i} className="small muted">{F.dt(h.acceptedAt)}: {L.name(h.fromId)} → {L.name(h.toId)} · “{h.note}”</div>)}</div>}
    </Section>
  </div>;
}

function Inventory({ j }) {
  const { L, me, act, open, toast } = useStore();
  const mgmt = isMgmt(me), isStaff = me.kind === 'staff';
  const active = L.activeCheck(j);
  const [check, setCheck] = useState(active[active.length - 1] || 'packed');
  const [tag, setTag] = useState('');
  const [flt, setFlt] = useState('all');
  const [q, setQ] = useState('');
  const c = L.items(j);
  const canTick = k => isStaff && (k !== 'delivered' ? active.includes(k) : mgmt && active.includes(k));
  const rows = j.items.filter(i => flt === 'all' || (flt === 'pending' ? i.status !== 'missing' && !i.chk[check + 'At'] : flt === 'missing' ? i.status === 'missing' : flt === 'fragile' ? i.fragile : i.status === 'damaged'))
    .filter(i => !q || (i.tag + ' ' + i.name + ' ' + i.room).toLowerCase().includes(q.toLowerCase()));
  const scan = async e => { e.preventDefault(); if (!tag.trim()) return; const r = await act('scanTag', { jobId: j.id, tag, check }); if (!r.error) { toast(`${r.item.tag} ${r.item.name} marked ${CHECK_LABEL[check].toLowerCase()}`); setTag(''); } };
  const pendingN = c.active - c[check];
  return <Section title="Inventory" sub="every item tagged and scanned at each step" actions={isStaff && me.role !== 'crew' ? <button className="btn sm" onClick={() => open(<D.AddItemDialog jobId={j.id} />)}><Plus size={14} />Add item</button> : null}>
    <ItemCounts j={j} />
    {isStaff && active.length > 0 && (check !== 'delivered' || mgmt) && <div className="scanbar inv-bar">
      <Seg value={check} onChange={setCheck} options={active.filter(k => k !== 'delivered' || mgmt).map(k => [k, CHECK_LABEL[k]])} />
      <form onSubmit={scan}><div className="search-box"><ScanLine size={14} /><input value={tag} onChange={e => setTag(e.target.value)} placeholder="Scan or type tag, e.g. 12" autoFocus /></div><button className="btn primary">Scan</button></form>
      <span className="spacer" />
      {pendingN > 0 && <button className="btn sm ghost" onClick={() => open(<D.ConfirmDialog title={`Mark all ${pendingN} remaining items as ${CHECK_LABEL[check].toLowerCase()}?`} msg="Demo shortcut. In real use each tag is scanned with the phone camera." yes="Scan all" onYes={() => act('scanAll', { jobId: j.id, check }, r => `${r.n} items marked ${CHECK_LABEL[check].toLowerCase()}`)} />)}>Scan all remaining ({pendingN})</button>}
    </div>}
    {active.includes('delivered') && !mgmt && isStaff && <div className="callout blue in-card" style={{ marginTop: 16 }}><KeyRound size={15} /><div>The customer verifies delivery by ticking items in their app, or by sharing their OTP with you. Use <b>Verify delivery (OTP)</b> above.</div></div>}
    <div className="toolbar"><Seg value={flt} onChange={setFlt} options={[['all', <>All <Count n={c.total} /></>], ['pending', <>Not {CHECK_LABEL[check].toLowerCase()} <Count n={pendingN} /></>], ['missing', <>Missing <Count n={c.missing} /></>], ['damaged', <>Damaged <Count n={c.damaged} /></>], ['fragile', 'Fragile']]} /><span className="spacer" /><div className="search-box"><Search size={14} /><input type="search" placeholder="Search items" value={q} onChange={e => setQ(e.target.value)} /></div></div>
    {rows.length ? <div className="table-wrap"><table className="tbl"><thead><tr><th>Tag</th><th>Item</th><th>Room</th>{CHECKS.map(k => <th key={k} className="c">{CHECK_LABEL[k]}</th>)}<th>Status</th><th /></tr></thead><tbody>
      {rows.map(it => <tr key={it.id} className={it.status === 'missing' ? 'alert' : ''}>
        <td><span className="tag">{it.tag}</span></td>
        <td><span className="row gap-sm"><b>{it.name}</b>{it.fragile && <Pill tone="amber">Fragile</Pill>}</span><span className="sub">{it.cat}{it.value ? ' · ' + F.money(it.value) : ''}</span></td>
        <td className="small muted">{it.room}</td>
        {CHECKS.map(k => { const on = !!it.chk[k + 'At']; const can = canTick(k) && it.status !== 'missing'; return <td key={k} className="c"><button className={`ck ${on ? 'on' : ''} ${can ? 'active' : 'dis'}`} disabled={!can} aria-label={`${CHECK_LABEL[k]} ${it.tag}`} data-tip={on ? `${CHECK_LABEL[k]} ${F.smart(it.chk[k + 'At'])}${it.chk[k + 'By'] ? ' by ' + L.name(it.chk[k + 'By']) : ''}` : can ? `Mark ${CHECK_LABEL[k].toLowerCase()}` : ''} onClick={() => act('scanItem', { jobId: j.id, itemId: it.id, check: k, on: !on })}><Check size={13} strokeWidth={3} /></button></td>; })}
        <td>{it.status === 'missing' ? <Pill dot tone="red">Missing</Pill> : it.status === 'damaged' ? <Pill dot tone="amber">Damaged</Pill> : <Pill dot tone="green">OK</Pill>}</td>
        <td className="r">{isStaff && <button className="btn sm ghost" onClick={() => open(<D.MarkItemDialog jobId={j.id} itemId={it.id} />)}>{it.status === 'missing' ? 'Found?' : 'Report'}</button>}</td>
      </tr>)}
    </tbody></table></div> : <Empty icon={Package}>No items in this view.</Empty>}
  </Section>;
}

function Coordination({ j }) {
  const { L, me, act } = useStore();
  const [text, setText] = useState('');
  const [vis, setVis] = useState(false);
  const notes = [...j.notes].sort((a, b) => b.at - a.at);
  const send = async e => { e.preventDefault(); const r = await act('addNote', { jobId: j.id, text, customerVisible: vis }, vis ? 'Posted. The customer was notified too.' : 'Posted to the team'); if (!r.error) { setText(''); setVis(false); } };
  return <Section title="Coordination" sub="one shared record for office, captain, crew and customer">
    <form className="composer note-form" onSubmit={send}>
      <Avatar id={me.id} size="sm" />
      <textarea value={text} onChange={e => setText(e.target.value)} placeholder="Post an update. Everyone on this job is notified." />
      <div className="stack" style={{ gap: 8, alignItems: 'flex-end' }}><button className="btn primary">Post</button>{me.kind === 'staff' && <label className="check" style={{ margin: 0, fontSize: 12.5 }}><input type="checkbox" checked={vis} onChange={e => setVis(e.target.checked)} />Visible to customer</label>}</div>
    </form>
    <div className="feed">{notes.length ? notes.map(n => <div key={n.id} className="fitem"><Avatar id={n.by} size="sm" /><div className="fb"><div className="fh"><b>{L.name(n.by)}</b><span className="faint">{L.roleOf(n.by)}</span>{n.customerVisible && <Pill tone="violet">Customer can see</Pill>}</div><div>{n.text}</div><div className="fm">{F.smart(n.at)} · {F.rel(n.at)}</div></div></div>) : <Empty icon={MessageSquare}>No updates yet.</Empty>}</div>
  </Section>;
}

function PaymentsTab({ j }) {
  const { L, open } = useStore();
  const bal = L.balance(j);
  return <div className="grid2">
    <Section title="Quote"><div className="p"><D.QuoteTable q={j.quote} /></div></Section>
    <Section title="Payments" actions={<>{bal > 0 && <button className="btn sm primary" onClick={() => open(<D.PaymentDialog jobId={j.id} />)}><Plus size={14} />Record payment</button>}<button className="btn sm" onClick={() => open(<D.InvoiceDialog jobId={j.id} />)}><Receipt size={14} />Invoice</button></>}>
      <div className="kpis k3 flat" style={{ border: 0, borderRadius: 0, borderBottom: '1px solid var(--line-2)', margin: 0 }}><Kpi label="Total" value={F.money(j.amount)} /><Kpi label="Paid" value={F.money(L.paid(j))} /><Kpi label="Balance" value={F.money(bal)} tone={bal ? 'amber' : ''} /></div>
      {j.payments.length ? <div className="table-wrap"><table className="tbl"><thead><tr><th>Date</th><th>Mode</th><th>Ref</th><th>By</th><th className="r">Amount</th></tr></thead><tbody>{j.payments.map(p => <tr key={p.id}><td className="nowrap">{F.dt(p.at)}</td><td>{p.mode}</td><td className="small faint">{p.ref}</td><td>{L.name(p.by)}</td><td className="r num strong">{F.money(p.amount)}</td></tr>)}</tbody></table></div> : <Empty>No payments yet.</Empty>}
      {j.status === 'Delivered' && bal === 0 && <div className="p"><button className="btn primary" onClick={() => open(<AdvanceConfirm j={j} />)}>Close job</button></div>}
    </Section>
  </div>;
}

/* ================= DISPATCH ================= */
export function Dispatch() {
  useTitle('Dispatch');
  const { L, open } = useStore();
  const router = useRouter(); const nav = h => router.push(h);
  const [off, setOff] = useState(0);
  const t0 = L.dayStart(L.now()) + off * DAY;
  const days = Array.from({ length: 7 }, (_, i) => t0 + i * DAY);
  const [sel, setSel] = useState(L.dayStart(L.now()));
  const jobsOn = d => L.d.jobs.filter(j => L.dayStart(j.moveAt) === d && j.status !== 'Cancelled').sort((a, b) => a.moveAt - b.moveAt);
  const transitOn = d => L.d.jobs.filter(j => j.status === 'In Transit' && L.dayStart(j.moveAt) < d && j.deliveryAt >= d);
  const people = L.staff(['sup', 'crew']).filter(u => u.active);
  return <>
    <div className="page-head"><div><h2>Dispatch</h2><p>Plan crews and vehicles for the week. Click a day to see who's free.</p></div>
      <div className="row gap"><div className="row gap-sm"><button className="btn icon" onClick={() => setOff(o => o - 7)} aria-label="Previous week"><ChevronLeft size={16} /></button><button className="btn" onClick={() => setOff(0)}>Today</button><button className="btn icon" onClick={() => setOff(o => o + 7)} aria-label="Next week"><ChevronRight size={16} /></button></div><button className="btn primary" onClick={() => open(<D.NewJobDialog />)}><Plus size={15} />New booking</button></div></div>
    <div className="card">
      <div className="days">{days.map(d => { const js = jobsOn(d), tr = transitOn(d); return <div key={d} className={`day ${L.isToday(d) ? 'today' : ''} ${sel === d ? 'sel' : ''}`} onClick={() => setSel(d)}>
        <div className="day-h"><span>{F.day(d)}</span><span className="count">{js.length}</span></div>
        {js.map(j => { const warn = !j.captainId || !j.vehicleId || !j.crewIds.length; return <div key={j.id} className={`dcard ${warn ? 'warn' : ''}`} onClick={e => { e.stopPropagation(); nav('/job/' + j.id); }}>
          <div className="row between"><b>{j.id}</b><span className="faint num">{F.time(j.moveAt)}</span></div>
          <span className="dl">{j.from.area} → {j.to.area}</span>
          <span className="dl"><Star size={11} />{j.captainId ? L.name(j.captainId) : <span className="amber-t">No captain</span>}</span>
          <span className="dl"><Users size={11} />{j.crewIds.length} crew<span style={{ marginLeft: 8 }} /><Truck size={11} />{j.vehicleId ? <span data-tip={L.vehicle(j.vehicleId)?.number}>{L.vehicle(j.vehicleId)?.number.split('-').pop()}</span> : <span className="amber-t">none</span>}</span>
          <div className="row between wrap gap-sm" style={{ marginTop: 6 }}><StagePill s={j.status} />{j.status === 'Confirmed' && <button className="btn sm" onClick={e => { e.stopPropagation(); open(<D.AssignDialog jobId={j.id} />); }}>{warn ? 'Assign' : 'Edit'}</button>}</div>
        </div>; })}
        {tr.map(j => <div key={'t' + j.id} className="dcard transit" onClick={e => { e.stopPropagation(); nav('/job/' + j.id); }}><b>{j.id}</b> <span className="faint">in transit</span><span className="dl">→ {j.to.area} · ETA {F.day(j.deliveryAt)}</span></div>)}
        {!js.length && !tr.length && <div className="faint small" style={{ padding: 4 }}>No moves</div>}
      </div>; })}</div>
    </div>
    <div className="grid2">
      <Section title={`People · ${F.day(sel)}`}>
        <div className="avail">{people.map(u => { const b = L.busy(u.id, sel); const ci = L.isToday(sel) ? L.checkedIn(u.id) : null; return <div key={u.id} className={`av ${b ? 'busy' : ''}`}><span className="person"><Avatar id={u.id} size="xs" /><span><b>{u.name}</b><small>{u.role === 'sup' ? 'Captain' : u.skill}{L.isToday(sel) ? (ci ? ' · in' : ' · not in') : ''}</small></span></span>{b ? <Link href={'/job/' + b.id}><Pill tone="blue">{b.id}</Pill></Link> : <Pill dot tone="green">Free</Pill>}</div>; })}</div>
      </Section>
      <Section title={`Vehicles · ${F.day(sel)}`}>
        <div className="avail">{L.d.vehicles.map(v => { const b = L.vehicleBusy(v.id, sel); return <div key={v.id} className={`av ${b || v.maintenance ? 'busy' : ''}`}><span><b className="strong">{v.number}</b><small className="block faint">{v.type}</small></span>{v.maintenance ? <Pill>Maintenance</Pill> : b ? <Link href={'/job/' + b.id}><Pill tone="blue">{b.id}</Pill></Link> : <Pill dot tone="green">Free</Pill>}</div>; })}</div>
      </Section>
    </div>
  </>;
}
