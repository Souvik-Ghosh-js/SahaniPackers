import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LEAD_STATUSES } from '@shared/logic.js';
import { useStore, useTitle } from '../lib/store.jsx';
import { F, downloadCsv } from '../lib/format.js';
import { Section, Seg, Kpi, Pill, Person, Empty, StagePill } from '../components/ui.jsx';
import * as D from '../components/dialogs.jsx';

const tone = s => ({ New: 'blue', Contacted: 'grey', 'Survey Scheduled': 'violet', Quoted: 'amber', Won: 'green', Lost: 'red' }[s]);

export function Leads() {
  useTitle('Leads & Quotes');
  const { L, open } = useStore();
  const nav = useNavigate();
  const [view, setView] = useState('board');
  const [q, setQ] = useState('');
  const now = L.now();
  const leads = L.d.leads.filter(l => !q || [l.name, l.phone, l.fromArea, l.to, l.id, l.source].join(' ').toLowerCase().includes(q.toLowerCase()));
  const openL = L.d.leads.filter(l => !['Won', 'Lost'].includes(l.status));
  const overdue = openL.filter(l => l.followUpAt && l.followUpAt <= now);
  const pipeline = L.d.leads.filter(l => l.status === 'Quoted').reduce((s, l) => s + (l.quote?.total || 0), 0);
  const won = L.d.leads.filter(l => l.status === 'Won').length, lost = L.d.leads.filter(l => l.status === 'Lost').length;
  const Card = ({ l }) => { const od = l.followUpAt && l.followUpAt <= now && !['Won', 'Lost'].includes(l.status); return <div className="lcard" onClick={() => nav('/lead/' + l.id)}>
    <b>{l.name}</b><small>{l.type} · {l.fromArea} → {l.to}</small>
    <small>{l.source} · {L.name(l.assignedTo)}</small>
    {l.quote && <small>Quote <b>{F.money(l.quote.total)}</b></small>}
    {l.status === 'Survey Scheduled' && l.surveyAt && <small>📋 Survey {F.smart(l.surveyAt)}</small>}
    {l.status === 'Lost' && <small>✕ {l.lostReason}</small>}
    {l.status === 'Won' && l.jobId && <small>→ {l.jobId}</small>}
    {!['Won', 'Lost'].includes(l.status) && l.followUpAt && <small className={od ? 'od' : ''}>{od ? '⏰ Follow-up overdue ' : 'Follow-up '}{F.rel(l.followUpAt)}</small>}
  </div>; };
  return <>
    <div className="kpis">
      <Kpi label="Open leads" value={openL.length} sub={`${L.d.leads.filter(l => l.status === 'New').length} new, not yet contacted`} icon="🎯" />
      <Kpi label="Follow-ups overdue" value={overdue.length} tone={overdue.length ? 'red' : ''} icon="⏰" />
      <Kpi label="Quoted pipeline" value={F.moneyK(pipeline)} sub={`${L.d.leads.filter(l => l.status === 'Quoted').length} quotes awaiting decision`} icon="₹" />
      <Kpi label="Win rate" value={F.pct(won + lost ? won / (won + lost) : null)} sub={`${won} won · ${lost} lost`} icon="🏆" />
    </div>
    <Section title="Pipeline" actions={<><Seg value={view} onChange={setView} options={[['board', 'Board'], ['list', 'List']]} /><input type="search" placeholder="Search leads…" value={q} onChange={e => setQ(e.target.value)} style={{ width: 200 }} /><button className="btn sm" onClick={() => downloadCsv('leads.csv', [['ID', 'Name', 'Phone', 'Type', 'From', 'To', 'Source', 'Status', 'Assigned', 'Created', 'Follow-up', 'Quote', 'Lost reason'], ...leads.map(l => [l.id, l.name, l.phone, l.type, l.fromArea, l.to, l.source, l.status, L.name(l.assignedTo), F.dt(l.createdAt), F.dt(l.followUpAt), l.quote?.total || '', l.lostReason])])}>⬇ CSV</button><button className="btn sm primary" onClick={() => open(<D.LeadDialog />)}>+ New lead</button></>}>
      {view === 'board' ? <div className="pad"><div className="board">{LEAD_STATUSES.map(s => { const ls = leads.filter(l => l.status === s).sort((a, b) => (a.followUpAt || Infinity) - (b.followUpAt || Infinity)); return <div key={s} className="col"><div className="col-h"><span>{s}</span><span className="count">{ls.length}</span></div>{ls.map(l => <Card key={l.id} l={l} />)}</div>; })}</div></div>
        : <div className="table-wrap"><table className="tbl"><thead><tr><th>Lead</th><th>Move</th><th>Source</th><th>Status</th><th>Owner</th><th>Follow-up</th><th className="r">Quote</th></tr></thead><tbody>
          {leads.sort((a, b) => b.createdAt - a.createdAt).map(l => <tr key={l.id} className="click" onClick={() => nav('/lead/' + l.id)}><td><b>{l.name}</b><small className="block muted">{l.phone} · {l.id}</small></td><td>{l.type} · {l.fromArea} → {l.to}<small className="block muted">{F.day(l.moveAt)}</small></td><td>{l.source}</td><td><Pill tone={tone(l.status)}>{l.status}</Pill></td><td>{L.name(l.assignedTo)}</td><td className={l.followUpAt && l.followUpAt <= now && !['Won', 'Lost'].includes(l.status) ? 'red-t' : ''}>{l.followUpAt && !['Won', 'Lost'].includes(l.status) ? F.rel(l.followUpAt) : '—'}</td><td className="r">{l.quote ? F.money(l.quote.total) : '—'}</td></tr>)}
        </tbody></table></div>}
    </Section>
  </>;
}

export function LeadDetail() {
  const { id } = useParams();
  const { L, open, act } = useStore();
  const l = L.lead(id);
  useTitle(l ? `Lead · ${l.name}` : 'Lead');
  if (!l) return <div className="card pad"><Empty icon="🔍">Lead not found.</Empty></div>;
  const now = L.now(), closed = ['Won', 'Lost'].includes(l.status);
  const od = l.followUpAt && l.followUpAt <= now && !closed;
  const job = l.jobId && L.job(l.jobId);
  return <>
    <div className="card">
      <div className="jd-head">
        <div><h2>{l.name} <Pill tone={tone(l.status)}>{l.status}</Pill></h2><div className="muted">{l.phone} · {l.type} · {l.fromArea} → {l.to} · via {l.source} · {l.id}</div></div>
        <div className="jd-actions">
          {!closed && <button className="btn" onClick={() => open(<D.LeadCallDialog id={l.id} />)}>📞 Log call</button>}
          {!closed && <button className="btn" onClick={() => open(<D.SurveyDialog id={l.id} />)}>📋 Schedule survey</button>}
          {!closed && <button className="btn" onClick={() => open(<D.QuoteDialog id={l.id} />)}>₹ {l.quote ? 'Revise quote' : 'Create quote'}</button>}
          {!closed && <button className="btn primary" disabled={!l.quote} data-tip={l.quote ? '' : 'Create a quote first'} onClick={() => open(<D.ConvertDialog id={l.id} />)}>✓ Won: create booking</button>}
          {!closed && <button className="btn ghost" onClick={() => open(<D.LostDialog id={l.id} />)}>Mark lost</button>}
          {l.status === 'Lost' && <button className="btn" onClick={() => act('setLeadStatus', { id: l.id, status: 'Contacted', reason: 'Re-opened' }, 'Lead re-opened')}>Re-open</button>}
          <button className="btn ghost" onClick={() => open(<D.LeadDialog id={l.id} />)}>✎ Edit</button>
        </div>
      </div>
      {od && <div className="gate" style={{ background: 'var(--red-l)', color: 'var(--red)' }}>⏰ Follow-up was due {F.rel(l.followUpAt)}. Call now.</div>}
      {!closed && !od && l.followUpAt && <div className="gate ok">Next follow-up {F.smart(l.followUpAt)} ({F.rel(l.followUpAt)})</div>}
    </div>
    <div className="grid2">
      <div className="stack">
        <Section title="Details">
          <div className="kv">
            <div>Phone</div><div>{l.phone}</div>
            <div>Move type</div><div>{l.type}</div>
            <div>Route</div><div>{l.fromArea} → {l.to} · ~{l.distanceKm} km</div>
            <div>Preferred date</div><div>{F.day(l.moveAt)}</div>
            <div>Assigned to</div><div><Person id={l.assignedTo} /></div>
            <div>Created</div><div>{F.smart(l.createdAt)}</div>
            {l.surveyAt && <><div>Survey</div><div>{F.smart(l.surveyAt)} with {L.name(l.surveyBy)}</div></>}
            {l.lostReason && <><div>Lost reason</div><div>{l.lostReason}</div></>}
            {job && <><div>Booking</div><div><Link to={'/job/' + job.id}>{job.id}</Link> <StagePill s={job.status} /></div></>}
            {l.notes && <><div>Notes</div><div>{l.notes}</div></>}
          </div>
        </Section>
        {l.quote && <Section title={`Quote${l.quote.sentAt ? ' · sent ' + F.smart(l.quote.sentAt) : ' (draft)'}`}><div className="pad"><D.QuoteTable q={l.quote} /></div></Section>}
      </div>
      <Section title="Activity">
        <div className="timeline">{[...l.log].sort((a, b) => b.at - a.at).map((e, i) => <div key={i} className="tl"><span className="tdot" /><div>{e.text}<small>{F.smart(e.at)} · {L.name(e.by)}</small></div></div>)}</div>
      </Section>
    </div>
  </>;
}
