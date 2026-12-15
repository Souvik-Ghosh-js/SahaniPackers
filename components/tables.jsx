'use client';
import { useRouter } from 'next/navigation';
import { Phone, BellRing, AlarmClock, PackageX, AlertTriangle, Handshake, Truck, Megaphone, Check, X, Timer, ChevronRight, CheckCircle2 } from 'lucide-react';
import { CHECK_LABEL, MIN, DAY } from '../lib/logic.js';
import { useStore } from '../lib/store.jsx';
import { F } from '../lib/format.js';
import { Pill, StagePill, TicketPill, CommitPill, LevelPill, Person, Progress, Empty, Score, Section, Kpi, Avatar } from './ui.jsx';
import * as D from './dialogs.jsx';

const isMgmt = me => me && ['owner', 'ops'].includes(me.role);

export function jobSearch(L, j) { const c = L.cust(j.customerId) || {}; return [j.id, c.name, c.phone, j.from.area, j.to.area, j.type, L.name(j.captainId), j.status].join(' ').toLowerCase(); }

const Flag = ({ tone, tip, icon: Ic }) => <span className={`flag ${tone}`} data-tip={tip}><Ic size={13} /></span>;
export function JobFlags({ j }) {
  const { L } = useStore();
  const f = [];
  const open = L.jobTickets(j, true);
  if (open.some(t => L.ticketOverdue(t))) f.push(<Flag key="t" tone="red" icon={BellRing} tip="Overdue ticket" />);
  else if (open.length) f.push(<Flag key="t" tone="amber" icon={BellRing} tip={`${open.length} open ticket(s)`} />);
  const c = L.items(j); if (c.missing) f.push(<Flag key="m" tone="red" icon={PackageX} tip={`${c.missing} item(s) missing`} />);
  if (j.status === 'Confirmed' && (!j.captainId || !j.vehicleId || !j.crewIds.length)) f.push(<Flag key="a" tone="amber" icon={AlertTriangle} tip="Team or vehicle not fully assigned" />);
  if (j.handover && !j.handover.acceptedAt) f.push(<Flag key="h" tone="blue" icon={Handshake} tip="Captain handover pending" />);
  if (L.d.commitments.some(x => x.jobId === j.id && L.commitState(x) === 'Overdue')) f.push(<Flag key="c" tone="red" icon={AlarmClock} tip="Overdue promise" />);
  return <>{f}</>;
}
export function ItemsCell({ j }) {
  const { L } = useStore();
  const c = L.items(j), chk = L.activeCheck(j);
  if (!chk.length) {
    if (['Delivered', 'Closed'].includes(j.status)) return <span className={`small ${c.missing ? 'red-t' : 'faint'}`}>{c.delivered}/{c.total} delivered{c.missing ? ` · ${c.missing} missing` : ''}</span>;
    return <span className="small faint">{c.total} items</span>;
  }
  const k = chk[chk.length - 1];
  return <div className="cell-prog"><Progress done={c[k]} total={c.active} /><small>{c[k]}/{c.active} {CHECK_LABEL[k].toLowerCase()}</small></div>;
}

export function JobsTable({ list, q = '', noMoney, empty = 'No jobs here.' }) {
  const { L } = useStore();
  const router = useRouter(); const nav = h => router.push(h);
  const rows = q ? list.filter(j => jobSearch(L, j).includes(q.toLowerCase())) : list;
  if (!rows.length) return <Empty icon={Truck}>{empty}</Empty>;
  return <div className="table-wrap"><table className="tbl"><thead><tr><th>Job</th><th>Customer</th><th>Route</th><th>Move date</th><th>Captain</th><th>Stage</th><th>Items</th>{!noMoney && <th className="r">Balance</th>}<th /></tr></thead><tbody>
    {rows.map(j => { const c = L.cust(j.customerId) || {}; const bal = L.balance(j); return <tr key={j.id} className="click" onClick={() => nav('/job/' + j.id)}>
      <td><b>{j.id}</b><span className="sub">{j.type}{j.intercity ? ' · Intercity' : ''}</span></td>
      <td>{c.name}<span className="sub num">{c.phone}</span></td>
      <td>{j.from.area} → {j.to.area}<span className="sub">{j.distanceKm} km</span></td>
      <td className="nowrap">{F.smart(j.moveAt)}</td>
      <td>{j.captainId ? L.name(j.captainId) : <Pill tone="amber">Unassigned</Pill>}</td>
      <td><StagePill s={j.status} /></td>
      <td><ItemsCell j={j} /></td>
      {!noMoney && <td className="r num">{bal ? F.money(bal) : <span className="faint">Paid</span>}</td>}
      <td><div className="flags"><JobFlags j={j} /></div></td></tr>; })}
  </tbody></table></div>;
}

export function TicketList({ list, empty = 'No requests here.' }) {
  const { L, me, open } = useStore();
  if (!list.length) return <Empty icon={CheckCircle2}>{empty}</Empty>;
  return <div className="list">{list.map(t => {
    const od = L.ticketOverdue(t);
    const canAct = me.role !== 'customer' && t.status !== 'Resolved' && (isMgmt(me) || t.assignedTo === me.id || L.job(t.jobId)?.captainId === me.id);
    return <div key={t.id} className={`ticket ${od ? 'od' : ''} ${t.status === 'Resolved' ? 'res' : ''}`}>
      <div className="ticket-main" onClick={() => open(<D.TicketDialog id={t.id} />)}>
        <div className="ticket-title">{t.subject}{t.priority === 'High' && <Pill tone="red">High</Pill>}<TicketPill t={t} /></div>
        <div className="ticket-meta">{L.name(t.customerId)} · {t.jobId} · {t.type} · raised {F.rel(t.createdAt)} by {L.name(t.raisedBy)}</div>
        <div className="ticket-sla"><LevelPill level={t.level} /><span>{L.name(t.assignedTo)}</span>
          {t.status === 'Open' && <span className={`sla ${od ? 'over' : ''}`}>{od ? <><AlarmClock size={13} />Overdue {F.dur(L.now() - t.slaDueAt)}</> : <><Timer size={13} />Due {F.rel(t.slaDueAt)}</>}</span>}
          {t.status === 'Open' && !od && t.level < 3 && <span className="faint">then {L.name(L.chainUser(t.level + 1, t))}</span>}
          {t.status === 'Acknowledged' && t.ackNote && <span className="faint">{t.ackNote}</span>}
          {t.escalations.length > 0 && <span className="faint">· escalated {t.escalations.length}×</span>}</div>
      </div>
      {canAct && <div className="ticket-act">
        {t.status === 'Open' && <button className="btn sm primary" onClick={() => open(<D.AckTicketDialog id={t.id} />)}>Acknowledge</button>}
        <button className="btn sm" onClick={() => open(<D.ResolveDialog id={t.id} />)}>Resolve</button>
        <button className="btn sm icon" onClick={() => open(<D.CallDialog toId={t.customerId} jobId={t.jobId} />)} data-tip="Call customer" aria-label="Call customer"><Phone size={14} /></button>
      </div>}
    </div>;
  })}</div>;
}

export function CommitTable({ list, empty = 'No promises here.' }) {
  const { L, me, act, open } = useStore();
  if (!list.length) return <Empty icon={Handshake}>{empty}</Empty>;
  const close = (c, status) => status === 'Broken'
    ? open(<D.ConfirmDialog title="Mark promise as not fulfilled?" msg={`“${c.text}” will be recorded as a broken promise for ${L.name(c.byId)}.`} yes="Mark broken" danger onYes={() => act('closeCommitment', { id: c.id, status }, 'Recorded as broken')} />)
    : act('closeCommitment', { id: c.id, status }, r => r.state === 'Kept' ? 'Promise kept. Customer notified.' : 'Marked done (late)');
  return <div className="table-wrap"><table className="tbl"><thead><tr><th>Promise</th><th>Made by</th><th>Customer</th><th>Due</th><th>Status</th><th /></tr></thead><tbody>
    {list.map(c => { const st = L.commitState(c); return <tr key={c.id} className={st === 'Overdue' ? 'alert' : ''}>
      <td><b>{c.text}</b><span className="sub">{c.jobId}{c.source === 'ticket' ? ' · from a callback request' : ''}</span></td>
      <td><Person id={c.byId} /></td><td>{L.name(c.customerId)}</td>
      <td className="nowrap">{F.smart(c.dueAt)}<span className={`sub ${st === 'Overdue' ? 'red-t' : ''}`}>{c.status === 'Open' ? F.rel(c.dueAt) : 'closed ' + F.dt(c.closedAt)}</span></td>
      <td><CommitPill c={c} /></td>
      <td className="r nowrap">{c.status === 'Open' && me.role !== 'customer' && (isMgmt(me) || c.byId === me.id) && <div className="row gap-sm" style={{ justifyContent: 'flex-end' }}><button className="btn sm primary" onClick={() => close(c, 'Kept')}><Check size={14} />Done</button><button className="btn sm icon ghost" onClick={() => close(c, 'Broken')} data-tip="Mark as not fulfilled" aria-label="Mark as not fulfilled"><X size={14} /></button></div>}</td></tr>; })}
  </tbody></table></div>;
}

export function PingTable({ list }) {
  const { L, me, open } = useStore();
  if (!list.length) return <Empty icon={Megaphone}>No pings.</Empty>;
  return <div className="table-wrap"><table className="tbl"><thead><tr><th>Message</th><th>From</th><th>To</th><th>Sent</th><th>Status</th><th>Reply</th><th /></tr></thead><tbody>
    {list.map(p => <tr key={p.id} className={p.status === 'Missed' && !p.ackAt ? 'alert' : ''}>
      <td><b>{p.message}</b>{p.jobId && <span className="sub">{p.jobId}</span>}</td>
      <td>{L.name(p.fromId)}</td><td><Person id={p.toId} /></td><td className="nowrap">{F.smart(p.createdAt)}</td>
      <td>{p.status === 'Pending' ? <Pill dot tone="amber">Waiting · {F.rel(p.dueAt)}</Pill> : p.status === 'Acknowledged' ? <Pill dot tone="green">Answered in {Math.max(1, Math.round((p.ackAt - p.createdAt) / MIN))} min</Pill> : <Pill dot tone="red">{p.ackAt ? `Missed · replied ${Math.round((p.ackAt - p.createdAt) / MIN)} min later` : 'Missed'}</Pill>}</td>
      <td className="muted">{p.reply}</td>
      <td className="r nowrap">
        {p.toId === me.id && !p.ackAt && p.createdAt > L.now() - DAY && <button className="btn sm primary" onClick={() => open(<D.AckPingDialog id={p.id} />)}>Acknowledge</button>}
        {p.fromId === me.id && !p.ackAt && p.createdAt > L.now() - DAY && <div className="row gap-sm" style={{ justifyContent: 'flex-end' }}><button className="btn sm" onClick={() => open(<D.CallDialog toId={p.toId} jobId={p.jobId} />)}><Phone size={13} />Call</button><button className="btn sm ghost" onClick={() => open(<D.PingDialog toId={p.toId} jobId={p.jobId || ''} message={p.message} />)}>Re-ping</button></div>}
      </td></tr>)}
  </tbody></table></div>;
}

export function AttentionList({ items }) {
  if (!items.length) return <Empty icon={CheckCircle2}>Nothing needs your attention right now.</Empty>;
  return <div className="list">{items.map((i, k) => { const Ic = i.ic; return <div key={k} className="li aitem"><span className={`li-ic ${i.tone}`}><Ic size={15} /></span><div className="li-main"><div className="li-title">{i.title}</div>{i.sub && <div className="li-sub">{i.sub}</div>}</div><div className="li-act">{i.act}</div></div>; })}</div>;
}

export function PerfBody({ uid }) {
  const { L, open } = useStore();
  const s = L.staffStats(uid), u = L.user(uid);
  if (!u) return <Empty>Not found</Empty>;
  const pings = L.d.pings.filter(p => p.toId === uid && p.status !== 'Pending').sort((a, b) => b.createdAt - a.createdAt).slice(0, 12);
  const escs = L.d.tickets.filter(t => t.escalations.some(e => e.fromId === uid && !e.reopened)).sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);
  const cm = L.d.commitments.filter(c => c.byId === uid).sort((a, b) => b.dueAt - a.dueAt).slice(0, 8);
  const red = r => r !== null && r < 0.75 ? 'red' : '';
  return <>
    <div className="card"><div className="profile"><Avatar id={uid} size="lg" /><div><h2>{u.name}</h2><div className="muted small">{u.title} · <span className="num">{u.phone}</span></div></div><div className="c"><Score s={s.score} /><div className="faint xs" style={{ marginTop: 4 }}>Score</div></div></div></div>
    <div className="kpis">
      <Kpi label="Pings answered on time" value={F.pct(s.pings.rate)} sub={`${s.pings.onTime}/${s.pings.total} · avg ${F.mins(s.pings.avgMin)}`} tone={red(s.pings.rate)} />
      <Kpi label="Tickets acknowledged on time" value={F.pct(s.tickets.rate)} sub={`${s.tickets.onTime} on time · ${s.tickets.escalatedAway} escalated away`} tone={red(s.tickets.rate)} />
      <Kpi label="Promises kept on time" value={F.pct(s.commits.rate)} sub={`${s.commits.kept} kept · ${s.commits.broken + s.commits.overdue} broken or overdue`} tone={red(s.commits.rate)} />
      <Kpi label="Jobs" value={s.jobs} sub={s.rating ? `Avg rating as captain ${s.rating.toFixed(2)}★` : ''} />
    </div>
    <div className="grid2">
      <Section title="Recent pings">{pings.length ? <div className="table-wrap"><table className="tbl"><tbody>{pings.map(p => <tr key={p.id}><td>{p.message}<span className="sub">{F.dt(p.createdAt)} · from {L.name(p.fromId)}</span></td><td className="r">{p.status === 'Acknowledged' ? <Pill dot tone="green">{Math.max(1, Math.round((p.ackAt - p.createdAt) / MIN))} min</Pill> : <Pill dot tone="red">Missed</Pill>}</td></tr>)}</tbody></table></div> : <Empty>No pings yet</Empty>}</Section>
      <Section title="Requests escalated away" sub="not answered in time">{escs.length ? <div className="table-wrap"><table className="tbl"><tbody>{escs.map(t => <tr key={t.id} className="click" onClick={() => open(<D.TicketDialog id={t.id} />)}><td>{t.subject}<span className="sub">{t.id} · {F.dt(t.createdAt)}</span></td><td className="r"><Pill dot tone="red">Escalated</Pill></td></tr>)}</tbody></table></div> : <Empty icon={CheckCircle2}>Never let a request escalate.</Empty>}</Section>
    </div>
    {cm.length > 0 && <Section title="Promises"><CommitTable list={cm} /></Section>}
    <p className="faint xs">Score = 40% pings answered within SLA + 30% tickets acknowledged within SLA + 30% promises kept on time, over the last 6 months.</p>
  </>;
}
