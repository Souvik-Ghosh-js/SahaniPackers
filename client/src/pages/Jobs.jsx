import { useState } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { CHECKS, CHECK_LABEL, STAGES, DAY } from '@shared/logic.js';
import { useStore, useTitle } from '../lib/store.jsx';
import { F, downloadCsv } from '../lib/format.js';
import { Section, Seg, Pill, StagePill, Stepper, Person, Empty, Avatar, Progress, Kpi } from '../components/ui.jsx';
import { JobsTable, TicketList, CommitTable, jobSearch } from '../components/tables.jsx';
import * as D from '../components/dialogs.jsx';
import { AdvanceConfirm } from './Dashboards.jsx';

const isMgmt = me => ['owner', 'ops'].includes(me.role);

/* ================= JOBS LIST ================= */
export function Jobs() {
  const { L, me, open } = useStore();
  useTitle(isMgmt(me) ? 'Jobs / Moves' : me.role === 'sup' ? 'My Jobs' : 'My Schedule');
  const [sp, setSp] = useSearchParams();
  const f = sp.get('f') || 'active';
  const [q, setQ] = useState('');
  const now = L.now();
  let all = isMgmt(me) ? L.d.jobs : L.jobsOf(me.id);
  const filters = {
    active: j => L.isActive(j) || (j.status === 'Confirmed' && L.isToday(j.moveAt)),
    upcoming: j => j.status === 'Confirmed' && j.moveAt > now && !L.isToday(j.moveAt),
    delivered: j => j.status === 'Delivered',
    closed: j => j.status === 'Closed',
    cancelled: j => j.status === 'Cancelled',
    issues: j => L.jobTickets(j, true).length > 0 || j.items.some(i => i.status === 'missing'),
    all: () => true,
  };
  const counts = Object.fromEntries(Object.entries(filters).map(([k, fn]) => [k, all.filter(fn).length]));
  const list = all.filter(filters[f]).sort((a, b) => f === 'closed' || f === 'all' ? b.moveAt - a.moveAt : a.moveAt - b.moveAt);
  const exportCsv = () => downloadCsv('jobs.csv', [['Job', 'Customer', 'Phone', 'Type', 'From', 'To', 'Km', 'Move date', 'Status', 'Captain', 'Amount', 'Paid', 'Balance', 'Items', 'Missing', 'Rating'],
    ...list.map(j => { const c = L.cust(j.customerId) || {}; const ic = L.items(j); return [j.id, c.name, c.phone, j.type, j.from.area, j.to.area, j.distanceKm, F.dt(j.moveAt), j.status, L.name(j.captainId), j.amount, L.paid(j), L.balance(j), ic.total, ic.missing, j.rating || '']; })]);
  return <Section title={<>Jobs <span className="count">{list.length}</span></>} actions={<>{isMgmt(me) && <button className="btn sm" onClick={exportCsv}>⬇ CSV</button>}{isMgmt(me) && <button className="btn sm primary" onClick={() => open(<D.NewJobDialog />)}>+ New booking</button>}</>}>
    <div className="filters">
      <Seg value={f} onChange={v => setSp({ f: v })} options={[['active', `Today & live (${counts.active})`], ['upcoming', `Upcoming (${counts.upcoming})`], ['delivered', `Delivered (${counts.delivered})`], ['issues', `With issues (${counts.issues})`], ['closed', `Closed (${counts.closed})`], ['cancelled', `Cancelled (${counts.cancelled})`], ['all', 'All']]} />
      <span className="spacer" /><input type="search" placeholder="Filter by name, phone, area, ID…" value={q} onChange={e => setQ(e.target.value)} />
    </div>
    <JobsTable list={list} q={q} noMoney={!isMgmt(me)} empty={q ? 'No match.' : 'No jobs in this view.'} />
  </Section>;
}

/* ================= JOB DETAIL ================= */
export function JobDetail() {
  const { id } = useParams();
  const { L, me, open, act } = useStore();
  const [sp, setSp] = useSearchParams();
  const j = L.job(id);
  useTitle(j ? `${j.id} · ${L.name(j.customerId)}` : 'Job');
  if (!j) return <div className="card pad"><Empty icon="🔒">Job not found, or not assigned to you.</Empty></div>;
  const tab = sp.get('tab') || 'overview';
  const mgmt = isMgmt(me), captain = j.captainId === me.id, crew = me.role === 'crew';
  const cust = L.cust(j.customerId) || {};
  const g = L.stageGate(j), c = L.items(j);
  const tickets = L.jobTickets(j), openT = tickets.filter(t => t.status !== 'Resolved');
  const commits = L.d.commitments.filter(x => x.jobId === j.id);
  const canAdvance = (mgmt || captain) && g.next && !(g.next === 'Closed' && !mgmt);
  const tabs = [['overview', 'Overview'], ['inv', <>Inventory <span className="count">{c.total}</span></>], ['coord', <>Coordination <span className="count">{j.notes.length}</span></>], !crew && ['issues', <>Tickets & promises {openT.length > 0 && <span className="count">{openT.length}</span>}</>], mgmt && ['pay', 'Payments'], ['timeline', 'Timeline']].filter(Boolean);
  return <>
    <div className="card">
      <div className="jd-head">
        <div><h2>{j.id} <StagePill s={j.status} /> {j.intercity && <Pill tone="violet">Intercity</Pill>}</h2>
          <div className="muted">{cust.name} · {cust.phone} · {j.type} · {j.from.area} → {j.to.area} · {F.smart(j.moveAt)}</div></div>
        <div className="jd-actions">
          {canAdvance && <button className="btn primary" disabled={!g.ok} onClick={() => open(<AdvanceConfirm j={j} />)} data-tip={g.ok ? '' : g.reasons.join(' • ')}>{g.next === 'Delivered' ? '🔑 Verify delivery (OTP)' : `Mark “${g.next}”`}</button>}
          {!crew && <button className="btn" onClick={() => open(<D.CallDialog toId={j.customerId} jobId={j.id} />)}>📞 Customer</button>}
          {!crew && <button className="btn" onClick={() => open(<D.CommitDialog jobId={j.id} />)}>🤝 Log promise</button>}
          <button className="btn" onClick={() => open(<D.RaiseTicketDialog jobId={j.id} />)}>🔔 Raise ticket</button>
          {mgmt && j.status === 'Confirmed' && <button className="btn" onClick={() => open(<D.AssignDialog jobId={j.id} />)}>👥 Assign team</button>}
          {(mgmt || captain) && j.captainId && !['Closed', 'Cancelled'].includes(j.status) && !j.handover && <button className="btn ghost" onClick={() => open(<D.HandoverDialog jobId={j.id} />)}>🤝 Transfer captaincy</button>}
          {mgmt && j.status === 'Confirmed' && <button className="btn ghost" onClick={() => open(<D.RescheduleDialog jobId={j.id} />)}>Reschedule</button>}
          {mgmt && j.status === 'Confirmed' && <button className="btn ghost" onClick={() => open(<D.CancelJobDialog jobId={j.id} />)}>Cancel</button>}
          {mgmt && <button className="btn ghost" onClick={() => open(<D.InvoiceDialog jobId={j.id} />)}>🧾 Invoice</button>}
        </div>
      </div>
      <Stepper job={j} />
      {g.next && (mgmt || captain) && <div className={`gate ${g.ok ? 'ok' : ''}`}>{g.ok ? `✓ Ready for “${g.next}”` : <>To move to <b>“{g.next}”</b>:<ul>{g.reasons.map(r => <li key={r}>{r}</li>)}</ul></>}</div>}
      {j.handover && !j.handover.acceptedAt && <div className="handover-card" style={{ margin: '0 18px 14px' }}><div><b>🤝 Handover pending:</b> {L.name(j.handover.fromId)} → {L.name(j.handover.toId)}<p>“{j.handover.note}”</p><small className="muted">{L.name(j.handover.fromId)} stays accountable until {L.name(j.handover.toId)} accepts.</small></div>
        <div className="row gap">{j.handover.toId === me.id && <button className="btn primary" onClick={() => act('acceptHandover', { jobId: j.id }, `You are now Move Captain of ${j.id}`)}>Accept handover</button>}{(mgmt || captain) && <button className="btn ghost" onClick={() => act('cancelHandover', { jobId: j.id }, 'Handover cancelled')}>Cancel</button>}</div></div>}
      <div className="tabs">{tabs.map(([k, l]) => <button key={k} className={tab === k ? 'cur' : ''} onClick={() => setSp({ tab: k })}>{l}</button>)}</div>
    </div>
    {tab === 'overview' && <Overview j={j} />}
    {tab === 'inv' && <Inventory j={j} />}
    {tab === 'coord' && <Coordination j={j} />}
    {tab === 'issues' && <>
      <Section title="Tickets" count={tickets.length} actions={<button className="btn sm" onClick={() => open(<D.RaiseTicketDialog jobId={j.id} />)}>+ Raise ticket</button>}><TicketList list={tickets.sort((a, b) => b.createdAt - a.createdAt)} empty="No tickets for this job." /></Section>
      <Section title="Promises made to this customer" count={commits.length} actions={<button className="btn sm" onClick={() => open(<D.CommitDialog jobId={j.id} />)}>+ Log promise</button>}><CommitTable list={commits.sort((a, b) => b.dueAt - a.dueAt)} empty="No promises logged." /></Section>
    </>}
    {tab === 'pay' && mgmt && <PaymentsTab j={j} />}
    {tab === 'timeline' && <Section title="Timeline: everything that happened, in order"><div className="timeline">{[...j.timeline].sort((a, b) => b.at - a.at).map((e, i) => <div key={i} className="tl"><span className={`tdot ${e.by === 'system' ? 'sys' : e.by?.startsWith('CU-') ? 'cus' : ''}`} /><div>{e.text}<small>{F.smart(e.at)} · {L.name(e.by)}{e.by && e.by !== 'system' ? ` (${L.roleOf(e.by)})` : ''}</small></div></div>)}</div></Section>}
  </>;
}

function Overview({ j }) {
  const { L, me, open } = useStore();
  const mgmt = isMgmt(me), cust = L.cust(j.customerId) || {}, v = L.vehicle(j.vehicleId), c = L.items(j);
  const team = [j.captainId, ...j.crewIds].filter(Boolean);
  return <div className="grid2">
    <div className="stack">
      <Section title="Move details" actions={mgmt || j.captainId === me.id ? <button className="btn sm ghost" onClick={() => open(<D.BriefDialog jobId={j.id} />)}>✎ Brief</button> : null}>
        {j.brief && <div className="brief" style={{ marginTop: 14 }}>📝 {j.brief}</div>}
        <div className="kv">
          <div>Customer</div><div><b>{cust.name}</b> · {cust.phone}</div>
          <div>Pickup</div><div>{j.from.addr}<small className="block muted">Floor {j.from.floor} · {j.from.lift ? 'lift' : 'no lift'}</small></div>
          <div>Drop</div><div>{j.to.addr}<small className="block muted">Floor {j.to.floor} · {j.to.lift ? 'lift' : 'no lift'}</small></div>
          <div>Move date</div><div>{F.day(j.moveAt)}, {F.time(j.moveAt)}</div>
          <div>Expected delivery</div><div>{F.day(j.deliveryAt)}, {F.time(j.deliveryAt)}</div>
          <div>Distance</div><div>{j.distanceKm} km {j.intercity && '(intercity)'}</div>
          <div>Insurance</div><div>{j.insurance ? `Yes, declared ${F.money(j.declaredValue)}` : 'No'}</div>
          {mgmt && <><div>Amount</div><div><b>{F.money(j.amount)}</b> · paid {F.money(L.paid(j))} · balance <b className={L.balance(j) ? 'amber-t' : 'green-t'}>{F.money(L.balance(j))}</b></div></>}
          {j.leadId && mgmt && <><div>Lead</div><div><Link to={'/lead/' + j.leadId}>{j.leadId}</Link></div></>}
        </div>
      </Section>
      <Section title="Items" actions={<Link className="btn sm ghost" to={`?tab=inv`}>Open inventory →</Link>}>
        <div className="inv-sum">{CHECKS.map(k => <div key={k} className={L.activeCheck(j).includes(k) ? 'cur' : ''}><span className="lbl">{CHECK_LABEL[k]}</span><b>{c[k]}</b>/{c.active}<Progress done={c[k]} total={c.active} /></div>)}</div>
        {c.missing > 0 && <div className="gate" style={{ background: 'var(--red-l)', color: 'var(--red)' }}>⚠ {c.missing} item(s) flagged missing: {j.items.filter(i => i.status === 'missing').map(i => `${i.tag} ${i.name}`).join(', ')}</div>}
      </Section>
    </div>
    <Section title="Team: one Move Captain, accountable end-to-end" actions={mgmt && j.status === 'Confirmed' ? <button className="btn sm" onClick={() => open(<D.AssignDialog jobId={j.id} />)}>Edit team</button> : null}>
      <div className="team plist">
        {team.length ? team.map(u => { const ci = L.checkedIn(u); const usr = L.user(u) || {}; return <div key={u} className="prow"><Person id={u} sub={`${u === j.captainId ? '⭐ Move Captain' : usr.skill || 'Crew'} · ${usr.phone || ''}${L.isToday(j.moveAt) || L.isActive(j) ? (ci ? ` · in ${F.time(ci.at)}` : ' · not checked in') : ''}`} />
          {u !== me.id && <span className="row gap"><button className="btn sm ghost" onClick={() => open(<D.CallDialog toId={u} jobId={j.id} />)}>📞</button>{me.role !== 'crew' && <button className="btn sm ghost" onClick={() => open(<D.PingDialog toId={u} jobId={j.id} />)}>📣</button>}</span>}</div>; }) : <Empty icon="👥">No team assigned yet.</Empty>}
        <div className="prow"><span>🚛 <b>{v ? v.number : 'No vehicle'}</b><small className="block muted">{v ? `${v.type} · driver ${L.name(v.driverId)}` : `Needs: ${j.vehicleType}`}</small></span></div>
      </div>
      {(j.handovers || []).length > 0 && <div className="pad-x"><span className="lbl">Captaincy history</span>{j.handovers.map((h, i) => <div key={i} className="small">{F.dt(h.acceptedAt)}: {L.name(h.fromId)} → {L.name(h.toId)} · “{h.note}”</div>)}</div>}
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
  const scan = async e => { e.preventDefault(); if (!tag.trim()) return; const r = await act('scanTag', { jobId: j.id, tag, check }); if (!r.error) { toast(`✓ ${r.item.tag} ${r.item.name} → ${CHECK_LABEL[check]}`); setTag(''); } };
  const pendingN = c.active - c[check];
  return <Section title="Inventory: every item tagged and scanned at each step">
    <div className="inv-sum">{CHECKS.map(k => <div key={k} className={active.includes(k) ? 'cur' : ''}><span className="lbl">{CHECK_LABEL[k]}</span><b>{c[k]}</b>/{c.active}<Progress done={c[k]} total={c.active} /></div>)}</div>
    {isStaff && active.length > 0 && (check !== 'delivered' || mgmt) && <div className="inv-bar">
      <span className="small muted">Scanning for</span>
      <Seg value={check} onChange={setCheck} options={active.filter(k => k !== 'delivered' || mgmt).map(k => [k, CHECK_LABEL[k]])} />
      <form onSubmit={scan}><input value={tag} onChange={e => setTag(e.target.value)} placeholder="Scan / type tag e.g. 12 or SP-012" autoFocus /><button className="btn primary">Scan</button></form>
      {pendingN > 0 && <button className="btn ghost sm" onClick={() => open(<D.ConfirmDialog title={`Mark all ${pendingN} remaining items as ${CHECK_LABEL[check].toLowerCase()}?`} msg="Demo shortcut. In real use each tag is scanned with the phone camera." yes="Scan all" onYes={() => act('scanAll', { jobId: j.id, check }, r => `${r.n} items marked ${CHECK_LABEL[check].toLowerCase()}`)} />)}>Scan all remaining ({pendingN})</button>}
      <span className="spacer" />
      {me.role !== 'crew' && <button className="btn sm" onClick={() => open(<D.AddItemDialog jobId={j.id} />)}>+ Add item</button>}
    </div>}
    {active.includes('delivered') && !mgmt && isStaff && <div className="info" style={{ margin: '12px 18px' }}>Delivery is verified by the customer: they tick each item in their app, or share their OTP with you. Use <b>🔑 Verify delivery (OTP)</b> at the top.</div>}
    <div className="filters"><Seg value={flt} onChange={setFlt} options={[['all', `All (${c.total})`], ['pending', `Not yet ${CHECK_LABEL[check].toLowerCase()} (${pendingN})`], ['missing', `Missing (${c.missing})`], ['damaged', `Damaged (${c.damaged})`], ['fragile', 'Fragile']]} /><span className="spacer" /><input type="search" placeholder="Search items…" value={q} onChange={e => setQ(e.target.value)} /></div>
    {rows.length ? <div className="table-wrap"><table className="tbl"><thead><tr><th>Tag</th><th>Item</th><th>Room</th>{CHECKS.map(k => <th key={k} className="c">{CHECK_LABEL[k]}</th>)}<th>Status</th><th /></tr></thead><tbody>
      {rows.map(it => <tr key={it.id} className={it.status === 'missing' ? 'row-red' : ''}>
        <td><span className="tag">{it.tag}</span></td>
        <td><b>{it.name}</b>{it.fragile && <Pill tone="amber">Fragile</Pill>}<small className="block muted">{it.cat}{it.value ? ' · ' + F.money(it.value) : ''}</small></td>
        <td className="small">{it.room}</td>
        {CHECKS.map(k => { const on = !!it.chk[k + 'At']; const can = canTick(k) && it.status !== 'missing'; return <td key={k} className="c"><button className={`ck ${on ? 'on' : ''} ${can ? 'active' : 'dis'}`} disabled={!can} data-tip={on ? `${CHECK_LABEL[k]} ${F.smart(it.chk[k + 'At'])}${it.chk[k + 'By'] ? ' by ' + L.name(it.chk[k + 'By']) : ''}` : can ? `Mark ${CHECK_LABEL[k].toLowerCase()}` : ''} onClick={() => act('scanItem', { jobId: j.id, itemId: it.id, check: k, on: !on })}>✓</button></td>; })}
        <td>{it.status === 'missing' ? <Pill tone="red">Missing</Pill> : it.status === 'damaged' ? <Pill tone="amber">Damaged</Pill> : <Pill tone="green">OK</Pill>}</td>
        <td className="r">{isStaff && <button className="btn sm ghost" onClick={() => open(<D.MarkItemDialog jobId={j.id} itemId={it.id} />)}>{it.status === 'missing' ? 'Found?' : 'Report'}</button>}</td>
      </tr>)}
    </tbody></table></div> : <Empty icon="📦">No items in this view.</Empty>}
  </Section>;
}

function Coordination({ j }) {
  const { L, me, act } = useStore();
  const [text, setText] = useState('');
  const [vis, setVis] = useState(false);
  const notes = [...j.notes].sort((a, b) => b.at - a.at);
  const send = async e => { e.preventDefault(); const r = await act('addNote', { jobId: j.id, text, customerVisible: vis }, vis ? 'Posted. The customer was notified too.' : 'Posted to the team'); if (!r.error) { setText(''); setVis(false); } };
  return <Section title="Coordination feed: one shared record for office, captain, crew and customer">
    <div className="info" style={{ margin: '14px 18px 0' }}>No more “the other supervisor didn't tell me”. Every update, handover and promise for this move is here, and everyone on the job is notified.</div>
    <form className="note-form" onSubmit={send}>
      <textarea value={text} onChange={e => setText(e.target.value)} placeholder="Post an update for the team…" />
      <div className="stack" style={{ gap: 6 }}><button className="btn primary">Post</button>{me.kind === 'staff' && <label className="chk" style={{ margin: 0 }}><input type="checkbox" checked={vis} onChange={e => setVis(e.target.checked)} /> Visible to customer</label>}</div>
    </form>
    <div className="feed">{notes.length ? notes.map(n => <div key={n.id} className="fitem"><Avatar id={n.by} size="sm" /><div className="fb"><div><b>{L.name(n.by)}</b> <span className="muted small">{L.roleOf(n.by)}</span> {n.customerVisible && <Pill tone="violet">Customer can see</Pill>}</div><div>{n.text}</div><div className="fm">{F.smart(n.at)} · {F.rel(n.at)}</div></div></div>) : <Empty icon="💬">No updates yet.</Empty>}</div>
  </Section>;
}

function PaymentsTab({ j }) {
  const { L, open, act } = useStore();
  const bal = L.balance(j);
  return <div className="grid2">
    <Section title="Quote"><div className="pad"><D.QuoteTable q={j.quote} /></div></Section>
    <Section title="Payments" actions={<>{bal > 0 && <button className="btn sm primary" onClick={() => open(<D.PaymentDialog jobId={j.id} />)}>+ Record payment</button>}<button className="btn sm" onClick={() => open(<D.InvoiceDialog jobId={j.id} />)}>🧾 Invoice</button></>}>
      <div className="kpis three" style={{ padding: '14px 18px 0' }}><Kpi label="Total" value={F.money(j.amount)} /><Kpi label="Paid" value={F.money(L.paid(j))} /><Kpi label="Balance" value={F.money(bal)} tone={bal ? 'amber' : ''} /></div>
      {j.payments.length ? <div className="table-wrap"><table className="tbl"><thead><tr><th>Date</th><th>Mode</th><th>Ref</th><th>By</th><th className="r">Amount</th></tr></thead><tbody>{j.payments.map(p => <tr key={p.id}><td>{F.dt(p.at)}</td><td>{p.mode}</td><td className="small">{p.ref}</td><td>{L.name(p.by)}</td><td className="r"><b>{F.money(p.amount)}</b></td></tr>)}</tbody></table></div> : <Empty>No payments yet.</Empty>}
      {j.status === 'Delivered' && bal === 0 && <div className="pad"><button className="btn primary" onClick={() => open(<AdvanceConfirm j={j} />)}>Close job</button></div>}
    </Section>
  </div>;
}

/* ================= DISPATCH ================= */
export function Dispatch() {
  useTitle('Dispatch Board');
  const { L, open } = useStore();
  const nav = useNavigate();
  const [off, setOff] = useState(0);
  const t0 = L.dayStart(L.now()) + off * DAY;
  const days = Array.from({ length: 7 }, (_, i) => t0 + i * DAY);
  const [sel, setSel] = useState(L.dayStart(L.now()));
  const jobsOn = d => L.d.jobs.filter(j => L.dayStart(j.moveAt) === d && j.status !== 'Cancelled').sort((a, b) => a.moveAt - b.moveAt);
  const transitOn = d => L.d.jobs.filter(j => j.status === 'In Transit' && L.dayStart(j.moveAt) < d && j.deliveryAt >= d);
  const people = L.staff(['sup', 'crew']).filter(u => u.active);
  return <>
    <Section title="Next 7 days" actions={<><button className="btn sm" onClick={() => setOff(o => o - 7)}>‹ Prev</button><button className="btn sm" onClick={() => setOff(0)}>Today</button><button className="btn sm" onClick={() => setOff(o => o + 7)}>Next ›</button><button className="btn sm primary" onClick={() => open(<D.NewJobDialog />)}>+ New booking</button></>}>
      <div className="pad"><div className="days">{days.map(d => { const js = jobsOn(d), tr = transitOn(d); return <div key={d} className={`day ${L.isToday(d) ? 'today' : ''}`} onClick={() => setSel(d)} style={{ outline: sel === d ? '2px solid var(--brand)' : 'none', cursor: 'pointer' }}>
        <div className="day-h"><span>{F.day(d)}</span><span className="count">{js.length}</span></div>
        {js.map(j => { const warn = !j.captainId || !j.vehicleId || !j.crewIds.length; return <div key={j.id} className={`dcard ${warn ? 'warn' : ''}`} onClick={e => { e.stopPropagation(); nav('/job/' + j.id); }} style={{ cursor: 'pointer' }}>
          <b>{j.id}</b> · {F.time(j.moveAt)} <StagePill s={j.status} />
          <span className="dl">{j.type} · {j.from.area} → {j.to.area}</span>
          <span className="dl">⭐ {j.captainId ? L.name(j.captainId) : <b className="amber-t">No captain</b>} · 👥 {j.crewIds.length} · 🚛 {j.vehicleId ? L.vehicle(j.vehicleId)?.number : <b className="amber-t">none</b>}</span>
          {j.status === 'Confirmed' && <button className="btn sm" style={{ marginTop: 6 }} onClick={e => { e.stopPropagation(); open(<D.AssignDialog jobId={j.id} />); }}>{warn ? 'Assign team' : 'Edit team'}</button>}
        </div>; })}
        {tr.map(j => <div key={'t' + j.id} className="dcard" style={{ borderLeftColor: 'var(--blue)', opacity: .8 }} onClick={e => { e.stopPropagation(); nav('/job/' + j.id); }}><b>{j.id}</b> in transit<span className="dl">→ {j.to.area} · ETA {F.day(j.deliveryAt)}</span></div>)}
        {!js.length && !tr.length && <div className="muted small" style={{ padding: 6 }}>No moves</div>}
      </div>; })}</div></div>
    </Section>
    <div className="grid2">
      <Section title={`People on ${F.day(sel)}`}>
        <div className="avail">{people.map(u => { const b = L.busy(u.id, sel); const ci = L.isToday(sel) ? L.checkedIn(u.id) : null; return <div key={u.id} className={`av ${b ? 'busy' : ''}`}><span className="person"><Avatar id={u.id} size="xs" /><span><b>{u.name}</b><small>{u.role === 'sup' ? 'Captain' : u.skill}{L.isToday(sel) ? (ci ? ' · in' : ' · not in') : ''}</small></span></span>{b ? <Link to={'/job/' + b.id}><Pill tone="blue">{b.id}</Pill></Link> : <Pill tone="green">Free</Pill>}</div>; })}</div>
      </Section>
      <Section title={`Vehicles on ${F.day(sel)}`}>
        <div className="avail">{L.d.vehicles.map(v => { const b = L.vehicleBusy(v.id, sel); return <div key={v.id} className={`av ${b || v.maintenance ? 'busy' : ''}`}><span><b>{v.number}</b><small className="block muted">{v.type}</small></span>{v.maintenance ? <Pill>Maintenance</Pill> : b ? <Link to={'/job/' + b.id}><Pill tone="blue">{b.id}</Pill></Link> : <Pill tone="green">Free</Pill>}</div>; })}</div>
      </Section>
    </div>
  </>;
}
