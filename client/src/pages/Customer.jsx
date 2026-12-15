import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CHECKS, CHECK_LABEL, STAGES } from '@shared/logic.js';
import { useStore, useTitle } from '../lib/store.jsx';
import { F } from '../lib/format.js';
import { Section, Stepper, Avatar, Pill, StagePill, Progress, Empty, Kpi, Stars, CommitPill, Seg } from '../components/ui.jsx';
import { TicketList } from '../components/tables.jsx';
import * as D from '../components/dialogs.jsx';

function useMyJob() { const { L, me } = useStore(); return L.job(me.jobId); }

export function CustHome() {
  useTitle('Track My Move');
  const { L, me, open, act } = useStore();
  const j = useMyJob();
  const [msg, setMsg] = useState('');
  if (!j) return <Empty>Booking not found.</Empty>;
  const c = L.items(j), cap = j.captainId && L.user(j.captainId), v = L.vehicle(j.vehicleId);
  const tickets = L.d.tickets.filter(t => t.customerId === me.id && t.status !== 'Resolved');
  const promises = L.d.commitments.filter(x => x.jobId === j.id).sort((a, b) => (a.status === 'Open' ? 0 : 1) - (b.status === 'Open' ? 0 : 1) || a.dueAt - b.dueAt);
  const updates = [...j.notes.filter(n => n.customerVisible).map(n => ({ at: n.at, by: n.by, text: n.text })), ...j.timeline.filter(t => /Booking confirmed|Captain|Packing started|packed|Loaded|departed|Unloaded|Delivery|closed|Rescheduled|Handover accepted/i.test(t.text)).map(t => ({ at: t.at, by: t.by, text: t.text }))].sort((a, b) => b.at - a.at).slice(0, 14);
  const bal = L.balance(j);
  const send = async e => { e.preventDefault(); const r = await act('addNote', { jobId: j.id, text: msg }, 'Message sent to your Move Captain & the office'); if (!r.error) setMsg(''); };
  return <>
    <div className="cust-hero">
      <div className="row wrap gap" style={{ justifyContent: 'space-between' }}><div><h2>Hi {me.name.split(' ')[0]}, here's your move</h2><div className="muted">Booking {j.id} · {j.type} · {j.from.area} → {j.to.area} · {F.day(j.moveAt)}, {F.time(j.moveAt)}</div></div><StagePill s={j.status} /></div>
      <Stepper job={j} />
    </div>
    {j.status === 'Unloaded' && <div className="card pad" style={{ borderColor: 'var(--brand)' }}>
      <div className="row wrap gap" style={{ justifyContent: 'space-between' }}><div><h2>Your items are unloaded. Please check them.</h2><p className="muted" style={{ margin: '4px 0' }}>Tick every item you've received in <Link to="/items">My Items</Link> ({c.delivered}/{c.active} done), or report anything missing. Only share this OTP with your captain once you've checked everything:</p></div>
        <div className="r"><div className="lbl">Delivery OTP</div><div className="otp">{j.deliveryOtp}</div></div></div>
      <div className="row gap wrap" style={{ marginTop: 10 }}><Link className="btn primary" to="/items">Check my items</Link>{c.delivered >= c.active && <button className="btn primary" onClick={() => act('customerConfirm', { jobId: j.id }, 'Delivery confirmed. Thank you!')}>✓ Confirm delivery</button>}</div>
    </div>}
    <div className="grid2">
      <div className="stack">
        <Section title="Your Move Captain: one point of contact, start to finish">
          {cap ? <div className="captain-card"><Avatar id={cap.id} size="lg" /><div className="info-t"><b style={{ fontSize: 16 }}>{cap.name}</b><div className="muted small">{cap.phone} · responsible for packing, loading, transport and delivery</div>
            {j.handover && !j.handover.acceptedAt && <div className="small amber-t">A handover to {L.name(j.handover.toId)} is in progress. {cap.name} stays responsible until it's accepted.</div>}</div>
            <div className="row gap wrap"><button className="btn primary" onClick={() => open(<D.CallDialog toId={cap.id} jobId={j.id} />)}>📞 Call</button><button className="btn" onClick={() => open(<D.RaiseTicketDialog jobId={j.id} type="Callback" />)}>Request callback</button></div></div>
            : <div className="pad"><Empty icon="⭐">Your Move Captain will be assigned soon. You'll be notified.</Empty></div>}
          <div className="pad-x small muted">If your captain doesn't respond, your request goes automatically to the Ops Manager ({L.name(L.d.settings.opsId)}) after {L.d.settings.ticketSlaMin} min, then to the Owner.</div>
        </Section>
        <Section title="Your items" actions={<Link className="btn sm ghost" to="/items">See all {c.total} →</Link>}>
          <div className="inv-sum">{CHECKS.map(k => <div key={k} className={L.activeCheck(j).includes(k) ? 'cur' : ''}><span className="lbl">{CHECK_LABEL[k]}</span><b>{c[k]}</b>/{c.active}<Progress done={c[k]} total={c.active} /></div>)}</div>
          {c.missing > 0 && <div className="gate" style={{ background: 'var(--red-l)', color: 'var(--red)' }}>{c.missing} item(s) reported missing. We're on it. See <Link to="/help">Help</Link>.</div>}
        </Section>
        {tickets.length > 0 && <Section title="Your open requests" count={tickets.length}><TicketList list={tickets} /></Section>}
        <Section title="Promises made to you" count={promises.length}>{promises.length ? <div className="plist">{promises.map(p => <div key={p.id} className="prow"><span><b>{p.text}</b><small className="block muted">by {L.name(p.byId)} ({L.roleOf(p.byId)}) · due {F.smart(p.dueAt)}</small></span><CommitPill c={p} /></div>)}</div> : <Empty icon="🤝">No promises yet. Anything our team promises you will appear here with a deadline.</Empty>}</Section>
      </div>
      <div className="stack">
        <Section title="Updates">
          <form className="note-form" onSubmit={send} style={{ borderTop: 0 }}><textarea value={msg} onChange={e => setMsg(e.target.value)} placeholder="Send a message to your team…" /><button className="btn primary">Send</button></form>
          <div className="timeline">{updates.map((u, i) => <div key={i} className="tl"><span className={`tdot ${u.by?.startsWith('CU-') ? 'cus' : ''}`} /><div>{u.text}<small>{F.smart(u.at)} · {L.name(u.by)}</small></div></div>)}</div>
        </Section>
        <Section title="Team & vehicle"><div className="plist">
          {j.crewIds.map(u => <div key={u} className="prow"><span className="person"><Avatar id={u} size="sm" /><span><b>{L.name(u)}</b><small>{L.user(u)?.skill}</small></span></span></div>)}
          <div className="prow"><span>🚛 {v ? `${v.number} · ${v.type}` : 'Vehicle to be assigned'}</span></div>
          {!j.crewIds.length && <div className="prow muted small">Crew will be assigned before your move date.</div>}
        </div></Section>
        <Section title="Payment" actions={<Link className="btn sm ghost" to="/payments">Details →</Link>}>
          <div className="kpis three" style={{ padding: '14px 18px' }}><Kpi label="Total" value={F.money(j.amount)} /><Kpi label="Paid" value={F.money(L.paid(j))} /><Kpi label="Balance" value={F.money(bal)} tone={bal ? 'amber' : ''} /></div>
          {bal > 0 && <div className="pad-x"><button className="btn primary" onClick={() => open(<D.PaymentDialog jobId={j.id} />)}>Pay online</button></div>}
        </Section>
      </div>
    </div>
  </>;
}

export function CustItems() {
  useTitle('My Items');
  const { L, act, open } = useStore();
  const j = useMyJob();
  const [f, setF] = useState('all');
  const [q, setQ] = useState('');
  if (!j) return null;
  const c = L.items(j), verify = j.status === 'Unloaded';
  const rows = j.items.filter(i => f === 'all' || (f === 'pending' ? i.status !== 'missing' && !i.chk.deliveredAt : i.status !== 'ok')).filter(i => !q || (i.tag + i.name + i.room).toLowerCase().includes(q.toLowerCase()));
  return <Section title={`Every item in your move (${c.total})`} actions={verify && <>{c.delivered < c.active && <button className="btn sm" onClick={() => open(<D.ConfirmDialog title="Mark all remaining items as received?" msg="Only do this if you have checked every item." yes="Yes, all received" onYes={() => act('scanAll', { jobId: j.id, check: 'delivered' }, 'All marked received')} />)}>Mark all received</button>}<button className="btn sm primary" disabled={c.delivered < c.active} onClick={() => act('customerConfirm', { jobId: j.id }, 'Delivery confirmed. Thank you!')}>✓ Confirm delivery ({c.delivered}/{c.active})</button></>}>
    {verify && <div className="info" style={{ margin: '14px 18px 0' }}>Your items are unloaded. Tick each item as you receive it. If something is missing or damaged, tap <b>Report</b>: the owner is alerted immediately and a high-priority request is opened.</div>}
    <div className="inv-sum">{CHECKS.map(k => <div key={k}><span className="lbl">{CHECK_LABEL[k]}</span><b>{c[k]}</b>/{c.active}<Progress done={c[k]} total={c.active} /></div>)}</div>
    <div className="filters"><Seg value={f} onChange={setF} options={[['all', 'All'], ['pending', 'Not yet received'], ['issues', `Issues (${c.missing + c.damaged})`]]} /><span className="spacer" /><input type="search" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} /></div>
    <div className="table-wrap"><table className="tbl"><thead><tr><th>Tag</th><th>Item</th><th>Room</th>{CHECKS.slice(0, 3).map(k => <th key={k} className="c">{CHECK_LABEL[k]}</th>)}<th className="c">Received</th><th /></tr></thead><tbody>
      {rows.map(it => <tr key={it.id} className={it.status === 'missing' ? 'row-red' : ''}><td><span className="tag">{it.tag}</span></td><td><b>{it.name}</b>{it.fragile && <Pill tone="amber">Fragile</Pill>}{it.status !== 'ok' && <Pill tone={it.status === 'missing' ? 'red' : 'amber'}>{it.status === 'missing' ? 'Missing' : 'Damaged'}</Pill>}</td><td className="small">{it.room}</td>
        {CHECKS.slice(0, 3).map(k => <td key={k} className="c">{it.chk[k + 'At'] ? <span className="ck on dis" data-tip={F.smart(it.chk[k + 'At'])}>✓</span> : <span className="ck dis" />}</td>)}
        <td className="c">{verify && it.status !== 'missing' ? <button className={`ck active ${it.chk.deliveredAt ? 'on' : ''}`} onClick={() => act('scanItem', { jobId: j.id, itemId: it.id, check: 'delivered', on: !it.chk.deliveredAt })}>✓</button> : it.chk.deliveredAt ? <span className="ck on dis">✓</span> : <span className="ck dis" />}</td>
        <td className="r">{STAGES.indexOf(j.status) >= 4 && it.status === 'ok' && <button className="btn sm ghost" onClick={() => open(<D.MarkItemDialog jobId={j.id} itemId={it.id} />)}>Report</button>}</td></tr>)}
    </tbody></table></div>
  </Section>;
}

export function CustHelp() {
  useTitle('Help & Callbacks');
  const { L, me, open } = useStore();
  const j = useMyJob();
  const mine = L.d.tickets.filter(t => t.customerId === me.id).sort((a, b) => (a.status === 'Resolved') - (b.status === 'Resolved') || b.createdAt - a.createdAt);
  const S = L.d.settings;
  return <>
    <div className="grid2">
      <Section title="How we make sure you always get an answer">
        <div className="pad">
          <div className="timeline">
            <div className="tl"><span className="tdot" /><div><b>1. Your Move Captain: {L.name(j?.captainId) === '—' ? 'being assigned' : L.name(j?.captainId)}</b><small>Must acknowledge within {S.ticketSlaMin} minutes</small></div></div>
            <div className="tl"><span className="tdot" /><div><b>2. Ops Manager: {L.name(S.opsId)}</b><small>Gets it automatically if the captain doesn't respond in time</small></div></div>
            <div className="tl"><span className="tdot sys" /><div><b>3. {S.ownerAvailable ? 'The Owner' : `Owner's office: ${L.name(S.delegateId)}`}</b><small>Final level. You can watch every step below.</small></div></div>
          </div>
          <div className="row gap wrap"><button className="btn primary" onClick={() => open(<D.RaiseTicketDialog jobId={j.id} type="Callback" />)}>📞 Request a callback</button><button className="btn" onClick={() => open(<D.RaiseTicketDialog jobId={j.id} type="Complaint" />)}>Raise an issue</button>{j?.captainId && <button className="btn ghost" onClick={() => open(<D.CallDialog toId={j.captainId} jobId={j.id} />)}>Call captain</button>}</div>
        </div>
      </Section>
      <Section title="Quick help">
        <div className="plist">
          {[['Delay', 'My truck is late'], ['Missing item', 'Something is missing'], ['Damage', 'Something is damaged'], ['Billing', 'Question about my bill']].map(([t, l]) => <div key={t} className="prow"><span>{l}</span><button className="btn sm" onClick={() => open(<D.RaiseTicketDialog jobId={j.id} type={t} />)}>Report</button></div>)}
        </div>
      </Section>
    </div>
    <Section title="My requests" count={mine.length}><TicketList list={mine} empty="No requests yet." /></Section>
  </>;
}

export function CustPayments() {
  useTitle('Payments & Invoice');
  const { L, open } = useStore();
  const j = useMyJob();
  if (!j) return null;
  const bal = L.balance(j);
  return <div className="grid2">
    <Section title="Your quote: every charge listed up front"><div className="pad"><D.QuoteTable q={j.quote} /></div></Section>
    <Section title="Payments" actions={<><button className="btn sm" onClick={() => open(<D.InvoiceDialog jobId={j.id} />)}>🧾 Invoice</button>{bal > 0 && <button className="btn sm primary" onClick={() => open(<D.PaymentDialog jobId={j.id} />)}>Pay online</button>}</>}>
      <div className="kpis three" style={{ padding: '14px 18px 0' }}><Kpi label="Total" value={F.money(j.amount)} /><Kpi label="Paid" value={F.money(L.paid(j))} /><Kpi label="Balance" value={F.money(bal)} tone={bal ? 'amber' : ''} /></div>
      {j.payments.length ? <div className="table-wrap"><table className="tbl"><tbody>{j.payments.map(p => <tr key={p.id}><td>{F.dt(p.at)}</td><td>{p.mode}</td><td className="small muted">{p.ref}</td><td className="r"><b>{F.money(p.amount)}</b></td></tr>)}</tbody></table></div> : <Empty>No payments yet.</Empty>}
    </Section>
  </div>;
}

export function CustReview() {
  useTitle('Rate Your Move');
  const { L, act } = useStore();
  const j = useMyJob();
  const [r, setR] = useState(0);
  const [t, setT] = useState('');
  if (!j) return null;
  if (j.rating) return <Section title="Your review"><div className="pad"><Stars r={j.rating} /><p>“{j.review}”</p>{j.reviewReply && <p className="muted">↳ <b>Reply from Sahani Packers:</b> {j.reviewReply}</p>}<p className="small muted">Thank you for your feedback!</p></div></Section>;
  if (!['Delivered', 'Closed'].includes(j.status)) return <div className="card pad"><Empty icon="★">You can rate your move after delivery.</Empty></div>;
  return <Section title="How was your move?">
    <form className="pad" onSubmit={e => { e.preventDefault(); act('submitReview', { jobId: j.id, rating: r, text: t }, 'Thank you for your review! 🙏'); }}>
      <div className="star-pick">{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} className={n <= r ? 'on' : ''} onClick={() => setR(n)} aria-label={`${n} stars`}>★</button>)}</div>
      <label>Tell us more<textarea value={t} onChange={e => setT(e.target.value)} placeholder={`How was ${L.name(j.captainId)} and the team?`} /></label>
      <button className="btn primary" disabled={!r}>Submit review</button>
    </form>
  </Section>;
}
