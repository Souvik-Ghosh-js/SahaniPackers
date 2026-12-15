'use client';
import { useEffect, useState } from 'react';
import { useQuery } from '../lib/nav.js';
import { BellRing, AlarmClock, AlertTriangle, Timer, Hourglass, PhoneOff, CheckCircle2, Download, Plus, Megaphone, Phone, Search, Info } from 'lucide-react';
import { DAY, MIN } from '../lib/logic.js';
import { useStore, useTitle } from '../lib/store.jsx';
import { F, downloadCsv } from '../lib/format.js';
import { Section, Seg, Kpi, Person, Score, Pill, Empty } from '../components/ui.jsx';
import { TicketList, CommitTable, PingTable } from '../components/tables.jsx';
import * as D from '../components/dialogs.jsx';

const isMgmt = me => ['owner', 'ops'].includes(me.role);
const N = ({ n }) => <span className="n">{n}</span>;

/* ================= TICKETS / ESCALATIONS ================= */
export function Tickets() {
  const { L, me, open } = useStore();
  const mgmt = isMgmt(me);
  useTitle(mgmt ? 'Escalations' : 'My tickets');
  const [sp, setSp] = useQuery();
  const [f, setF] = useState('open');
  const [scope, setScope] = useState(mgmt ? 'all' : 'mine');
  const [q, setQ] = useState('');
  useEffect(() => { const id = sp.get('open'); if (id && L.ticket(id)) { open(<D.TicketDialog id={id} />); setSp({}, { replace: true }); } }, [sp]); // eslint-disable-line
  const now = L.now(), S = L.d.settings;
  let list = L.d.tickets;
  if (scope === 'mine') list = list.filter(t => t.assignedTo === me.id || t.ackBy === me.id);
  if (scope === 'l3') list = list.filter(t => t.level === 3);
  const byF = { open: t => t.status !== 'Resolved', overdue: t => L.ticketOverdue(t), ack: t => t.status === 'Acknowledged', resolved: t => t.status === 'Resolved', all: () => true };
  const cnt = k => list.filter(byF[k]).length;
  const shown = list.filter(byF[f]).filter(t => !q || [t.id, t.subject, L.name(t.customerId), t.jobId, t.type].join(' ').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => f === 'resolved' || f === 'all' ? b.createdAt - a.createdAt : (b.status === 'Open') - (a.status === 'Open') || a.slaDueAt - b.slaDueAt);
  const t30 = L.d.tickets.filter(t => t.createdAt > now - 30 * DAY && t.ackAt);
  const onTime = t30.filter(t => t.ackOnTime && !t.escalations.some(e => !e.reopened)).length;
  const avgAck = t30.length ? t30.reduce((s, t) => s + (t.ackAt - t.createdAt), 0) / t30.length / MIN : null;
  const escToday = L.d.tickets.reduce((s, t) => s + t.escalations.filter(e => !e.reopened && L.isToday(e.at) && e.at <= now).length, 0);
  const csv = () => downloadCsv('tickets.csv', [['ID', 'Type', 'Subject', 'Customer', 'Job', 'Created', 'Status', 'Level', 'Assigned', 'Escalations', 'Acknowledged', 'On time', 'Resolved'], ...shown.map(t => [t.id, t.type, t.subject, L.name(t.customerId), t.jobId, F.dt(t.createdAt), t.status, t.level, L.name(t.assignedTo), t.escalations.length, F.dt(t.ackAt), t.ackOnTime ? 'yes' : 'no', F.dt(t.resolvedAt)])]);
  return <>
    <div className="page-head"><div><h2>{mgmt ? 'Escalations & callbacks' : 'My tickets'}</h2>
      <p>Captain ({S.ticketSlaMin} min) → Ops {L.name(S.opsId)} ({S.ticketSlaMin} min) → {S.ownerAvailable ? 'Owner' : `Delegate ${L.name(S.delegateId)}`}. Escalation is automatic.</p></div>
      <div className="row gap">{mgmt && <button className="btn" onClick={csv}><Download size={15} />Export</button>}<button className="btn primary" onClick={() => open(<D.RaiseTicketDialog />)}><Plus size={15} />Raise ticket</button></div></div>
    {mgmt && <div className="kpis">
      <Kpi label="Open requests" value={L.d.tickets.filter(t => t.status !== 'Resolved').length} sub={`${L.d.tickets.filter(t => t.status === 'Open').length} not acknowledged`} icon={BellRing} />
      <Kpi label="Overdue now" value={L.d.tickets.filter(t => L.ticketOverdue(t)).length} tone={L.d.tickets.some(t => L.ticketOverdue(t)) ? 'red' : ''} icon={AlarmClock} />
      <Kpi label="Escalations today" value={escToday} sub="someone didn't respond in time" icon={AlertTriangle} />
      <Kpi label="First-person on time (30d)" value={F.pct(t30.length ? onTime / t30.length : null)} sub={`avg acknowledge ${F.mins(avgAck)}`} icon={Timer} />
    </div>}
    <div className="card">
      <div className="toolbar">
        <Seg value={f} onChange={setF} options={[['open', <>Open <N n={cnt('open')} /></>], ['overdue', <>Overdue <N n={cnt('overdue')} /></>], ['ack', <>Acknowledged <N n={cnt('ack')} /></>], ['resolved', <>Resolved <N n={cnt('resolved')} /></>], ['all', 'All']]} />
        {mgmt && <Seg value={scope} onChange={setScope} options={[['all', 'Everyone'], ['mine', 'Mine'], ['l3', 'Owner level']]} />}
        <span className="spacer" /><div className="search-box"><Search size={14} /><input type="search" placeholder="Search" value={q} onChange={e => setQ(e.target.value)} /></div>
      </div>
      <TicketList list={shown.slice(0, 150)} empty={f === 'open' ? 'No open requests.' : 'Nothing here.'} />
    </div>
  </>;
}

/* ================= PROMISE TRACKER ================= */
export function Commitments() {
  const { L, me, open } = useStore();
  const mgmt = isMgmt(me);
  useTitle(mgmt ? 'Promises' : 'My promises');
  const [f, setF] = useState('open');
  const [who, setWho] = useState(mgmt ? '' : me.id);
  const st = c => L.commitState(c);
  let list = L.d.commitments.filter(c => !who || c.byId === who);
  const byF = { open: c => c.status === 'Open', overdue: c => st(c) === 'Overdue', kept: c => st(c) === 'Kept', late: c => st(c) === 'Kept late', broken: c => st(c) === 'Broken', all: () => true };
  const cnt = k => list.filter(byF[k]).length;
  const shown = list.filter(byF[f]).sort((a, b) => f === 'open' || f === 'overdue' ? a.dueAt - b.dueAt : b.dueAt - a.dueAt);
  const people = L.staff(['owner', 'ops', 'sup']).map(u => ({ u, s: L.staffStats(u.id).commits })).filter(x => x.s.total);
  return <>
    <div className="page-head"><div><h2>{mgmt ? 'Promise tracker' : 'My promises'}</h2><p>Every promise to a customer has a deadline. The customer sees it too, and overdue ones alert Ops and the Owner.</p></div>
      <button className="btn primary" onClick={() => open(<D.CommitDialog />)}><Plus size={15} />Log promise</button></div>
    {mgmt && <Section title="Record by person" sub="last 6 months · click to filter">
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Person</th><th className="r">Open</th><th className="r">Overdue</th><th className="r">Kept</th><th className="r">Late</th><th className="r">Broken</th><th className="r">On time</th></tr></thead><tbody>
        {people.sort((a, b) => (a.s.rate ?? 1) - (b.s.rate ?? 1)).map(({ u, s }) => <tr key={u.id} className="click" onClick={() => setWho(who === u.id ? '' : u.id)} style={who === u.id ? { background: 'var(--brand-50)' } : undefined}><td><Person id={u.id} /></td><td className="r num">{s.open}</td><td className="r num">{s.overdue ? <span className="red-t strong">{s.overdue}</span> : 0}</td><td className="r num">{s.kept}</td><td className="r num">{s.late}</td><td className="r num">{s.broken ? <span className="red-t strong">{s.broken}</span> : 0}</td><td className="r"><Score s={s.rate === null ? null : Math.round(s.rate * 100)} /></td></tr>)}
      </tbody></table></div>
    </Section>}
    <Section title={who && mgmt ? `Promises by ${L.name(who)}` : 'Promises'} count={shown.length} actions={who && mgmt ? <button className="btn sm ghost" onClick={() => setWho('')}>Show everyone</button> : null}>
      <div className="toolbar"><Seg value={f} onChange={setF} options={[['open', <>Open <N n={cnt('open')} /></>], ['overdue', <>Overdue <N n={cnt('overdue')} /></>], ['kept', <>Kept <N n={cnt('kept')} /></>], ['late', <>Late <N n={cnt('late')} /></>], ['broken', <>Broken <N n={cnt('broken')} /></>], ['all', 'All']]} /></div>
      <CommitTable list={shown.slice(0, 150)} empty="Nothing here." />
    </Section>
  </>;
}

/* ================= PINGS & CALLS ================= */
export function Pings() {
  const { L, me, open } = useStore();
  useTitle(me.role === 'crew' ? 'My pings' : 'Pings & calls');
  const [f, setF] = useState('today');
  const now = L.now(), S = L.d.settings;
  if (me.role === 'crew') {
    const mine = L.d.pings.filter(p => p.toId === me.id).sort((a, b) => (!!a.ackAt - !!b.ackAt) || b.createdAt - a.createdAt);
    return <Section title="Messages to me" count={mine.length} sub={`acknowledge within ${S.pingSlaMin} min`}><PingTable list={mine.slice(0, 60)} /></Section>;
  }
  const mgmt = isMgmt(me);
  const scope = p => mgmt || p.fromId === me.id || p.toId === me.id || L.job(p.jobId)?.captainId === me.id;
  const all = L.d.pings.filter(scope);
  const byF = { today: p => L.isToday(p.createdAt), pending: p => p.status === 'Pending', missed: p => p.status === 'Missed', all: () => true };
  const shown = all.filter(byF[f]).sort((a, b) => b.createdAt - a.createdAt);
  const p30 = all.filter(p => p.createdAt > now - 30 * DAY && p.status !== 'Pending');
  const ok30 = p30.filter(p => p.status === 'Acknowledged');
  const crew = L.staff(['crew', 'sup']).filter(u => u.active).map(u => { const ps = L.d.pings.filter(p => p.toId === u.id && p.createdAt > now - 30 * DAY && p.status !== 'Pending'); const ok = ps.filter(p => p.status === 'Acknowledged'); const lastMiss = ps.filter(p => p.status === 'Missed').sort((a, b) => b.createdAt - a.createdAt)[0]; return { u, n: ps.length, ok: ok.length, rate: ps.length ? ok.length / ps.length : null, avg: ok.length ? ok.reduce((s, p) => s + (p.ackAt - p.createdAt), 0) / ok.length / MIN : null, lastMiss, score: L.staffStats(u.id).score }; }).filter(x => x.n).sort((a, b) => a.rate - b.rate);
  const calls = (L.d.calls || []).slice().sort((a, b) => b.at - a.at).slice(0, 40);
  return <>
    <div className="page-head"><div><h2>Pings & calls</h2><p>An unanswered call auto-sends a ping. Not acknowledged in {S.pingSlaMin} min, it's marked missed and the captain is alerted.</p></div>
      <button className="btn primary" onClick={() => open(<D.PingDialog />)}><Megaphone size={15} />New ping</button></div>
    <div className="kpis">
      <Kpi label="Waiting" value={all.filter(p => p.status === 'Pending').length} icon={Hourglass} />
      <Kpi label="Missed today" value={all.filter(p => p.status === 'Missed' && L.isToday(p.createdAt)).length} tone={all.some(p => p.status === 'Missed' && L.isToday(p.createdAt) && !p.ackAt) ? 'red' : ''} icon={PhoneOff} />
      <Kpi label="On time (30d)" value={F.pct(p30.length ? ok30.length / p30.length : null)} sub={`${ok30.length} of ${p30.length} pings`} icon={CheckCircle2} />
      <Kpi label="Avg response (30d)" value={F.mins(ok30.length ? ok30.reduce((s, p) => s + (p.ackAt - p.createdAt), 0) / ok30.length / MIN : null)} icon={Timer} />
    </div>
    <div className="card">
      <div className="toolbar"><Seg value={f} onChange={setF} options={[['today', 'Today'], ['pending', <>Pending <N n={all.filter(byF.pending).length} /></>], ['missed', 'Missed'], ['all', 'All']]} /></div>
      <PingTable list={shown.slice(0, 100)} />
    </div>
    <div className="grid2">
      <Section title="Response by person" sub="30 days">
        {crew.length ? <div className="table-wrap"><table className="tbl"><thead><tr><th>Person</th><th className="r">On time</th><th className="r">Avg</th><th>Last missed</th><th className="r">Score</th><th /></tr></thead><tbody>
          {crew.map(x => <tr key={x.u.id}><td><Person id={x.u.id} sub={x.u.skill || 'Captain'} /></td><td className="r num">{x.rate < 0.75 ? <span className="red-t strong">{F.pct(x.rate)}</span> : F.pct(x.rate)}<span className="sub">{x.ok}/{x.n}</span></td><td className="r num">{F.mins(x.avg)}</td><td className="small muted">{x.lastMiss ? F.rel(x.lastMiss.createdAt) : '—'}</td><td className="r"><Score s={x.score} /></td><td className="r"><button className="btn sm icon ghost" onClick={() => open(<D.PingDialog toId={x.u.id} />)} data-tip="Ping" aria-label="Ping"><Megaphone size={14} /></button></td></tr>)}
        </tbody></table></div> : <Empty>No data</Empty>}
      </Section>
      <Section title="Call log">
        {calls.length ? <div className="table-wrap"><table className="tbl"><tbody>{calls.map(c => <tr key={c.id}><td>{L.name(c.fromId)} → <b>{L.name(c.toId)}</b><span className="sub">{F.smart(c.at)}{c.jobId ? ' · ' + c.jobId : ''}{c.note ? ' · ' + c.note : ''}</span></td><td className="r">{c.outcome === 'Answered' ? <Pill dot tone="green">Answered</Pill> : <Pill dot tone="red">No answer</Pill>}</td></tr>)}</tbody></table></div> : <Empty icon={Phone}>No calls logged yet.</Empty>}
      </Section>
    </div>
  </>;
}
