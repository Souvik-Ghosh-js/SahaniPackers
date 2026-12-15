'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { Target, AlarmClock, IndianRupee, Trophy, Download, Plus, Search, Phone, ClipboardList, Check, Pencil, Clock, SearchX } from 'lucide-react';
import { LEAD_STATUSES } from '../lib/logic.js';
import { useStore, useTitle } from '../lib/store.jsx';
import { F, downloadCsv } from '../lib/format.js';
import { Section, Seg, Kpi, Pill, Person, Empty, StagePill } from '../components/ui.jsx';
import * as D from '../components/dialogs.jsx';

const tone = s => ({ New: 'blue', Contacted: 'grey', 'Survey Scheduled': 'violet', Quoted: 'amber', Won: 'green', Lost: 'red' }[s]);

export function Leads() {
  useTitle('Leads');
  const { L, open } = useStore();
  const router = useRouter(); const nav = h => router.push(h);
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
    {l.status === 'Survey Scheduled' && l.surveyAt && <small>Survey {F.smart(l.surveyAt)}</small>}
    {l.status === 'Lost' && <small>{l.lostReason}</small>}
    {l.status === 'Won' && l.jobId && <small>Booked as {l.jobId}</small>}
    <div className="lfoot"><span className={od ? 'od' : ''}>{!['Won', 'Lost'].includes(l.status) && l.followUpAt ? <>{od && <AlarmClock size={11} style={{ verticalAlign: -1, marginRight: 3 }} />}{F.rel(l.followUpAt)}</> : l.source}</span>{l.quote && <b className="num" style={{ fontSize: 12 }}>{F.moneyK(l.quote.total)}</b>}</div>
  </div>; };
  return <>
    <div className="page-head"><div><h2>Leads & quotes</h2><p>From first call to confirmed booking.</p></div>
      <div className="row gap"><button className="btn" onClick={() => downloadCsv('leads.csv', [['ID', 'Name', 'Phone', 'Type', 'From', 'To', 'Source', 'Status', 'Assigned', 'Created', 'Follow-up', 'Quote', 'Lost reason'], ...leads.map(l => [l.id, l.name, l.phone, l.type, l.fromArea, l.to, l.source, l.status, L.name(l.assignedTo), F.dt(l.createdAt), F.dt(l.followUpAt), l.quote?.total || '', l.lostReason])])}><Download size={15} />Export</button><button className="btn primary" onClick={() => open(<D.LeadDialog />)}><Plus size={15} />New lead</button></div></div>
    <div className="kpis">
      <Kpi label="Open leads" value={openL.length} sub={`${L.d.leads.filter(l => l.status === 'New').length} not yet contacted`} icon={Target} />
      <Kpi label="Follow-ups overdue" value={overdue.length} tone={overdue.length ? 'red' : ''} icon={AlarmClock} />
      <Kpi label="Quoted pipeline" value={F.moneyK(pipeline)} sub={`${L.d.leads.filter(l => l.status === 'Quoted').length} awaiting decision`} icon={IndianRupee} />
      <Kpi label="Win rate" value={F.pct(won + lost ? won / (won + lost) : null)} sub={`${won} won · ${lost} lost`} icon={Trophy} />
    </div>
    <div className="card">
      <div className="toolbar"><Seg value={view} onChange={setView} options={[['board', 'Board'], ['list', 'List']]} /><span className="spacer" /><div className="search-box"><Search size={14} /><input type="search" placeholder="Search leads" value={q} onChange={e => setQ(e.target.value)} /></div></div>
      {view === 'board' ? <div className="board">{LEAD_STATUSES.map(s => { const ls = leads.filter(l => l.status === s).sort((a, b) => (a.followUpAt || Infinity) - (b.followUpAt || Infinity)); return <div key={s} className="col"><div className="col-h"><span>{s}</span><span className="count">{ls.length}</span></div>{ls.map(l => <Card key={l.id} l={l} />)}</div>; })}</div>
        : <div className="table-wrap"><table className="tbl"><thead><tr><th>Lead</th><th>Move</th><th>Source</th><th>Status</th><th>Owner</th><th>Follow-up</th><th className="r">Quote</th></tr></thead><tbody>
          {leads.sort((a, b) => b.createdAt - a.createdAt).map(l => <tr key={l.id} className="click" onClick={() => nav('/lead/' + l.id)}><td><b>{l.name}</b><span className="sub num">{l.phone}</span></td><td>{l.type} · {l.fromArea} → {l.to}<span className="sub">{F.day(l.moveAt)}</span></td><td>{l.source}</td><td><Pill dot tone={tone(l.status)}>{l.status}</Pill></td><td>{L.name(l.assignedTo)}</td><td className={l.followUpAt && l.followUpAt <= now && !['Won', 'Lost'].includes(l.status) ? 'red-t' : ''}>{l.followUpAt && !['Won', 'Lost'].includes(l.status) ? F.rel(l.followUpAt) : '—'}</td><td className="r num">{l.quote ? F.money(l.quote.total) : '—'}</td></tr>)}
        </tbody></table></div>}
    </div>
  </>;
}

export function LeadDetail() {
  const { id } = useParams();
  const { L, open, act } = useStore();
  const l = L.lead(id);
  useTitle(l ? `Lead · ${l.name}` : 'Lead');
  if (!l) return <div className="card"><Empty icon={SearchX}>Lead not found.</Empty></div>;
  const now = L.now(), closed = ['Won', 'Lost'].includes(l.status);
  const od = l.followUpAt && l.followUpAt <= now && !closed;
  const job = l.jobId && L.job(l.jobId);
  return <>
    <div className="card">
      <div className="job-head">
        <div><h2>{l.name} <Pill dot tone={tone(l.status)}>{l.status}</Pill></h2><div className="meta"><span className="num">{l.phone}</span><span>{l.type} · {l.fromArea} → {l.to}</span><span className="faint">via {l.source} · {l.id}</span></div></div>
        <div className="actions jd-actions">
          <button className="btn ghost" onClick={() => open(<D.LeadDialog id={l.id} />)}><Pencil size={14} />Edit</button>
          {l.status === 'Lost' && <button className="btn" onClick={() => act('setLeadStatus', { id: l.id, status: 'Contacted', reason: 'Re-opened' }, 'Lead re-opened')}>Re-open</button>}
          {!closed && <button className="btn" onClick={() => open(<D.LeadCallDialog id={l.id} />)}><Phone size={14} />Log call</button>}
          {!closed && <button className="btn primary" disabled={!l.quote} data-tip={l.quote ? '' : 'Create a quote first'} onClick={() => open(<D.ConvertDialog id={l.id} />)}><Check size={14} />Won: create booking</button>}
        </div>
      </div>
      {!closed && <div className="actions px pb" style={{ paddingTop: 8 }}>
        <button className="btn sm ghost" onClick={() => open(<D.SurveyDialog id={l.id} />)}><ClipboardList size={14} />Schedule survey</button>
        <button className="btn sm ghost" onClick={() => open(<D.QuoteDialog id={l.id} />)}><IndianRupee size={14} />{l.quote ? 'Revise quote' : 'Create quote'}</button>
        <button className="btn sm ghost" onClick={() => open(<D.LostDialog id={l.id} />)}>Mark lost</button>
      </div>}
      {od && <div className="callout red in-card"><AlarmClock size={15} /><div>Follow-up was due {F.rel(l.followUpAt)}. Call now.</div></div>}
      {!closed && !od && l.followUpAt && <div className="callout in-card"><Clock size={15} /><div>Next follow-up {F.smart(l.followUpAt)} ({F.rel(l.followUpAt)})</div></div>}
    </div>
    <div className="grid2">
      <div className="stack">
        <Section title="Details">
          <dl className="kv">
            <dt>Phone</dt><dd className="num">{l.phone}</dd>
            <dt>Move type</dt><dd>{l.type}</dd>
            <dt>Route</dt><dd>{l.fromArea} → {l.to} · ~{l.distanceKm} km</dd>
            <dt>Preferred date</dt><dd>{F.day(l.moveAt)}</dd>
            <dt>Assigned to</dt><dd><Person id={l.assignedTo} /></dd>
            <dt>Created</dt><dd>{F.smart(l.createdAt)}</dd>
            {l.surveyAt && <><dt>Survey</dt><dd>{F.smart(l.surveyAt)} with {L.name(l.surveyBy)}</dd></>}
            {l.lostReason && <><dt>Lost reason</dt><dd>{l.lostReason}</dd></>}
            {job && <><dt>Booking</dt><dd><Link className="link" href={'/job/' + job.id}>{job.id}</Link> <StagePill s={job.status} /></dd></>}
            {l.notes && <><dt>Notes</dt><dd>{l.notes}</dd></>}
          </dl>
        </Section>
        {l.quote && <Section title="Quote" sub={l.quote.sentAt ? 'sent ' + F.smart(l.quote.sentAt) : 'draft'}><div className="p"><D.QuoteTable q={l.quote} /></div></Section>}
      </div>
      <Section title="Activity">
        <div className="timeline">{[...l.log].sort((a, b) => b.at - a.at).map((e, i) => <div key={i} className="tl"><span className="tdot" /><div>{e.text}<small>{F.smart(e.at)} · {L.name(e.by)}</small></div></div>)}</div>
      </Section>
    </div>
  </>;
}
