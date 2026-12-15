import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DAY, MIN } from '@shared/logic.js';
import { useStore, useTitle } from '../lib/store.jsx';
import { F, downloadCsv } from '../lib/format.js';
import { Section, Seg, Kpi, Person, Score, Pill, Empty } from '../components/ui.jsx';
import { TicketList, CommitTable, PingTable } from '../components/tables.jsx';
import * as D from '../components/dialogs.jsx';

const isMgmt = me => ['owner', 'ops'].includes(me.role);

/* ================= TICKETS / ESCALATIONS ================= */
export function Tickets() {
  const { L, me, open } = useStore();
  const mgmt = isMgmt(me);
  useTitle(mgmt ? 'Escalations & Callbacks' : 'My Tickets');
  const [sp, setSp] = useSearchParams();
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
  return <>
    {mgmt && <div className="kpis">
      <Kpi label="Open requests" value={L.d.tickets.filter(t => t.status !== 'Resolved').length} sub={`${L.d.tickets.filter(t => t.status === 'Open').length} not yet acknowledged`} icon="🔔" />
      <Kpi label="Overdue right now" value={L.d.tickets.filter(t => L.ticketOverdue(t)).length} tone={L.d.tickets.some(t => L.ticketOverdue(t)) ? 'red' : ''} icon="⏰" />
      <Kpi label="Auto-escalations today" value={escToday} sub="each one = someone didn't respond in time" icon="⚠" />
      <Kpi label="Answered by first person, on time (30d)" value={F.pct(t30.length ? onTime / t30.length : null)} sub={`avg time to acknowledge ${F.mins(avgAck)}`} icon="⏱" />
    </div>}
    <div className="info">⛓ <b>Escalation chain:</b> Move Captain ({S.ticketSlaMin} min) → Ops Manager {L.name(S.opsId)} ({S.ticketSlaMin} min) → {S.ownerAvailable ? 'Owner' : `Owner's delegate ${L.name(S.delegateId)}`}. Nobody has to remember to follow up. Use <b>⏩ +15 min</b> in the demo bar to watch it happen.</div>
    <Section title={<>Requests <span className="count">{shown.length}</span></>} actions={<><button className="btn sm" onClick={() => downloadCsv('tickets.csv', [['ID', 'Type', 'Subject', 'Customer', 'Job', 'Created', 'Status', 'Level', 'Assigned', 'Escalations', 'Acknowledged', 'On time', 'Resolved'], ...shown.map(t => [t.id, t.type, t.subject, L.name(t.customerId), t.jobId, F.dt(t.createdAt), t.status, t.level, L.name(t.assignedTo), t.escalations.length, F.dt(t.ackAt), t.ackOnTime ? 'yes' : 'no', F.dt(t.resolvedAt)])])}>⬇ CSV</button><button className="btn sm primary" onClick={() => open(<D.RaiseTicketDialog />)}>+ Raise ticket</button></>}>
      <div className="filters">
        <Seg value={f} onChange={setF} options={[['open', `Open (${cnt('open')})`], ['overdue', `Overdue (${cnt('overdue')})`], ['ack', `Acknowledged (${cnt('ack')})`], ['resolved', `Resolved (${cnt('resolved')})`], ['all', 'All']]} />
        {mgmt && <Seg value={scope} onChange={setScope} options={[['all', 'Everyone'], ['mine', 'Assigned to me'], ['l3', 'Owner level']]} />}
        <span className="spacer" /><input type="search" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <TicketList list={shown.slice(0, 150)} empty={f === 'open' ? 'No open requests 🎉' : 'Nothing here.'} />
    </Section>
  </>;
}

/* ================= PROMISE TRACKER ================= */
export function Commitments() {
  const { L, me, open } = useStore();
  const mgmt = isMgmt(me);
  useTitle(mgmt ? 'Promise Tracker' : 'My Promises');
  const [f, setF] = useState('open');
  const [who, setWho] = useState(mgmt ? '' : me.id);
  const st = c => L.commitState(c);
  let list = L.d.commitments.filter(c => !who || c.byId === who);
  const byF = { open: c => c.status === 'Open', overdue: c => st(c) === 'Overdue', kept: c => st(c) === 'Kept', late: c => st(c) === 'Kept late', broken: c => st(c) === 'Broken', all: () => true };
  const cnt = k => list.filter(byF[k]).length;
  const shown = list.filter(byF[f]).sort((a, b) => f === 'open' || f === 'overdue' ? a.dueAt - b.dueAt : b.dueAt - a.dueAt);
  const people = L.staff(['owner', 'ops', 'sup']).map(u => ({ u, s: L.staffStats(u.id).commits })).filter(x => x.s.total);
  return <>
    <div className="info">🤝 Every promise made to a customer (on the phone, at the door, on WhatsApp) is logged with a deadline. The customer sees it in their app too. When a promise goes overdue, the person who made it, the Ops Manager and the Owner are alerted.</div>
    {mgmt && <Section title="Promise record by person (last 6 months)">
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Person</th><th className="c">Open</th><th className="c">Overdue</th><th className="c">Kept on time</th><th className="c">Kept late</th><th className="c">Broken</th><th className="c">On-time rate</th></tr></thead><tbody>
        {people.sort((a, b) => (a.s.rate ?? 1) - (b.s.rate ?? 1)).map(({ u, s }) => <tr key={u.id} className="click" onClick={() => setWho(who === u.id ? '' : u.id)} style={who === u.id ? { background: 'var(--brand-l)' } : undefined}><td><Person id={u.id} /></td><td className="c">{s.open}</td><td className="c">{s.overdue ? <b className="red-t">{s.overdue}</b> : 0}</td><td className="c">{s.kept}</td><td className="c">{s.late}</td><td className="c">{s.broken ? <b className="red-t">{s.broken}</b> : 0}</td><td className="c"><Score s={s.rate === null ? null : Math.round(s.rate * 100)} /></td></tr>)}
      </tbody></table></div>
      <p className="small muted pad-x" style={{ paddingTop: 10 }}>Click a person to filter the list below.</p>
    </Section>}
    <Section title={<>Promises {who && mgmt ? `by ${L.name(who)}` : ''} <span className="count">{shown.length}</span></>} actions={<>{who && mgmt && <button className="btn sm ghost" onClick={() => setWho('')}>Show everyone</button>}<button className="btn sm primary" onClick={() => open(<D.CommitDialog />)}>+ Log promise</button></>}>
      <div className="filters"><Seg value={f} onChange={setF} options={[['open', `Open (${cnt('open')})`], ['overdue', `Overdue (${cnt('overdue')})`], ['kept', `Kept (${cnt('kept')})`], ['late', `Kept late (${cnt('late')})`], ['broken', `Broken (${cnt('broken')})`], ['all', 'All']]} /></div>
      <CommitTable list={shown.slice(0, 150)} empty="Nothing here." />
    </Section>
  </>;
}

/* ================= PINGS & CALLS ================= */
export function Pings() {
  const { L, me, open } = useStore();
  useTitle(me.role === 'crew' ? 'My Pings' : 'Crew Pings & Calls');
  const [f, setF] = useState('today');
  const now = L.now(), S = L.d.settings;
  if (me.role === 'crew') {
    const mine = L.d.pings.filter(p => p.toId === me.id).sort((a, b) => (!!a.ackAt - !!b.ackAt) || b.createdAt - a.createdAt);
    return <Section title="Messages to me" count={mine.length}><div className="info" style={{ margin: '14px 18px' }}>Acknowledge every ping within {S.pingSlaMin} minutes. Missed pings are shown to your captain and the owner.</div><PingTable list={mine.slice(0, 60)} /></Section>;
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
    <div className="kpis">
      <Kpi label="Waiting for acknowledgement" value={all.filter(p => p.status === 'Pending').length} icon="⏳" />
      <Kpi label="Missed today" value={all.filter(p => p.status === 'Missed' && L.isToday(p.createdAt)).length} tone={all.some(p => p.status === 'Missed' && L.isToday(p.createdAt) && !p.ackAt) ? 'red' : ''} icon="📵" />
      <Kpi label="Answered on time (30d)" value={F.pct(p30.length ? ok30.length / p30.length : null)} sub={`${ok30.length} of ${p30.length} pings`} icon="✅" />
      <Kpi label="Avg response (30d)" value={F.mins(ok30.length ? ok30.reduce((s, p) => s + (p.ackAt - p.createdAt), 0) / ok30.length / MIN : null)} icon="⏱" />
    </div>
    <div className="info">📣 Calling a crew member and getting no answer automatically sends them a ping. They must tap <b>Acknowledge</b> within {S.pingSlaMin} min, or it is marked missed and their captain is alerted.</div>
    <Section title="Pings" actions={<button className="btn sm primary" onClick={() => open(<D.PingDialog />)}>📣 New ping</button>}>
      <div className="filters"><Seg value={f} onChange={setF} options={[['today', 'Today'], ['pending', `Pending (${all.filter(byF.pending).length})`], ['missed', 'Missed'], ['all', 'All']]} /></div>
      <PingTable list={shown.slice(0, 100)} />
    </Section>
    <div className="grid2">
      <Section title="Who answers: response by person (30 days)">
        {crew.length ? <div className="table-wrap"><table className="tbl"><thead><tr><th>Person</th><th className="c">Answered on time</th><th className="c">Avg</th><th>Last missed</th><th className="c">Score</th><th /></tr></thead><tbody>
          {crew.map(x => <tr key={x.u.id}><td><Person id={x.u.id} sub={x.u.skill || 'Captain'} /></td><td className="c">{x.rate < 0.75 ? <b className="red-t">{F.pct(x.rate)}</b> : F.pct(x.rate)}<small className="block muted">{x.ok}/{x.n}</small></td><td className="c">{F.mins(x.avg)}</td><td className="small">{x.lastMiss ? F.rel(x.lastMiss.createdAt) : '—'}</td><td className="c"><Score s={x.score} /></td><td className="r"><button className="btn sm ghost" onClick={() => open(<D.PingDialog toId={x.u.id} />)}>📣</button></td></tr>)}
        </tbody></table></div> : <Empty>No data</Empty>}
      </Section>
      <Section title="Call log">
        {calls.length ? <div className="table-wrap"><table className="tbl"><tbody>{calls.map(c => <tr key={c.id}><td>{L.name(c.fromId)} → <b>{L.name(c.toId)}</b><small className="block muted">{F.smart(c.at)}{c.jobId ? ' · ' + c.jobId : ''}{c.note ? ' · ' + c.note : ''}</small></td><td className="r">{c.outcome === 'Answered' ? <Pill tone="green">Answered</Pill> : <Pill tone="red">No answer</Pill>}</td></tr>)}</tbody></table></div> : <Empty icon="📞">No calls logged yet. Use any 📞 button.</Empty>}
      </Section>
    </div>
  </>;
}
