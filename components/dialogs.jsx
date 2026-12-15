'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pricing, STAGES, TICKET_TYPES, LEAD_SOURCES, PAY_MODES, HR, DAY, MIN } from '../lib/logic.js';
import { useStore } from '../lib/store.jsx';
import { F } from '../lib/format.js';
import { Dialog, useForm, Avatar, Person, Pill, TicketPill, LevelPill, Empty, Stars } from './ui.jsx';
import { PerfBody } from './tables.jsx';
import { Phone, PhoneOff, CheckCircle2, Handshake, SearchX, HeartCrack, Printer, Info, AlertTriangle } from 'lucide-react';

const Note = ({ tone = '', children }) => <div className={`callout ${tone}`} style={{ marginBottom: 14 }}>{tone === 'amber' ? <AlertTriangle size={15} /> : <Info size={15} />}<div>{children}</div></div>;

const inHours = (now, h) => { const t = now() + h * HR; return Math.ceil(t / (15 * MIN)) * 15 * MIN; };
const isMgmt = me => me && ['owner', 'ops'].includes(me.role);

/* ---------- Confirm ---------- */
export function ConfirmDialog({ title, msg, onYes, yes = 'Confirm', danger }) {
  return <Dialog title={title} submitLabel={yes} danger={danger} onSubmit={onYes}><p>{msg}</p></Dialog>;
}

/* ---------- Call (simulated click-to-call with outcome logging) ---------- */
export function CallDialog({ toId, jobId }) {
  const { L, act, me, toast } = useStore();
  const [outcome, setOutcome] = useState('Answered');
  const [note, setNote] = useState('');
  const isCust = me.role === 'customer';
  const target = L.name(toId);
  return <Dialog title={`Call ${target}`} sub={jobId ? 'Re: ' + jobId : L.roleOf(toId)} submitLabel="Log call" onSubmit={async () => {
    const r = await act('logCall', { toId, jobId: jobId || null, outcome, note });
    if (r.error) return r;
    if (r.auto?.kind === 'ticket') toast(`No answer. Callback request ${r.auto.ticket.id} raised automatically. ${L.name(r.auto.ticket.assignedTo)} must respond within ${L.d.settings.ticketSlaMin} min, or it escalates.`, 'info');
    else if (r.auto?.kind === 'ping') toast(`No answer. ${target} was pinged automatically and must acknowledge within ${L.d.settings.pingSlaMin} min.`, 'info');
    else toast(`Call with ${target} logged`);
  }}>
    <div className="contact"><Avatar id={toId} size="lg" /><div className="info-t"><b>{target}</b><small>{L.roleOf(toId)}</small></div><span className="phone"><Phone size={14} />{L.phoneOf(toId) || '—'}</span></div>
    <div className="field-label">What happened?</div>
    <div className="choice outcome">
      {['Answered', 'No answer'].map(o => <label key={o} className={outcome === o ? 'sel' : ''}><input type="radio" checked={outcome === o} onChange={() => setOutcome(o)} />{o === 'Answered' ? <CheckCircle2 size={16} /> : <PhoneOff size={16} />}{o}</label>)}
    </div>
    {outcome === 'No answer' && <div className="callout amber" style={{ marginBottom: 14 }}>{isCust ? `We'll raise a callback request automatically. If ${target} doesn't respond in ${L.d.settings.ticketSlaMin} min it goes to the Ops Manager, then the Owner.` : toId.startsWith('CU-') ? 'Logged. Try again or send a message.' : `${target} will get an automatic ping and must acknowledge within ${L.d.settings.pingSlaMin} min. Missed pings are counted in their score.`}</div>}
    <label>Note (optional)<input value={note} onChange={e => setNote(e.target.value)} placeholder="What was discussed?" /></label>
  </Dialog>;
}

/* ---------- Ping crew ---------- */
const PING_PRESETS = ['Confirm reporting time for tomorrow', 'Reach site by 7:30 AM', 'Call me back now', 'Bring extra cartons & tape', 'Call customer before reaching', 'Share live location'];
export function PingDialog({ toId, jobId, message }) {
  const { L, d, me, act } = useStore();
  const [f, set, bind] = useForm({ toId: toId || '', jobId: jobId || '', message: message || '' });
  const people = L.staff(['sup', 'crew', 'ops']).filter(u => u.active && u.id !== me.id);
  const jobs = d.jobs.filter(j => !['Closed', 'Cancelled'].includes(j.status) && (isMgmt(me) || L.jobsOf(me.id).includes(j))).sort((a, b) => a.moveAt - b.moveAt);
  return <Dialog title="Send a ping" sub={`Must be acknowledged within ${d.settings.pingSlaMin} min, or it is marked missed.`} submitLabel="Send ping" onSubmit={() => act('sendPing', f, `Ping sent. Waiting for acknowledgement (${d.settings.pingSlaMin} min).`)}>
    <label>To<select {...bind('toId')}><option value="">Choose…</option>{['sup', 'crew', 'ops'].map(r => <optgroup key={r} label={{ sup: 'Move Captains', crew: 'Service crew', ops: 'Office' }[r]}>{people.filter(u => u.role === r).map(u => { const ci = L.checkedIn(u.id); return <option key={u.id} value={u.id}>{u.name}{u.skill ? ` (${u.skill})` : ''} · {ci ? 'checked in' : 'not checked in'}</option>; })}</optgroup>)}</select></label>
    <label>Job (optional)<select {...bind('jobId')}><option value="">None</option>{jobs.map(j => <option key={j.id} value={j.id}>{j.id} · {F.smart(j.moveAt)} · {L.name(j.customerId)}</option>)}</select></label>
    <label>Message<textarea {...bind('message')} placeholder="What do you need?" /></label>
    <div className="chips">{PING_PRESETS.map(p => <button type="button" key={p} onClick={() => set('message', p)}>{p}</button>)}</div>
  </Dialog>;
}
export function AckPingDialog({ id }) {
  const { d, L, act } = useStore();
  const p = d.pings.find(x => x.id === id);
  const [reply, setReply] = useState('On my way');
  if (!p) return null;
  return <Dialog title="Acknowledge" submitLabel="Acknowledge" onSubmit={() => act('ackPing', { id, reply }, r => r.late ? 'Acknowledged (late, counted as missed)' : 'Acknowledged')}>
    <div className="callout" style={{ marginBottom: 14 }}><div><b>{L.name(p.fromId)}:</b> {p.message}</div></div>
    <div className="chips">{['On my way', 'Reached', 'Done', 'Will be 15 min late', 'Ji, OK'].map(r => <button type="button" key={r} onClick={() => setReply(r)}>{r}</button>)}</div>
    <label>Reply<input value={reply} onChange={e => setReply(e.target.value)} /></label>
  </Dialog>;
}

/* ---------- Tickets ---------- */
export function RaiseTicketDialog({ jobId, type }) {
  const { d, L, me, act } = useStore();
  const isCust = me.role === 'customer';
  const [f, , bind] = useForm({ jobId: jobId || '', type: type || 'Callback', subject: '', message: '', priority: '' });
  const jobs = d.jobs.filter(j => !['Cancelled'].includes(j.status)).sort((a, b) => b.moveAt - a.moveAt).slice(0, 80);
  return <Dialog title={isCust ? 'Request help or a callback' : 'Raise a ticket'} sub={isCust ? `Goes to your captain first. No reply in ${d.settings.ticketSlaMin} min moves it to the Ops Manager, then the Owner.` : undefined} submitLabel="Submit request" onSubmit={() => act('raiseTicket', { ...f, subject: f.subject || (f.type === 'Callback' ? 'Please call me back' : f.type) }, r => `Request ${r.ticket.id} created. ${L.name(r.ticket.assignedTo)} must acknowledge within ${d.settings.ticketSlaMin} min`)}>
    {!jobId && <label>Job<select {...bind('jobId')}><option value="">Choose…</option>{jobs.map(j => <option key={j.id} value={j.id}>{j.id} · {L.name(j.customerId)} · {j.status}</option>)}</select></label>}
    <label>Type<select {...bind('type')}>{TICKET_TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
    <label>Subject<input {...bind('subject')} placeholder={f.type === 'Callback' ? 'Please call me back' : 'Short summary'} /></label>
    <label>Details<textarea {...bind('message')} placeholder="Tell us what happened" /></label>
    {!isCust && <label>Priority<select {...bind('priority')}><option value="">Auto</option><option>Normal</option><option>High</option></select></label>}
  </Dialog>;
}
export function TicketDialog({ id }) {
  const { L, me, open } = useStore();
  const router = useRouter(); const nav = h => router.push(h);
  const t = L.ticket(id);
  if (!t) return <Dialog title="Ticket" submit={false}><Empty>Not found</Empty></Dialog>;
  const canAct = isMgmt(me) || t.assignedTo === me.id || L.job(t.jobId)?.captainId === me.id;
  const isCust = me.role === 'customer';
  const hist = [{ at: t.createdAt, text: `Raised by ${L.name(t.raisedBy)} → assigned to ${L.name(t.escalations[0]?.fromId || t.assignedTo)} (${L.levelLabel(t.escalations.length ? t.escalations[0].level - 1 : t.level)})` },
    ...t.escalations.map(e => ({ at: e.at, text: e.reopened ? `Re-opened → ${L.name(e.toId)} (${L.levelLabel(e.level)})` : `Not acknowledged in time by ${L.name(e.fromId)} → escalated to ${L.name(e.toId)} (${L.levelLabel(e.level)})`, red: !e.reopened })),
    t.ackAt && { at: t.ackAt, text: `Acknowledged by ${L.name(t.ackBy)}${t.ackOnTime ? '' : ' (late)'}: ${t.ackNote}` },
    t.resolvedAt && { at: t.resolvedAt, text: `Resolved by ${L.name(t.resolvedBy)}: ${t.resolution}` }].filter(Boolean).sort((a, b) => a.at - b.at);
  return <Dialog title={t.subject} sub={`${t.id} · ${t.type} · ${L.name(t.customerId)} · ${t.jobId}`} wide footer={<>
    {!isCust && <button type="button" className="btn ghost" onClick={() => { nav('/job/' + t.jobId); open(null); }}>Open job {t.jobId}</button>}
    <span className="spacer" />
    {!isCust && <button type="button" className="btn" onClick={() => open(<CallDialog toId={t.customerId} jobId={t.jobId} />)}><Phone size={14} />Call customer</button>}
    {canAct && !isCust && isMgmt(me) && t.status !== 'Resolved' && <button type="button" className="btn" onClick={() => open(<ReassignDialog id={t.id} />)}>Reassign</button>}
    {canAct && !isCust && t.status === 'Open' && <button type="button" className="btn primary" onClick={() => open(<AckTicketDialog id={t.id} />)}>Acknowledge</button>}
    {canAct && !isCust && t.status !== 'Resolved' && <button type="button" className="btn" onClick={() => open(<ResolveDialog id={t.id} />)}>Resolve</button>}
    {(isCust || isMgmt(me)) && t.status === 'Resolved' && <button type="button" className="btn" onClick={() => open(<ReopenDialog id={t.id} />)}>Re-open</button>}
  </>}>
    <div className="row gap wrap" style={{ marginBottom: 12 }}><TicketPill t={t} /><LevelPill level={t.level} />{t.priority === 'High' && <Pill tone="red">High priority</Pill>}</div>
    {t.message && <p style={{ whiteSpace: 'pre-wrap' }}>{t.message}</p>}
    <dl className="kv" style={{ padding: '4px 0 12px' }}>
      <dt>Currently with</dt><dd><Person id={t.assignedTo} /></dd>
      {t.status === 'Open' && <><dt>Acknowledge by</dt><dd className={L.ticketOverdue(t) ? 'red-t' : ''}><b>{F.smart(t.slaDueAt)}</b> ({F.rel(t.slaDueAt)}){t.level < 3 && <span className="faint small block">then escalates to {L.name(L.chainUser(t.level + 1, t))}</span>}</dd></>}
    </dl>
    <div className="field-label">History</div>
    <div className="history">{hist.map((h, i) => <div key={i} className={h.red ? 'h-red' : ''}><span className="faint">{F.smart(h.at)}</span> · {h.text}</div>)}</div>
  </Dialog>;
}
export function AckTicketDialog({ id }) {
  const { L, act, now } = useStore();
  const t = L.ticket(id);
  const [mode, setMode] = useState('called');
  const [at, setAt] = useState(F.toInput(inHours(now, 1)));
  const [note, setNote] = useState('');
  return <Dialog title={`Acknowledge ${id}`} submitLabel="Acknowledge" onSubmit={() => act('ackTicket', { id, opts: { mode, promiseAt: F.fromInput(at), note } }, mode === 'promise' ? 'Acknowledged. Promise added to the tracker.' : 'Acknowledged. Customer notified.')}>
    <div className="contact"><div className="info-t"><b>{t.subject}</b><small>{L.name(t.customerId)}</small></div><span className="phone"><Phone size={14} />{L.phoneOf(t.customerId)}</span></div>
    {L.ticketOverdue(t) && <Note tone="amber">Past its SLA. This is recorded as a late acknowledgement.</Note>}
    <div className="choice outcome">
      <label className={mode === 'called' ? 'sel' : ''}><input type="radio" checked={mode === 'called'} onChange={() => setMode('called')} /><Phone size={16} />I called them now</label>
      <label className={mode === 'promise' ? 'sel' : ''}><input type="radio" checked={mode === 'promise'} onChange={() => setMode('promise')} /><Handshake size={16} />Promise a callback</label>
    </div>
    {mode === 'promise' && <><label>Callback by<input type="datetime-local" value={at} onChange={e => setAt(e.target.value)} /></label><Note>Becomes a tracked promise. If not done in time, you, Ops and the Owner are alerted.</Note></>}
    <label>Note<input value={note} onChange={e => setNote(e.target.value)} placeholder="Optional" /></label>
  </Dialog>;
}
export function ResolveDialog({ id }) {
  const { L, act } = useStore();
  const t = L.ticket(id);
  const [res, setRes] = useState('');
  const [found, setFound] = useState(false);
  return <Dialog title={`Resolve ${id}`} submitLabel="Mark resolved" onSubmit={() => act('resolveTicket', { id, resolution: res, opts: { itemFound: found } }, 'Resolved. Customer notified.')}>
    <p className="muted" style={{ marginBottom: 14 }}>{t.subject}</p>
    <label>What was done?<textarea value={res} onChange={e => setRes(e.target.value)} placeholder="e.g. Called customer, explained charges, waived ₹500" /></label>
    {t.itemId && <label className="check"><input type="checkbox" checked={found} onChange={e => setFound(e.target.checked)} />Item found and handed over to the customer</label>}
  </Dialog>;
}
export function ReassignDialog({ id }) {
  const { L, act } = useStore();
  const [to, setTo] = useState('');
  return <Dialog title={`Reassign ${id}`} submitLabel="Reassign" onSubmit={() => act('reassignTicket', { id, toId: to }, 'Reassigned')}>
    <label>Assign to<select value={to} onChange={e => setTo(e.target.value)}><option value="">Choose…</option>{L.staff(['owner', 'ops', 'sup']).filter(u => u.active).map(u => <option key={u.id} value={u.id}>{u.name} ({u.title})</option>)}</select></label>
  </Dialog>;
}
export function ReopenDialog({ id }) {
  const { act } = useStore();
  const [r, setR] = useState('');
  return <Dialog title={`Re-open ${id}`} submitLabel="Re-open" onSubmit={() => act('reopenTicket', { id, reason: r }, 'Re-opened and sent to the Ops Manager')}>
    <Note>A re-opened request goes straight to the Ops Manager with a fresh deadline.</Note>
    <label>Why isn't this resolved?<textarea value={r} onChange={e => setR(e.target.value)} /></label>
  </Dialog>;
}

/* ---------- Commitments ---------- */
export function CommitDialog({ jobId }) {
  const { d, L, me, act, now } = useStore();
  const [f, , bind] = useForm({ jobId: jobId || '', text: '', due: F.toInput(inHours(now, 3)), byId: me.id });
  const jobs = d.jobs.filter(j => !['Closed', 'Cancelled'].includes(j.status)).sort((a, b) => a.moveAt - b.moveAt);
  return <Dialog title="Log a promise" sub="Anything promised to a customer, with a deadline. Overdue promises alert the Owner." submitLabel="Log promise" onSubmit={() => act('addCommitment', { jobId: f.jobId, text: f.text, dueAt: F.fromInput(f.due), byId: f.byId }, 'Promise logged. The customer can see it too.')}>
    {!jobId && <label>Job<select {...bind('jobId')}><option value="">Choose…</option>{jobs.map(j => <option key={j.id} value={j.id}>{j.id} · {L.name(j.customerId)}</option>)}</select></label>}
    <label>Promise<input {...bind('text')} placeholder="e.g. Call back with final price" /></label>
    <label>Due by<input type="datetime-local" {...bind('due')} /></label>
    {isMgmt(me) && <label>Promised by<select {...bind('byId')}>{L.staff(['owner', 'ops', 'sup']).filter(u => u.active).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>}
  </Dialog>;
}

/* ---------- Team assignment / handover ---------- */
export function AssignDialog({ jobId }) {
  const { L, act } = useStore();
  const j = L.job(jobId);
  const started = STAGES.indexOf(j.status) >= 1;
  const [cap, setCap] = useState(j.captainId || '');
  const [crew, setCrew] = useState(j.crewIds);
  const [veh, setVeh] = useState(j.vehicleId || '');
  const busy = id => L.busy(id, j.moveAt, j.id);
  const toggle = id => setCrew(c => c.includes(id) ? c.filter(x => x !== id) : [...c, id]);
  const caps = L.staff('sup').filter(u => u.active);
  const crewList = L.staff('crew').filter(u => u.active);
  const need = Pricing.crewSize[j.type] || 3;
  return <Dialog title={`Assign team · ${j.id}`} wide submitLabel="Save team" onSubmit={() => act('assignTeam', { jobId, team: { captainId: started && j.captainId ? undefined : (cap || null), crewIds: crew, vehicleId: veh || null } }, 'Team saved. Everyone notified.')}>
    <p className="faint small" style={{ marginBottom: 14 }}>{F.day(j.moveAt)} {F.time(j.moveAt)} · {j.type} · {j.from.area} → {j.to.area} · suggested crew {need} · vehicle {j.vehicleType}</p>
    <div className="grid-form">
      <div>
        <div className="field-label">Move captain</div>
        {started && j.captainId ? <Note tone="amber">Move already started. Use <b>Transfer captaincy</b> on the job page so the new captain accepts a written handover.</Note> :
          <div className="pick-list">{caps.map(u => { const b = busy(u.id); const s = L.staffStats(u.id); return <label key={u.id} className="pick"><input type="radio" name="cap" checked={cap === u.id} onChange={() => setCap(u.id)} /><Avatar id={u.id} size="sm" /><span className="pk-info"><b>{u.name}</b><small>Score {s.score ?? '—'}{s.rating ? ` · ${s.rating.toFixed(1)}★` : ''}{b ? <span className="warn-t"> · busy: {b.id}</span> : ' · free'}</small></span></label>; })}</div>}
        <div className="field-label">Vehicle</div>
        <select value={veh} onChange={e => setVeh(e.target.value)}><option value="">None</option>{L.d.vehicles.map(v => { const b = L.vehicleBusy(v.id, j.moveAt, j.id); return <option key={v.id} value={v.id} disabled={v.maintenance}>{v.number} · {v.type}{v.type === j.vehicleType ? ' (matches)' : ''}{v.maintenance ? ' (maintenance)' : b ? ` (busy: ${b.id})` : ''}</option>; })}</select>
      </div>
      <div>
        <div className="field-label">Crew · {crew.length} of {need} suggested</div>
        <div className="pick-list" style={{ maxHeight: 340 }}>{crewList.map(u => { const b = busy(u.id); const s = L.staffStats(u.id); const ci = L.isToday(j.moveAt) ? L.checkedIn(u.id) : null; return <label key={u.id} className="pick"><input type="checkbox" checked={crew.includes(u.id)} onChange={() => toggle(u.id)} /><Avatar id={u.id} size="sm" /><span className="pk-info"><b>{u.name}</b><small>{u.skill} · answers {F.pct(s.pings.rate)}{b ? <span className="warn-t"> · busy: {b.id}</span> : ''}{L.isToday(j.moveAt) ? (ci ? ' · checked in' : ' · not checked in') : ''}</small></span></label>; })}</div>
      </div>
    </div>
  </Dialog>;
}
export function HandoverDialog({ jobId }) {
  const { L, act } = useStore();
  const j = L.job(jobId);
  const [to, setTo] = useState('');
  const [note, setNote] = useState('');
  const c = L.items(j);
  const open = L.d.commitments.filter(x => x.jobId === jobId && x.status === 'Open');
  return <Dialog title={`Transfer captaincy · ${jobId}`} sub={`${L.name(j.captainId)} stays accountable until the new captain accepts this note.`} submitLabel="Request handover" onSubmit={() => act('requestHandover', { jobId, toId: to, note }, 'Handover requested. Waiting for acceptance.')}>
    <label>New Move Captain<select value={to} onChange={e => setTo(e.target.value)}><option value="">Choose…</option>{L.staff('sup').filter(u => u.active && u.id !== j.captainId).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
    <label>Handover note (required)<textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Item status, customer expectations, pending promises, special care…" /></label>
    <div className="chips"><button type="button" onClick={() => setNote(`Items: ${c.packed} packed, ${c.loaded} loaded, ${c.unloaded} unloaded of ${c.total}${c.missing ? `, ${c.missing} missing` : ''}. Open promises: ${open.map(x => x.text).join('; ') || 'none'}. Customer notes: `)}>Auto-fill status</button></div>
  </Dialog>;
}
export function OtpDialog({ jobId }) {
  const { act } = useStore();
  const [otp, setOtp] = useState('');
  return <Dialog title="Verify delivery" sub="The customer sees a 4-digit OTP in their app after unloading." submitLabel="Verify & complete delivery" onSubmit={() => act('verifyOtp', { jobId, otp }, 'Delivery verified')}>
    <label>Customer OTP<input value={otp} onChange={e => setOtp(e.target.value)} inputMode="numeric" maxLength={4} placeholder="••••" className="otp-input" /></label>
  </Dialog>;
}

/* ---------- Inventory ---------- */
export function MarkItemDialog({ jobId, itemId }) {
  const { L, me, act } = useStore();
  const j = L.job(jobId); const it = j.items.find(i => i.id === itemId);
  const [status, setStatus] = useState(it.status === 'missing' ? 'ok' : 'missing');
  const [note, setNote] = useState('');
  const opts = me.role === 'customer' ? [['missing', 'Not received', SearchX], ['damaged', 'Damaged', HeartCrack]] : [['missing', 'Missing', SearchX], ['damaged', 'Damaged', HeartCrack], ['ok', 'Found / OK', CheckCircle2]];
  return <Dialog title={`${it.tag} · ${it.name}`} submitLabel="Report" onSubmit={() => act('markItem', { jobId, itemId, status, note }, status === 'ok' ? 'Item marked OK' : 'Reported. A high-priority ticket was raised and the Owner alerted.')}>
    <p className="faint small" style={{ marginBottom: 14 }}>{it.room} · {it.cat}{it.fragile ? ' · fragile' : ''} · declared ₹{(it.value || 0).toLocaleString('en-IN')}</p>
    <div className="choice outcome" style={{ gridTemplateColumns: `repeat(${opts.length},1fr)` }}>{opts.map(([k, l, Ic]) => <label key={k} className={status === k ? 'sel' : ''}><input type="radio" checked={status === k} onChange={() => setStatus(k)} /><Ic size={16} />{l}</label>)}</div>
    <label>Details<textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Where was it last seen? Describe damage…" /></label>
  </Dialog>;
}
export function AddItemDialog({ jobId }) {
  const { act } = useStore();
  const [f, , bind] = useForm({ name: '', room: 'Other', cat: 'Carton', value: '', fragile: false });
  return <Dialog title="Add item to inventory" submitLabel="Add & tag" onSubmit={() => act('addItem', { jobId, item: f }, r => `Tagged ${r.item.tag}`)}>
    <label>Item<input {...bind('name')} placeholder="e.g. Carton – Toys" /></label>
    <div className="grid-form"><label>Room<input {...bind('room')} /></label><label>Category<select {...bind('cat')}>{['Carton', 'Furniture', 'Electronics', 'Appliance', 'Decor', 'Furnishing', 'Vehicle', 'Documents'].map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Declared value (₹)<input type="number" {...bind('value')} /></label><label className="check" style={{ marginTop: 26 }}><input type="checkbox" {...bind('fragile', 'checkbox')} />Fragile</label></div>
  </Dialog>;
}

/* ---------- Money ---------- */
export function PaymentDialog({ jobId }) {
  const { L, me, act } = useStore();
  const j = L.job(jobId); const bal = L.balance(j);
  const isCust = me.role === 'customer';
  const [f, , bind] = useForm({ amount: String(bal), mode: 'UPI', ref: '' });
  return <Dialog title={isCust ? 'Pay online' : 'Record payment'} submitLabel={isCust ? `Pay ₹${Number(f.amount || 0).toLocaleString('en-IN')}` : 'Record payment'} onSubmit={() => act('addPayment', { jobId, payment: { amount: Number(f.amount), mode: f.mode, ref: f.ref || (isCust ? 'ONLINE' + Date.now().toString().slice(-8) : '') } }, 'Payment recorded')}>
    <div className="contact"><div className="info-t"><b>Balance {F.money(bal)}</b><small>Total {F.money(j.amount)} · paid {F.money(L.paid(j))}</small></div></div>
    {isCust && <Note>Demo payment. In production this opens the UPI or card gateway.</Note>}
    <div className="grid-form"><label>Amount (₹)<input type="number" {...bind('amount')} /></label>
      <label>Mode<select {...bind('mode')}>{(isCust ? ['UPI', 'Card'] : PAY_MODES).map(m => <option key={m}>{m}</option>)}</select></label></div>
    {!isCust && <label>Reference / UTR<input {...bind('ref')} placeholder="Optional" /></label>}
  </Dialog>;
}
export function InvoiceDialog({ jobId }) {
  const { L } = useStore();
  const j = L.job(jobId); const c = L.cust(j.customerId); const co = L.d.settings.company;
  return <Dialog title={`Invoice · ${j.id}`} wide footer={<><button type="button" className="btn ghost" onClick={() => window.print()}><Printer size={15} />Print / Save PDF</button></>}>
    <div className="invoice">
      <div className="inv-head"><div><h2>{co.name}</h2><div className="small">{co.address}</div><div className="small">Phone: {co.phone} · GSTIN: {co.gstin}</div></div>
        <div className="r"><h2>TAX INVOICE</h2><div className="small">Invoice # INV-{j.id.slice(4)}</div><div className="small">Date: {F.date(j.deliveryAt < L.now() ? j.deliveryAt : L.now())}</div></div></div>
      <div className="grid-form" style={{ marginBottom: 12 }}><div><div className="field-label">Billed to</div><b>{c.name}</b><div className="small">{c.phone}</div><div className="small">{j.to.addr}</div></div>
        <div><div className="field-label">Move</div><div className="small">{j.type} · {F.date(j.moveAt)}</div><div className="small">{j.from.addr} → {j.to.addr}</div><div className="small">{j.distanceKm} km · {j.items.length} items</div></div></div>
      <QuoteTable q={j.quote} />
      <table className="quote-tbl" style={{ marginTop: 10 }}><tbody>
        {j.payments.map(p => <tr key={p.id}><td>Paid {F.date(p.at)} via {p.mode}{p.ref ? ` (${p.ref})` : ''}</td><td>− {F.money(p.amount)}</td></tr>)}
        <tr className="tot"><td>Balance due</td><td>{F.money(L.balance(j))}</td></tr></tbody></table>
      <p className="small muted" style={{ marginTop: 16 }}>Thank you for choosing {co.name}. This is a computer-generated invoice.</p>
    </div>
  </Dialog>;
}
export function QuoteTable({ q }) {
  return <table className="quote-tbl"><tbody>
    {q.lines.map(([l, v], i) => <tr key={i}><td>{l}</td><td>{F.money(v)}</td></tr>)}
    {q.discount > 0 && <tr><td>Discount</td><td>− {F.money(q.discount)}</td></tr>}
    <tr><td>GST @ {q.gstPct || 18}%</td><td>{F.money(q.gst)}</td></tr>
    <tr className="tot"><td>Total</td><td>{F.money(q.total)}</td></tr>
  </tbody></table>;
}

/* ---------- Job admin ---------- */
export function RescheduleDialog({ jobId }) {
  const { L, act } = useStore();
  const j = L.job(jobId);
  const [at, setAt] = useState(F.toInput(j.moveAt)); const [reason, setReason] = useState('');
  return <Dialog title={`Reschedule ${jobId}`} submitLabel="Reschedule" onSubmit={() => act('reschedule', { jobId, moveAt: F.fromInput(at), reason }, 'Rescheduled. Customer and team notified.')}>
    <label>New date & time<input type="datetime-local" value={at} onChange={e => setAt(e.target.value)} /></label>
    <label>Reason<input value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Customer request" /></label>
  </Dialog>;
}
export function CancelJobDialog({ jobId }) {
  const { act } = useStore();
  const [r, setR] = useState('');
  return <Dialog title={`Cancel ${jobId}`} danger submitLabel="Cancel booking" onSubmit={() => act('cancelJob', { jobId, reason: r }, 'Booking cancelled')}>
    <label>Reason (required)<textarea value={r} onChange={e => setR(e.target.value)} /></label>
  </Dialog>;
}
export function BriefDialog({ jobId }) {
  const { L, act } = useStore();
  const [t, setT] = useState(L.job(jobId).brief || '');
  return <Dialog title="Job brief" sub="Visible to the whole team" submitLabel="Save brief" onSubmit={() => act('setBrief', { jobId, text: t }, 'Brief saved')}>
    <label>Special instructions<textarea value={t} onChange={e => setT(e.target.value)} rows={5} placeholder="Fragile items, floor/lift details, parking, customer preferences…" /></label>
  </Dialog>;
}

/* ---------- New booking ---------- */
export function NewJobDialog() {
  const { d, act, now } = useStore();
  const router = useRouter(); const nav = h => router.push(h);
  const areas = [...new Set(d.jobs.flatMap(j => [j.from.area, j.to.area]))].sort();
  const [f, set, bind] = useForm({ name: '', phone: '', email: '', type: '2BHK', fromArea: '', fromAddr: '', toArea: '', toAddr: '', distanceKm: 10, moveAt: F.toInput(new Date(now() + 3 * DAY).setHours(8, 0, 0, 0)), floorsFrom: 0, liftFrom: true, floorsTo: 0, liftTo: true, vehicle: '', insurance: false, declaredValue: Pricing.declared['2BHK'], discount: 0, brief: '', advance: '', mode: 'UPI' });
  const vehicle = f.vehicle || Pricing.defaultVehicle[f.type];
  const q = Pricing.calc({ ...f, vehicle }, d.settings);
  return <Dialog title="New booking" wide submitLabel={`Confirm booking · ${F.money(q.total)}`} onSubmit={async () => {
    const r = await act('createJob', { ...f, vehicle, moveAt: F.fromInput(f.moveAt), distanceKm: Number(f.distanceKm), floorsFrom: Number(f.floorsFrom), floorsTo: Number(f.floorsTo), declaredValue: Number(f.declaredValue), discount: Number(f.discount), advance: Number(f.advance) || 0 }, r => `Booking ${r.job.id} created`);
    if (!r.error) nav('/job/' + r.job.id); return r;
  }}>
    <datalist id="areas">{areas.map(a => <option key={a} value={a} />)}</datalist>
    <div className="grid-form">
      <div>
        <div className="field-label">Customer</div>
        <label>Name<input {...bind('name')} /></label>
        <div className="grid-form"><label>Mobile<input {...bind('phone')} /></label><label>Email<input {...bind('email')} /></label></div>
        <div className="field-label">Move</div>
        <div className="grid-form">
          <label>Type<select value={f.type} onChange={e => { set('type', e.target.value); set('declaredValue', Pricing.declared[e.target.value]); set('vehicle', ''); }}>{Pricing.types.map(t => <option key={t}>{t}</option>)}</select></label>
          <label>Date & time<input type="datetime-local" {...bind('moveAt')} /></label>
          <label>From (area)<input list="areas" {...bind('fromArea')} /></label><label>To (area / city)<input list="areas" {...bind('toArea')} /></label>
          <label className="full">Pickup address<input {...bind('fromAddr')} /></label><label className="full">Drop address<input {...bind('toAddr')} /></label>
          <label>Distance (km)<input type="number" {...bind('distanceKm')} /></label>
          <label>Vehicle<select value={vehicle} onChange={e => set('vehicle', e.target.value)}>{Object.keys(Pricing.vehicles).map(v => <option key={v}>{v}</option>)}</select></label>
          <label>Pickup floor<input type="number" {...bind('floorsFrom')} /></label><label className="check" style={{ marginTop: 26 }}><input type="checkbox" {...bind('liftFrom', 'checkbox')} />Lift at pickup</label>
          <label>Drop floor<input type="number" {...bind('floorsTo')} /></label><label className="check" style={{ marginTop: 26 }}><input type="checkbox" {...bind('liftTo', 'checkbox')} />Lift at drop</label>
        </div>
      </div>
      <div>
        <div className="field-label">Quote</div>
        <div className="quote-box"><QuoteTable q={q} /></div>
        <div className="grid-form" style={{ marginTop: 12 }}>
          <label className="check"><input type="checkbox" {...bind('insurance', 'checkbox')} />Transit insurance</label><label>Declared value<input type="number" {...bind('declaredValue')} /></label>
          <label>Discount (₹)<input type="number" {...bind('discount')} /></label><span />
          <label>Advance received (₹)<input type="number" {...bind('advance')} /></label><label>Mode<select {...bind('mode')}>{PAY_MODES.map(m => <option key={m}>{m}</option>)}</select></label>
        </div>
        <label>Brief for the team<textarea {...bind('brief')} /></label>
      </div>
    </div>
  </Dialog>;
}

/* ---------- Leads ---------- */
export function LeadDialog({ id }) {
  const { L, act, now } = useStore();
  const router = useRouter(); const nav = h => router.push(h);
  const l = id ? L.lead(id) : null;
  const [f, , bind] = useForm(l ? { name: l.name, phone: l.phone, type: l.type, fromArea: l.fromArea, to: l.to, distanceKm: l.distanceKm, moveAt: F.toInput(l.moveAt), source: l.source, assignedTo: l.assignedTo, notes: l.notes } : { name: '', phone: '', type: '2BHK', fromArea: '', to: '', distanceKm: 10, moveAt: F.toInput(now() + 7 * DAY), source: 'Phone call', assignedTo: 'U03', notes: '' });
  return <Dialog title={l ? 'Edit lead' : 'New lead'} wide submitLabel={l ? 'Save' : 'Create lead'} onSubmit={async () => {
    const payload = { ...f, distanceKm: Number(f.distanceKm), moveAt: F.fromInput(f.moveAt) };
    const r = l ? await act('updateLead', { id, patch: payload }, 'Lead updated') : await act('addLead', payload, 'Lead created. Follow-up due in 1 hour.');
    if (!r.error && !l) nav('/lead/' + r.lead.id); return r;
  }}>
    <div className="grid-form">
      <label>Name<input {...bind('name')} /></label><label>Phone<input {...bind('phone')} /></label>
      <label>Move type<select {...bind('type')}>{Pricing.types.map(t => <option key={t}>{t}</option>)}</select></label><label>Preferred date<input type="datetime-local" {...bind('moveAt')} /></label>
      <label>From<input {...bind('fromArea')} /></label><label>To<input {...bind('to')} /></label>
      <label>Approx. distance (km)<input type="number" {...bind('distanceKm')} /></label><label>Source<select {...bind('source')}>{LEAD_SOURCES.map(s => <option key={s}>{s}</option>)}</select></label>
      <label>Assigned to<select {...bind('assignedTo')}>{L.staff(['ops', 'owner']).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
      <label className="full">Notes<textarea {...bind('notes')} /></label>
    </div>
  </Dialog>;
}
export function LeadCallDialog({ id }) {
  const { L, act, now } = useStore();
  const l = L.lead(id);
  const [f, set, bind] = useForm({ outcome: 'Answered', note: '', follow: F.toInput(now() + DAY) });
  return <Dialog title={`Call ${l.name}`} submitLabel="Log call" onSubmit={() => act('leadCall', { id, outcome: f.outcome, note: f.note, followUpAt: F.fromInput(f.follow) }, 'Call logged · next follow-up scheduled')}>
    <div className="contact"><div className="info-t"><b>{l.name}</b><small>{l.type} · {l.fromArea} → {l.to}</small></div><span className="phone"><Phone size={14} />{l.phone}</span></div>
    <div className="choice outcome">{['Answered', 'No answer'].map(o => <label key={o} className={f.outcome === o ? 'sel' : ''}><input type="radio" checked={f.outcome === o} onChange={() => { set('outcome', o); set('follow', F.toInput(now() + (o === 'Answered' ? DAY : 2 * HR))); }} />{o === 'Answered' ? <CheckCircle2 size={16} /> : <PhoneOff size={16} />}{o}</label>)}</div>
    <label>Notes<input {...bind('note')} placeholder="Requirements, budget, objections…" /></label>
    <label>Next follow-up<input type="datetime-local" {...bind('follow')} /></label>
  </Dialog>;
}
export function SurveyDialog({ id }) {
  const { L, act, now } = useStore();
  const [f, , bind] = useForm({ at: F.toInput(inHours(now, 24)), supId: 'U10' });
  return <Dialog title="Schedule site survey" submitLabel="Schedule" onSubmit={() => act('scheduleSurvey', { id, at: F.fromInput(f.at), supId: f.supId }, 'Survey scheduled. Supervisor notified.')}>
    <label>Date & time<input type="datetime-local" {...bind('at')} /></label>
    <label>Surveyor (ideally the future Move Captain)<select {...bind('supId')}>{L.staff('sup').filter(u => u.active).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
  </Dialog>;
}
export function QuoteDialog({ id }) {
  const { L, d, act } = useStore();
  const l = L.lead(id); const qi = l.quote?.input || {};
  const [f, set, bind] = useForm({ type: l.type, distanceKm: l.distanceKm, vehicle: qi.vehicle || Pricing.defaultVehicle[l.type], floorsFrom: l.floorsFrom || 0, floorsTo: l.floorsTo || 0, liftFrom: !!l.liftFrom, liftTo: !!l.liftTo, insurance: qi.insurance ?? l.distanceKm > 60, declaredValue: qi.declaredValue || Pricing.declared[l.type], discount: qi.discount || 0 });
  const input = { ...f, distanceKm: Number(f.distanceKm), floorsFrom: Number(f.floorsFrom), floorsTo: Number(f.floorsTo), declaredValue: Number(f.declaredValue), discount: Number(f.discount) };
  const q = Pricing.calc(input, d.settings);
  const [send, setSend] = useState(true);
  return <Dialog title={`Quote · ${l.name}`} wide submitLabel={send ? `Send quote · ${F.money(q.total)}` : 'Save draft'} onSubmit={() => act('saveQuote', { id, input, send }, send ? 'Quote sent to customer (WhatsApp/SMS in production)' : 'Draft saved')}>
    <div className="grid-form">
      <div className="grid-form" style={{ alignContent: 'start' }}>
        <label>Type<select value={f.type} onChange={e => { set('type', e.target.value); set('vehicle', Pricing.defaultVehicle[e.target.value]); set('declaredValue', Pricing.declared[e.target.value]); }}>{Pricing.types.map(t => <option key={t}>{t}</option>)}</select></label>
        <label>Distance (km)<input type="number" {...bind('distanceKm')} /></label>
        <label className="full">Vehicle<select {...bind('vehicle')}>{Object.keys(Pricing.vehicles).map(v => <option key={v}>{v}</option>)}</select></label>
        <label>Pickup floor<input type="number" {...bind('floorsFrom')} /></label><label className="check" style={{ marginTop: 26 }}><input type="checkbox" {...bind('liftFrom', 'checkbox')} />Lift</label>
        <label>Drop floor<input type="number" {...bind('floorsTo')} /></label><label className="check" style={{ marginTop: 26 }}><input type="checkbox" {...bind('liftTo', 'checkbox')} />Lift</label>
        <label className="check"><input type="checkbox" {...bind('insurance', 'checkbox')} />Insurance</label><label>Declared value<input type="number" {...bind('declaredValue')} /></label>
        <label>Discount (₹)<input type="number" {...bind('discount')} /></label>
      </div>
      <div><div className="quote-box"><QuoteTable q={q} /></div>
        <label className="check" style={{ marginTop: 12 }}><input type="checkbox" checked={send} onChange={e => setSend(e.target.checked)} />Send to customer now (follow-up in 24 h)</label>
        <p className="faint small">Every charge itemised up front, so there are no surprises on moving day.</p></div>
    </div>
  </Dialog>;
}
export function ConvertDialog({ id }) {
  const { L, act } = useStore();
  const router = useRouter(); const nav = h => router.push(h);
  const l = L.lead(id);
  const [f, , bind] = useForm({ moveAt: F.toInput(l.moveAt), fromAddr: '', toAddr: '', advance: String(Math.round((l.quote?.total || 0) * 0.2 / 100) * 100), mode: 'UPI' });
  return <Dialog title={`Convert to booking · ${l.name}`} submitLabel="Create booking" onSubmit={async () => {
    const r = await act('convertLead', { id, opts: { ...f, moveAt: F.fromInput(f.moveAt), advance: Number(f.advance) } }, r => `Won. Job ${r.job.id} created.`);
    if (!r.error) nav('/job/' + r.job.id); return r;
  }}>
    {!l.quote ? <Note tone="amber">Create a quote first.</Note> : <div className="contact"><div className="info-t"><b>{F.money(l.quote.total)}</b><small>Quote total</small></div></div>}
    <label>Move date & time<input type="datetime-local" {...bind('moveAt')} /></label>
    <label>Pickup address<input {...bind('fromAddr')} placeholder={l.fromArea} /></label>
    <label>Drop address<input {...bind('toAddr')} placeholder={l.to} /></label>
    <div className="grid-form"><label>Advance (₹)<input type="number" {...bind('advance')} /></label><label>Mode<select {...bind('mode')}>{PAY_MODES.map(m => <option key={m}>{m}</option>)}</select></label></div>
  </Dialog>;
}
export function LostDialog({ id }) {
  const { act } = useStore();
  const [r, setR] = useState('Price too high');
  return <Dialog title="Mark lead as lost" danger submitLabel="Mark lost" onSubmit={() => act('setLeadStatus', { id, status: 'Lost', reason: r }, 'Lead marked lost')}>
    <label>Reason<select value={r} onChange={e => setR(e.target.value)}>{['Price too high', 'Chose another mover', 'Plan cancelled', 'Not reachable', 'Date not available', 'Other'].map(x => <option key={x}>{x}</option>)}</select></label>
  </Dialog>;
}

/* ---------- Staff & fleet ---------- */
export function StaffDialog() {
  const { act } = useStore();
  const [f, , bind] = useForm({ name: '', role: 'crew', skill: 'Loader', phone: '', username: '', password: '' });
  return <Dialog title="Add staff login" submitLabel="Create login" onSubmit={() => act('addStaff', f, r => `${r.user.name} can now log in as “${r.user.username}”`)}>
    <div className="grid-form">
      <label>Name<input {...bind('name')} /></label><label>Phone<input {...bind('phone')} /></label>
      <label>Role<select {...bind('role')}><option value="crew">Service crew</option><option value="sup">Move Captain (supervisor)</option><option value="ops">Operations / office</option></select></label>
      {f.role === 'crew' ? <label>Skill<select {...bind('skill')}>{['Loader', 'Packer', 'Driver', 'Carpenter', 'AC Technician'].map(s => <option key={s}>{s}</option>)}</select></label> : <span />}
      <label>Username<input {...bind('username')} /></label><label>Password<input {...bind('password')} /></label>
    </div>
  </Dialog>;
}
export function StaffDetailDialog({ id }) {
  return <Dialog title="Staff performance" wide submit={false} cancelLabel="Close"><PerfBody uid={id} /></Dialog>;
}
export function VehicleDialog() {
  const { L, act } = useStore();
  const [f, , bind] = useForm({ number: '', type: 'Tata 407', driverId: '' });
  return <Dialog title="Add vehicle" submitLabel="Add vehicle" onSubmit={() => act('addVehicle', f, 'Vehicle added')}>
    <label>Registration number<input {...bind('number')} placeholder="WB-xx-X-xxxx" /></label>
    <label>Type<select {...bind('type')}>{Object.keys(Pricing.vehicles).map(v => <option key={v}>{v}</option>)}</select></label>
    <label>Default driver<select {...bind('driverId')}><option value="">None</option>{L.staff('crew').filter(u => u.skill === 'Driver').map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
  </Dialog>;
}
export function MaintDialog({ id }) {
  const { L, act } = useStore();
  const v = L.vehicle(id);
  const [n, setN] = useState('');
  if (v.maintenance) return <ConfirmDialog title={`${v.number} back in service?`} msg={`Notes: ${v.notes}`} yes="Back in service" onYes={() => act('toggleMaintenance', { id }, 'Vehicle available again')} />;
  return <Dialog title={`Send ${v.number} to maintenance`} submitLabel="Mark under maintenance" onSubmit={() => act('toggleMaintenance', { id, notes: n }, 'Vehicle marked under maintenance')}>
    <label>Notes<input value={n} onChange={e => setN(e.target.value)} placeholder="e.g. Brake service — back Monday" /></label>
  </Dialog>;
}

/* ---------- Reviews ---------- */
export function ReplyDialog({ jobId }) {
  const { L, act } = useStore();
  const j = L.job(jobId);
  const [t, setT] = useState(j.reviewReply || '');
  return <Dialog title={`Reply to ${L.name(j.customerId)}`} submitLabel="Post reply" onSubmit={() => act('replyReview', { jobId, text: t }, 'Reply posted')}>
    <div className="callout" style={{ marginBottom: 14 }}><div><Stars r={j.rating} /> “{j.review}”</div></div>
    <label>Your reply<textarea value={t} onChange={e => setT(e.target.value)} /></label>
    <div className="chips">{['Thank you for choosing Sahani Packers & Movers!', 'We are sorry for the trouble. Our Ops Manager will call you today to make this right.'].map(x => <button key={x} type="button" onClick={() => setT(x)}>{x.slice(0, 40)}…</button>)}</div>
  </Dialog>;
}
