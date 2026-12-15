import { useNavigate } from 'react-router-dom';
import { CHECK_LABEL, MIN, DAY } from '@shared/logic.js';
import { useStore } from '../lib/store.jsx';
import { F } from '../lib/format.js';
import { Pill, StagePill, TicketPill, CommitPill, LevelPill, Person, Progress, Empty, Score, Section, Kpi, Avatar } from './ui.jsx';
import * as D from './dialogs.jsx';

const isMgmt = me => me && ['owner', 'ops'].includes(me.role);

export function jobSearch(L, j) { const c = L.cust(j.customerId) || {}; return [j.id, c.name, c.phone, j.from.area, j.to.area, j.type, L.name(j.captainId), j.status].join(' ').toLowerCase(); }

export function JobFlags({ j }) {
  const { L } = useStore();
  const f = [];
  const open = L.jobTickets(j, true);
  if (open.some(t => L.ticketOverdue(t))) f.push(<span key="t" className="flag" data-tip="Overdue ticket">🔴</span>);
  else if (open.length) f.push(<span key="t" className="flag" data-tip={`${open.length} open ticket(s)`}>🔔</span>);
  const c = L.items(j); if (c.missing) f.push(<span key="m" className="flag" data-tip={`${c.missing} item(s) missing`}>📦</span>);
  if (j.status === 'Confirmed' && (!j.captainId || !j.vehicleId || !j.crewIds.length)) f.push(<span key="a" className="flag" data-tip="Team / vehicle not fully assigned">⚠</span>);
  if (j.handover && !j.handover.acceptedAt) f.push(<span key="h" className="flag" data-tip="Captain handover pending">🤝</span>);
  if (L.d.commitments.some(x => x.jobId === j.id && L.commitState(x) === 'Overdue')) f.push(<span key="c" className="flag" data-tip="Overdue promise">⏰</span>);
  return <>{f}</>;
}
export function ItemsCell({ j }) {
  const { L } = useStore();
  const c = L.items(j), chk = L.activeCheck(j);
  if (!chk.length) {
    if (['Delivered', 'Closed'].includes(j.status)) return <span className={`small ${c.missing ? 'red-t' : 'muted'}`}>{c.delivered}/{c.total} delivered{c.missing ? ` · ${c.missing} missing` : ''}</span>;
    return <span className="small muted">{c.total} items</span>;
  }
  const k = chk[chk.length - 1];
  return <div className="cell-prog"><Progress done={c[k]} total={c.active} /><small>{c[k]}/{c.active} {CHECK_LABEL[k].toLowerCase()}</small></div>;
}

export function JobsTable({ list, q = '', noMoney, empty = 'No jobs here.' }) {
  const { L } = useStore();
  const nav = useNavigate();
  const rows = q ? list.filter(j => jobSearch(L, j).includes(q.toLowerCase())) : list;
  if (!rows.length) return <Empty icon="🚚">{empty}</Empty>;
  return <div className="table-wrap"><table className="tbl"><thead><tr><th>Job</th><th>Customer</th><th>Route</th><th>Move date</th><th>Captain</th><th>Stage</th><th>Items</th>{!noMoney && <th className="r">Balance</th>}<th /></tr></thead><tbody>
    {rows.map(j => { const c = L.cust(j.customerId) || {}; const bal = L.balance(j); return <tr key={j.id} className="click" onClick={() => nav('/job/' + j.id)}>
      <td><b>{j.id}</b><small className="block muted">{j.type}{j.intercity ? ' · Intercity' : ''}</small></td>
      <td>{c.name}<small className="block muted">{c.phone}</small></td>
      <td>{j.from.area} → {j.to.area}<small className="block muted">{j.distanceKm} km</small></td>
      <td>{F.smart(j.moveAt)}</td>
      <td>{j.captainId ? L.name(j.captainId) : <Pill tone="amber">Unassigned</Pill>}</td>
      <td><StagePill s={j.status} /></td>
      <td><ItemsCell j={j} /></td>
      {!noMoney && <td className="r">{bal ? F.money(bal) : <span className="muted">Paid</span>}</td>}
      <td className="flags"><JobFlags j={j} /></td></tr>; })}
  </tbody></table></div>;
}

export function TicketList({ list, empty = 'No requests here. 🎉' }) {
  const { L, me, open } = useStore();
  if (!list.length) return <Empty>{empty}</Empty>;
  return <div className="tlist">{list.map(t => {
    const od = L.ticketOverdue(t);
    const canAct = me.role !== 'customer' && t.status !== 'Resolved' && (isMgmt(me) || t.assignedTo === me.id || L.job(t.jobId)?.captainId === me.id);
    return <div key={t.id} className={`titem ${od ? 'od' : ''} ${t.status === 'Resolved' ? 'res' : ''}`}>
      <div className="tmain" onClick={() => open(<D.TicketDialog id={t.id} />)}>
        <div className="trow1"><b>{t.subject}</b>{t.priority === 'High' && <Pill tone="red">High</Pill>}<TicketPill t={t} /></div>
        <div className="trow2 muted small">{t.id} · {t.type} · {L.name(t.customerId)} · {t.jobId} · raised {F.rel(t.createdAt)} by {L.name(t.raisedBy)}</div>
        <div className="trow3"><LevelPill level={t.level} /><span className="small">→ {L.name(t.assignedTo)}</span>
          {t.status === 'Open' && <span className={`sla ${od ? 'red-t' : ''}`}>{od ? `⏰ Overdue by ${F.dur(L.now() - t.slaDueAt)}` : `⏱ Acknowledge ${F.rel(t.slaDueAt)}`}{!od && t.level < 3 ? ` · then escalates to ${L.name(L.chainUser(t.level + 1, t))}` : ''}</span>}
          {t.status === 'Acknowledged' && <span className="small muted">{t.ackNote}</span>}
          {t.escalations.length > 0 && <span className="small muted">· escalated {t.escalations.length}×</span>}</div>
      </div>
      {canAct && <div className="tact">
        {t.status === 'Open' && <button className="btn sm primary" onClick={() => open(<D.AckTicketDialog id={t.id} />)}>Acknowledge</button>}
        <button className="btn sm" onClick={() => open(<D.ResolveDialog id={t.id} />)}>Resolve</button>
        <button className="btn sm ghost" onClick={() => open(<D.CallDialog toId={t.customerId} jobId={t.jobId} />)} data-tip="Call customer">📞</button>
      </div>}
    </div>;
  })}</div>;
}

export function CommitTable({ list, empty = 'No promises here.' }) {
  const { L, me, act, open } = useStore();
  if (!list.length) return <Empty icon="🤝">{empty}</Empty>;
  const close = (c, status) => status === 'Broken'
    ? open(<D.ConfirmDialog title="Mark promise as not fulfilled?" msg={`“${c.text}” — this is recorded as a broken promise for ${L.name(c.byId)}.`} yes="Mark broken" danger onYes={() => act('closeCommitment', { id: c.id, status }, 'Recorded as broken')} />)
    : act('closeCommitment', { id: c.id, status }, r => r.state === 'Kept' ? 'Promise kept ✓ — customer notified' : 'Marked done (late)');
  return <div className="table-wrap"><table className="tbl"><thead><tr><th>Promise</th><th>Made by</th><th>To customer</th><th>Due</th><th>Status</th><th /></tr></thead><tbody>
    {list.map(c => { const st = L.commitState(c); return <tr key={c.id} className={st === 'Overdue' ? 'row-red' : ''}>
      <td><b>{c.text}</b><small className="block muted">{c.id} · {c.jobId}{c.source === 'ticket' ? ' · from a callback request' : ''}</small></td>
      <td><Person id={c.byId} /></td><td>{L.name(c.customerId)}</td>
      <td>{F.smart(c.dueAt)}<small className={`block ${st === 'Overdue' ? 'red-t' : 'muted'}`}>{c.status === 'Open' ? F.rel(c.dueAt) : 'closed ' + F.dt(c.closedAt)}</small></td>
      <td><CommitPill c={c} /></td>
      <td className="r nowrap">{c.status === 'Open' && me.role !== 'customer' && (isMgmt(me) || c.byId === me.id) && <><button className="btn sm primary" onClick={() => close(c, 'Kept')}>✓ Done</button> <button className="btn sm ghost" onClick={() => close(c, 'Broken')} data-tip="Mark as not fulfilled">✕</button></>}</td></tr>; })}
  </tbody></table></div>;
}

export function PingTable({ list }) {
  const { L, me, open } = useStore();
  if (!list.length) return <Empty icon="📣">No pings.</Empty>;
  return <div className="table-wrap"><table className="tbl"><thead><tr><th>Message</th><th>From</th><th>To</th><th>Sent</th><th>Status</th><th>Reply</th><th /></tr></thead><tbody>
    {list.map(p => <tr key={p.id} className={p.status === 'Missed' && !p.ackAt ? 'row-red' : ''}>
      <td><b>{p.message}</b>{p.jobId && <small className="block muted">{p.jobId}</small>}</td>
      <td>{L.name(p.fromId)}</td><td><Person id={p.toId} /></td><td>{F.smart(p.createdAt)}</td>
      <td>{p.status === 'Pending' ? <Pill tone="amber">Waiting · {F.rel(p.dueAt)}</Pill> : p.status === 'Acknowledged' ? <Pill tone="green">Acknowledged in {Math.max(1, Math.round((p.ackAt - p.createdAt) / MIN))} min</Pill> : <Pill tone="red">{p.ackAt ? `Missed · replied ${Math.round((p.ackAt - p.createdAt) / MIN)} min later` : 'Missed — no response'}</Pill>}</td>
      <td>{p.reply}</td>
      <td className="r nowrap">
        {p.toId === me.id && !p.ackAt && p.createdAt > L.now() - DAY && <button className="btn sm primary" onClick={() => open(<D.AckPingDialog id={p.id} />)}>Acknowledge</button>}
        {p.fromId === me.id && !p.ackAt && p.createdAt > L.now() - DAY && <><button className="btn sm ghost" onClick={() => open(<D.CallDialog toId={p.toId} jobId={p.jobId} />)}>📞 Call</button> <button className="btn sm ghost" onClick={() => open(<D.PingDialog toId={p.toId} jobId={p.jobId || ''} message={p.message} />)}>Re-ping</button></>}
      </td></tr>)}
  </tbody></table></div>;
}

export function AttentionList({ items }) {
  if (!items.length) return <Empty>Nothing needs your attention right now.</Empty>;
  return <div className="alist">{items.map((i, k) => <div key={k} className={`aitem a-${i.tone}`}><span className="aic">{i.ic}</span><div className="atxt">{i.text}</div><div className="aact">{i.act}</div></div>)}</div>;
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
    <div className="perf-head card pad"><Avatar id={uid} size="lg" /><div><h2>{u.name}</h2><div className="muted">{u.title} · {u.phone}</div></div><div className="score-big"><Score s={s.score} /><small>Accountability score</small></div></div>
    <div className="kpis">
      <Kpi label="Pings answered on time" value={F.pct(s.pings.rate)} sub={`${s.pings.onTime}/${s.pings.total} · avg ${F.mins(s.pings.avgMin)}`} tone={red(s.pings.rate)} />
      <Kpi label="Tickets acknowledged on time" value={F.pct(s.tickets.rate)} sub={`${s.tickets.onTime} on time · ${s.tickets.late} late · ${s.tickets.escalatedAway} escalated away`} tone={red(s.tickets.rate)} />
      <Kpi label="Promises kept on time" value={F.pct(s.commits.rate)} sub={`${s.commits.kept} kept · ${s.commits.late} late · ${s.commits.broken + s.commits.overdue} broken/overdue`} tone={red(s.commits.rate)} />
      <Kpi label="Jobs" value={s.jobs} sub={s.rating ? `Avg rating as captain ${s.rating.toFixed(2)}★` : ''} />
    </div>
    <p className="small muted">Score = 40% pings answered within SLA + 30% tickets acknowledged within SLA + 30% promises kept on time (only the parts that apply). Period: last 6 months.</p>
    <div className="grid2">
      <Section title="Recent pings">{pings.length ? <div className="table-wrap"><table className="tbl"><tbody>{pings.map(p => <tr key={p.id}><td>{p.message}<small className="block muted">{F.dt(p.createdAt)} · from {L.name(p.fromId)}</small></td><td className="r">{p.status === 'Acknowledged' ? <Pill tone="green">{Math.max(1, Math.round((p.ackAt - p.createdAt) / MIN))} min</Pill> : <Pill tone="red">Missed</Pill>}</td></tr>)}</tbody></table></div> : <Empty>No pings yet</Empty>}</Section>
      <Section title="Requests escalated away (not answered in time)">{escs.length ? <div className="table-wrap"><table className="tbl"><tbody>{escs.map(t => <tr key={t.id} className="click" onClick={() => open(<D.TicketDialog id={t.id} />)}><td>{t.subject}<small className="block muted">{t.id} · {F.dt(t.createdAt)}</small></td><td className="r"><Pill tone="red">Escalated</Pill></td></tr>)}</tbody></table></div> : <Empty>Never let a request escalate 👏</Empty>}</Section>
    </div>
    {cm.length > 0 && <Section title="Promises"><CommitTable list={cm} /></Section>}
  </>;
}
