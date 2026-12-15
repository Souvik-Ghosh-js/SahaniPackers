'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Phone, PhoneCall, AlertTriangle, Truck, Receipt, Check, Star, Handshake, UserRound, KeyRound, Search, CornerDownRight, Info, Clock, PackageX, Hammer, IndianRupee } from 'lucide-react';
import { CHECKS, CHECK_LABEL, STAGES } from '../lib/logic.js';
import { useStore, useTitle } from '../lib/store.jsx';
import { F } from '../lib/format.js';
import { Section, Stepper, Avatar, Pill, StagePill, Progress, Empty, Kpi, Stars, CommitPill, Seg } from '../components/ui.jsx';
import { TicketList } from '../components/tables.jsx';
import * as D from '../components/dialogs.jsx';

function useMyJob() { const { L, me } = useStore(); return L.job(me.jobId); }
const Counts = ({ j, highlight = true }) => { const { L } = useStore(); const c = L.items(j); return <div className="counts">{CHECKS.map(k => <div key={k} className={highlight && L.activeCheck(j).includes(k) ? 'cur' : ''}><div className="lbl">{CHECK_LABEL[k]}</div><b>{c[k]}</b><span className="of">/{c.active}</span><Progress done={c[k]} total={c.active} /></div>)}</div>; };
const Money3 = ({ j }) => { const { L } = useStore(); const bal = L.balance(j); return <div className="kpis k3 flat" style={{ border: 0, borderRadius: 0, borderBottom: '1px solid var(--line-2)', margin: 0 }}><Kpi label="Total" value={F.money(j.amount)} /><Kpi label="Paid" value={F.money(L.paid(j))} /><Kpi label="Balance" value={F.money(bal)} tone={bal ? 'amber' : ''} /></div>; };

export function CustHome() {
  useTitle('Track my move');
  const { L, me, open, act } = useStore();
  const j = useMyJob();
  const [msg, setMsg] = useState('');
  if (!j) return <Empty>Booking not found.</Empty>;
  const c = L.items(j), cap = j.captainId && L.user(j.captainId), v = L.vehicle(j.vehicleId);
  const tickets = L.d.tickets.filter(t => t.customerId === me.id && t.status !== 'Resolved');
  const promises = L.d.commitments.filter(x => x.jobId === j.id).sort((a, b) => (a.status === 'Open' ? 0 : 1) - (b.status === 'Open' ? 0 : 1) || a.dueAt - b.dueAt);
  const updates = [...j.notes.filter(n => n.customerVisible).map(n => ({ at: n.at, by: n.by, text: n.text })), ...j.timeline.filter(t => /Booking confirmed|Captain|Packing started|packed|Loaded|departed|Unloaded|Delivery|closed|Rescheduled|Handover accepted/i.test(t.text)).map(t => ({ at: t.at, by: t.by, text: t.text }))].sort((a, b) => b.at - a.at).slice(0, 14);
  const bal = L.balance(j);
  const send = async e => { e.preventDefault(); const r = await act('addNote', { jobId: j.id, text: msg }, 'Message sent to your captain and the office'); if (!r.error) setMsg(''); };
  return <>
    <div className="track">
      <div className="track-head"><div><h2>Hi {me.name.split(' ')[0]}, here's your move</h2><div className="muted small" style={{ marginTop: 4 }}>{j.id} · {j.type} · {j.from.area} → {j.to.area} · {F.day(j.moveAt)}, {F.time(j.moveAt)}</div></div><StagePill s={j.status} /></div>
      <Stepper job={j} />
    </div>
    {j.status === 'Unloaded' && <div className="banner amber">
      <div className="b-main"><span className="b-ic"><KeyRound size={17} /></span><div><b>Your items are unloaded. Please check them.</b><p className="quote">Tick every item in <Link className="link" href="/items">My items</Link> ({c.delivered}/{c.active} done). Share the OTP with your captain only after checking.</p>
        <div className="row gap wrap" style={{ marginTop: 8 }}><Link className="btn primary" href="/items">Check my items</Link>{c.delivered >= c.active && <button className="btn primary" onClick={() => act('customerConfirm', { jobId: j.id }, 'Delivery confirmed. Thank you!')}><Check size={15} />Confirm delivery</button>}</div></div></div>
      <div className="r"><div className="lbl-s">Delivery OTP</div><div className="otp">{j.deliveryOtp}</div></div>
    </div>}
    <div className="grid2">
      <div className="stack">
        <Section title="Your move captain" sub="one contact, start to finish">
          {cap ? <div className="profile"><Avatar id={cap.id} size="lg" /><div><h2>{cap.name}</h2><div className="muted small num">{cap.phone}</div>
            {j.handover && !j.handover.acceptedAt && <div className="small amber-t" style={{ marginTop: 4 }}>Handover to {L.name(j.handover.toId)} in progress. {cap.name} stays responsible until it's accepted.</div>}</div>
            <div className="row gap wrap"><button className="btn primary" onClick={() => open(<D.CallDialog toId={cap.id} jobId={j.id} />)}><Phone size={14} />Call</button><button className="btn" onClick={() => open(<D.RaiseTicketDialog jobId={j.id} type="Callback" />)}>Request callback</button></div></div>
            : <Empty icon={UserRound}>Your captain will be assigned soon.</Empty>}
          <div className="px pb"><div className="hint"><Info size={14} /><span>No reply in {L.d.settings.ticketSlaMin} min? Your request moves to the Ops Manager ({L.name(L.d.settings.opsId)}), then the Owner.</span></div></div>
        </Section>
        <Section title="Your items" actions={<Link className="btn sm ghost" href="/items">See all {c.total}</Link>}>
          <Counts j={j} />
          {c.missing > 0 && <div className="callout red in-card"><AlertTriangle size={15} /><div>{c.missing} item(s) reported missing. We're on it. See <Link className="link" href="/help">Help</Link>.</div></div>}
        </Section>
        {tickets.length > 0 && <Section title="Your open requests" count={tickets.length}><TicketList list={tickets} /></Section>}
        <Section title="Promises to you" count={promises.length}>{promises.length ? <div className="list">{promises.map(p => <div key={p.id} className="li"><div className="li-main"><div className="li-title">{p.text}</div><div className="li-sub">{L.name(p.byId)} ({L.roleOf(p.byId)}) · due {F.smart(p.dueAt)}</div></div><CommitPill c={p} /></div>)}</div> : <Empty icon={Handshake}>Anything our team promises you appears here with a deadline.</Empty>}</Section>
      </div>
      <div className="stack">
        <Section title="Updates">
          <form className="composer note-form" onSubmit={send}><textarea value={msg} onChange={e => setMsg(e.target.value)} placeholder="Message your team" /><button className="btn primary">Send</button></form>
          <div className="timeline">{updates.map((u, i) => <div key={i} className="tl"><span className={`tdot ${u.by?.startsWith('CU-') ? 'cus' : ''}`} /><div>{u.text}<small>{F.smart(u.at)} · {L.name(u.by)}</small></div></div>)}</div>
        </Section>
        <Section title="Team & vehicle"><div className="list">
          {j.crewIds.map(u => <div key={u} className="li"><span className="person"><Avatar id={u} size="sm" /><span><b>{L.name(u)}</b><small>{L.user(u)?.skill}</small></span></span></div>)}
          <div className="li"><span className="li-ic"><Truck size={15} /></span><div className="li-main"><div className="li-title">{v ? v.number : 'Vehicle to be assigned'}</div>{v && <div className="li-sub">{v.type}</div>}</div></div>
          {!j.crewIds.length && <div className="li faint small">Crew will be assigned before your move date.</div>}
        </div></Section>
        <Section title="Payment" actions={<Link className="btn sm ghost" href="/payments">Details</Link>}>
          <Money3 j={j} />
          {bal > 0 && <div className="p"><button className="btn primary" onClick={() => open(<D.PaymentDialog jobId={j.id} />)}>Pay online</button></div>}
        </Section>
      </div>
    </div>
  </>;
}

export function CustItems() {
  useTitle('My items');
  const { L, act, open } = useStore();
  const j = useMyJob();
  const [f, setF] = useState('all');
  const [q, setQ] = useState('');
  if (!j) return null;
  const c = L.items(j), verify = j.status === 'Unloaded';
  const rows = j.items.filter(i => f === 'all' || (f === 'pending' ? i.status !== 'missing' && !i.chk.deliveredAt : i.status !== 'ok')).filter(i => !q || (i.tag + i.name + i.room).toLowerCase().includes(q.toLowerCase()));
  return <Section title="Every item in your move" count={c.total} actions={verify && <>{c.delivered < c.active && <button className="btn sm" onClick={() => open(<D.ConfirmDialog title="Mark all remaining items as received?" msg="Only do this if you have checked every item." yes="Yes, all received" onYes={() => act('scanAll', { jobId: j.id, check: 'delivered' }, 'All marked received')} />)}>Mark all received</button>}<button className="btn sm primary" disabled={c.delivered < c.active} onClick={() => act('customerConfirm', { jobId: j.id }, 'Delivery confirmed. Thank you!')}><Check size={14} />Confirm delivery ({c.delivered}/{c.active})</button></>}>
    {verify && <div className="callout blue in-card" style={{ marginTop: 16 }}><Info size={15} /><div>Tick each item as you receive it. Something missing or damaged? Tap <b>Report</b>: the owner is alerted immediately.</div></div>}
    <Counts j={j} highlight={false} />
    <div className="toolbar"><Seg value={f} onChange={setF} options={[['all', 'All'], ['pending', 'Not received'], ['issues', <>Issues <span className="n">{c.missing + c.damaged}</span></>]]} /><span className="spacer" /><div className="search-box"><Search size={14} /><input type="search" placeholder="Search" value={q} onChange={e => setQ(e.target.value)} /></div></div>
    <div className="table-wrap"><table className="tbl"><thead><tr><th>Tag</th><th>Item</th><th>Room</th>{CHECKS.slice(0, 3).map(k => <th key={k} className="c">{CHECK_LABEL[k]}</th>)}<th className="c">Received</th><th /></tr></thead><tbody>
      {rows.map(it => <tr key={it.id} className={it.status === 'missing' ? 'alert' : ''}><td><span className="tag">{it.tag}</span></td><td><span className="row gap-sm wrap"><b>{it.name}</b>{it.fragile && <Pill tone="amber">Fragile</Pill>}{it.status !== 'ok' && <Pill dot tone={it.status === 'missing' ? 'red' : 'amber'}>{it.status === 'missing' ? 'Missing' : 'Damaged'}</Pill>}</span></td><td className="small muted">{it.room}</td>
        {CHECKS.slice(0, 3).map(k => <td key={k} className="c">{it.chk[k + 'At'] ? <span className="ck on dis" data-tip={F.smart(it.chk[k + 'At'])}><Check size={13} strokeWidth={3} /></span> : <span className="ck dis" />}</td>)}
        <td className="c">{verify && it.status !== 'missing' ? <button className={`ck active ${it.chk.deliveredAt ? 'on' : ''}`} aria-label={`Received ${it.tag}`} onClick={() => act('scanItem', { jobId: j.id, itemId: it.id, check: 'delivered', on: !it.chk.deliveredAt })}><Check size={13} strokeWidth={3} /></button> : it.chk.deliveredAt ? <span className="ck on dis"><Check size={13} strokeWidth={3} /></span> : <span className="ck dis" />}</td>
        <td className="r">{STAGES.indexOf(j.status) >= 4 && it.status === 'ok' && <button className="btn sm ghost" onClick={() => open(<D.MarkItemDialog jobId={j.id} itemId={it.id} />)}>Report</button>}</td></tr>)}
    </tbody></table></div>
  </Section>;
}

export function CustHelp() {
  useTitle('Help & callbacks');
  const { L, me, open } = useStore();
  const j = useMyJob();
  const mine = L.d.tickets.filter(t => t.customerId === me.id).sort((a, b) => (a.status === 'Resolved') - (b.status === 'Resolved') || b.createdAt - a.createdAt);
  const S = L.d.settings;
  return <>
    <div className="grid2">
      <Section title="You will always get an answer">
        <div className="timeline">
          <div className="tl"><span className="tdot" /><div><b>Your captain: {L.name(j?.captainId) === '—' ? 'being assigned' : L.name(j?.captainId)}</b><small>Must acknowledge within {S.ticketSlaMin} minutes</small></div></div>
          <div className="tl"><span className="tdot" /><div><b>Ops manager: {L.name(S.opsId)}</b><small>Gets it automatically if the captain doesn't respond</small></div></div>
          <div className="tl"><span className="tdot sys" /><div><b>{S.ownerAvailable ? 'The owner' : `Owner's office: ${L.name(S.delegateId)}`}</b><small>Final level. You can follow every step below.</small></div></div>
        </div>
        <div className="row gap wrap px pb"><button className="btn primary" onClick={() => open(<D.RaiseTicketDialog jobId={j.id} type="Callback" />)}><PhoneCall size={14} />Request a callback</button><button className="btn" onClick={() => open(<D.RaiseTicketDialog jobId={j.id} type="Complaint" />)}>Raise an issue</button>{j?.captainId && <button className="btn ghost" onClick={() => open(<D.CallDialog toId={j.captainId} jobId={j.id} />)}>Call captain</button>}</div>
      </Section>
      <Section title="Quick help">
        <div className="list">
          {[['Delay', 'My truck is late', Clock], ['Missing item', 'Something is missing', PackageX], ['Damage', 'Something is damaged', Hammer], ['Billing', 'Question about my bill', IndianRupee]].map(([t, l, Ic]) => <div key={t} className="li"><span className="li-ic"><Ic size={15} /></span><div className="li-main"><div className="li-title">{l}</div></div><button className="btn sm" onClick={() => open(<D.RaiseTicketDialog jobId={j.id} type={t} />)}>Report</button></div>)}
        </div>
      </Section>
    </div>
    <Section title="My requests" count={mine.length}><TicketList list={mine} empty="No requests yet." /></Section>
  </>;
}

export function CustPayments() {
  useTitle('Payments');
  const { L, open } = useStore();
  const j = useMyJob();
  if (!j) return null;
  const bal = L.balance(j);
  return <div className="grid2">
    <Section title="Your quote" sub="every charge listed up front"><div className="p"><D.QuoteTable q={j.quote} /></div></Section>
    <Section title="Payments" actions={<><button className="btn sm" onClick={() => open(<D.InvoiceDialog jobId={j.id} />)}><Receipt size={14} />Invoice</button>{bal > 0 && <button className="btn sm primary" onClick={() => open(<D.PaymentDialog jobId={j.id} />)}>Pay online</button>}</>}>
      <Money3 j={j} />
      {j.payments.length ? <div className="table-wrap"><table className="tbl"><tbody>{j.payments.map(p => <tr key={p.id}><td className="nowrap">{F.dt(p.at)}</td><td>{p.mode}</td><td className="small faint">{p.ref}</td><td className="r num strong">{F.money(p.amount)}</td></tr>)}</tbody></table></div> : <Empty>No payments yet.</Empty>}
    </Section>
  </div>;
}

export function CustReview() {
  useTitle('Rate your move');
  const { L, act } = useStore();
  const j = useMyJob();
  const [r, setR] = useState(0);
  const [t, setT] = useState('');
  if (!j) return null;
  if (j.rating) return <Section title="Your review"><div className="p"><Stars r={j.rating} /><p style={{ margin: '8px 0' }}>“{j.review}”</p>{j.reviewReply && <p className="muted small row gap-sm start"><CornerDownRight size={13} style={{ marginTop: 2 }} /><span><b>Reply from Sahani Packers:</b> {j.reviewReply}</span></p>}<p className="faint small mt">Thank you for your feedback.</p></div></Section>;
  if (!['Delivered', 'Closed'].includes(j.status)) return <div className="card"><Empty icon={Star}>You can rate your move after delivery.</Empty></div>;
  return <Section title="How was your move?">
    <form className="p" onSubmit={e => { e.preventDefault(); act('submitReview', { jobId: j.id, rating: r, text: t }, 'Thank you for your review!'); }}>
      <div className="star-pick">{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} className={n <= r ? 'on' : ''} onClick={() => setR(n)} aria-label={`${n} stars`}><Star size={30} fill="currentColor" strokeWidth={0} /></button>)}</div>
      <label>Tell us more<textarea value={t} onChange={e => setT(e.target.value)} placeholder={`How was ${L.name(j.captainId)} and the team?`} /></label>
      <button className="btn primary" disabled={!r}>Submit review</button>
    </form>
  </Section>;
}
