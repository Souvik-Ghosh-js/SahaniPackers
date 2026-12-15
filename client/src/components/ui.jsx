import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { STAGES } from '@shared/logic.js';
import { useStore } from '../lib/store.jsx';
import { F } from '../lib/format.js';

export const Pill = ({ tone = 'grey', icon, children, tip }) => <span className={`pill pill-${tone}`} data-tip={tip}>{icon ? icon + ' ' : ''}{children}</span>;
const STAGE_TONE = { Confirmed: 'grey', Packing: 'amber', Loaded: 'blue', 'In Transit': 'blue', Unloaded: 'violet', Delivered: 'green', Closed: 'dark', Cancelled: 'red' };
export const StagePill = ({ s }) => <Pill tone={STAGE_TONE[s] || 'grey'}>{s}</Pill>;
export function TicketPill({ t }) {
  const { L } = useStore();
  if (t.status === 'Resolved') return <Pill tone="green" icon="✓">Resolved</Pill>;
  if (t.status === 'Acknowledged') return <Pill tone="blue">Acknowledged</Pill>;
  return L.ticketOverdue(t) ? <Pill tone="red" icon="●">Overdue</Pill> : <Pill tone="amber">Awaiting response</Pill>;
}
export function CommitPill({ c }) {
  const { L } = useStore(); const s = L.commitState(c);
  return <Pill tone={{ Open: 'blue', Overdue: 'red', Kept: 'green', 'Kept late': 'amber', Broken: 'red' }[s]} icon={{ Overdue: '⏰', Kept: '✓', Broken: '✕' }[s]}>{s}</Pill>;
}
export function LevelPill({ level }) { const { L } = useStore(); return <Pill tone={['', 'grey', 'amber', 'red'][level]}>{L.levelLabel(level)}</Pill>; }

export function Avatar({ id, size = '' }) {
  const { L } = useStore(); const n = L ? L.name(id) : id;
  const hue = [...String(id)].reduce((s, c) => s + c.charCodeAt(0), 0) * 47 % 360;
  return <span className={`avatar ${size}`} style={{ background: `hsl(${hue} 45% 92%)`, color: `hsl(${hue} 50% 30%)` }} title={n}>{F.initials(n)}</span>;
}
export function Person({ id, sub }) {
  const { L } = useStore();
  if (!id) return <span className="muted">Unassigned</span>;
  return <span className="person"><Avatar id={id} size="sm" /><span><b>{L.name(id)}</b>{sub !== false && <small>{sub || L.roleOf(id)}</small>}</span></span>;
}
export function Score({ s }) {
  if (s === null || s === undefined) return <span className="muted">—</span>;
  const t = s >= 85 ? 'green' : s >= 65 ? 'amber' : 'red';
  return <span className={`score score-${t}`} data-tip="Accountability score: answers pings on time (40%), acknowledges tickets within SLA (30%), keeps promises (30%)">{s}</span>;
}
export const Stars = ({ r }) => r ? <span className="stars" aria-label={`${r} stars`}>{'★'.repeat(r)}<span className="off">{'★'.repeat(5 - r)}</span></span> : <span className="muted">—</span>;
export function Progress({ done, total, big }) {
  const p = total ? Math.round(done / total * 100) : 0;
  return <div className={`prog ${big ? 'big' : ''}`} data-tip={`${done} of ${total}`}><div className={`prog-bar ${p === 100 ? 'ok' : ''}`} style={{ width: p + '%' }} /></div>;
}
export const Empty = ({ icon = '✓', children }) => <div className="empty"><div className="empty-ic">{icon}</div><div>{children}</div></div>;
export function Kpi({ label, value, sub, tone, to, tip, icon }) {
  const inner = <><div className="kpi-label">{icon && <span className="kpi-ic">{icon}</span>}{label}</div><div className="kpi-value">{value}</div>{sub && <div className="kpi-sub">{sub}</div>}</>;
  return to ? <Link to={to} className={`kpi ${tone ? 'kpi-' + tone : ''}`} data-tip={tip}>{inner}</Link> : <div className={`kpi ${tone ? 'kpi-' + tone : ''}`} data-tip={tip}>{inner}</div>;
}
export function Stepper({ job }) {
  if (job.status === 'Cancelled') return <div className="stepper"><Pill tone="red">Cancelled — {job.cancelReason}</Pill></div>;
  const i = STAGES.indexOf(job.status);
  return <div className="stepper">{STAGES.map((s, k) => <FragmentStep key={s} k={k} i={i} s={s} last={k === STAGES.length - 1} />)}</div>;
}
function FragmentStep({ k, i, s, last }) {
  return <><div className={`step ${k < i ? 'done' : k === i ? 'cur' : ''}`}><span className="dot">{k < i ? '✓' : k + 1}</span><span className="lbl">{s}</span></div>{!last && <span className="bar" />}</>;
}
export function Section({ title, count, actions, children, className = '' }) {
  return <section className={`card ${className}`}>
    <div className="card-head"><h2>{title}{count !== undefined && <span className="count">{count}</span>}</h2>{actions && <div className="card-act">{actions}</div>}</div>
    {children}
  </section>;
}
export function Seg({ value, options, onChange }) {
  return <div className="seg">{options.map(([k, label]) => <button key={k} type="button" className={value === k ? 'cur' : ''} onClick={() => onChange(k)}>{label}</button>)}</div>;
}

/* ---------- charts: single series, recessive grid, hover tooltips via data-tip ---------- */
const niceStep = x => { const p = Math.pow(10, Math.floor(Math.log10(Math.max(x, 1)))); const n = x / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };
export function BarChart({ data, fmt = v => v, height = 180 }) {
  const max = Math.max(1, ...data.map(d => d.value));
  const step = niceStep(max / 4), top = step * Math.ceil(max / step);
  const lines = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  return <div className="vbar" style={{ '--h': height + 'px' }} role="img" aria-label="Bar chart">
    <div className="vbar-grid">{lines.map(v => <div key={v} className="gl" style={{ bottom: v / top * 100 + '%' }}><span>{fmt(v)}</span></div>)}</div>
    <div className="vbar-cols">{data.map(d => <div key={d.label} className="vcol" data-tip={`${d.label}: ${fmt(d.value)}${d.tip ? ' · ' + d.tip : ''}`}>
      <div className="vval">{fmt(d.value)}</div><div className={`vb ${d.hl ? 'hl' : ''}`} style={{ height: d.value / top * 100 + '%' }} /><div className="vlbl">{d.label}</div></div>)}</div>
  </div>;
}
export function HBar({ data, fmt = v => v, onClick }) {
  const m = Math.max(1, ...data.map(d => d.value));
  return <div className="hbar">{data.map(d => <div key={d.label} className="hrow" data-tip={`${d.label}: ${fmt(d.value)}${d.tip ? ' · ' + d.tip : ''}`} onClick={onClick ? () => onClick(d) : undefined} style={onClick ? { cursor: 'pointer' } : undefined}>
    <div className="hl">{d.label}</div><div className="ht"><div className={`hb ${d.tone || ''}`} style={{ width: Math.max(d.value ? 1.5 : 0, d.value / m * 100) + '%' }} /></div><div className="hv">{fmt(d.value)}</div></div>)}</div>;
}

/* ---------- global tooltip for [data-tip] ---------- */
export function Tooltip() {
  const ref = useRef(null);
  useEffect(() => {
    const over = e => {
      const tip = ref.current; if (!tip) return;
      const el = e.target.closest && e.target.closest('[data-tip]');
      if (!el || !el.getAttribute('data-tip')) { tip.style.opacity = 0; return; }
      tip.textContent = el.getAttribute('data-tip'); tip.style.opacity = 1;
      const r = el.getBoundingClientRect(), tw = tip.offsetWidth;
      tip.style.left = Math.min(window.innerWidth - tw - 8, Math.max(8, r.left + r.width / 2 - tw / 2)) + 'px';
      tip.style.top = (r.top - tip.offsetHeight - 8 < 0 ? r.bottom + 8 : r.top - tip.offsetHeight - 8) + 'px';
    };
    const hide = () => { if (ref.current) ref.current.style.opacity = 0; };
    document.addEventListener('mouseover', over); document.addEventListener('scroll', hide, true);
    return () => { document.removeEventListener('mouseover', over); document.removeEventListener('scroll', hide, true); };
  }, []);
  return <div ref={ref} className="tip" />;
}

/* ---------- modal dialog shell ---------- */
export function Dialog({ title, children, onSubmit, submitLabel = 'Save', danger, wide, footer, cancelLabel = 'Cancel', submit = true }) {
  const { close } = useStore();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { const k = e => { if (e.key === 'Escape') close(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [close]);
  const handle = async e => {
    e.preventDefault();
    if (!onSubmit) return close();
    setBusy(true); setErr('');
    try {
      const r = await onSubmit();
      if (r && r.error) setErr(r.error); else if (r !== false) close();
    } finally { setBusy(false); }
  };
  return <div className="modal-back" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
    <form className={`modal ${wide ? 'wide' : ''}`} onSubmit={handle} noValidate autoComplete="off">
      <div className="modal-head"><h3>{title}</h3><button type="button" className="x" onClick={close} aria-label="Close">✕</button></div>
      <div className="modal-body">{children}</div>
      <div className="modal-err">{err}</div>
      {footer !== false && <div className="modal-foot">{footer || <><button type="button" className="btn ghost" onClick={close}>{cancelLabel}</button>{submit && <button className={`btn ${danger ? 'danger' : 'primary'}`} disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>}</>}</div>}
    </form>
  </div>;
}

// small hook for form state
export function useForm(init) {
  const [v, setV] = useState(init);
  const set = (k, val) => setV(s => ({ ...s, [k]: val }));
  const bind = (k, type) => type === 'checkbox'
    ? { checked: !!v[k], onChange: e => set(k, e.target.checked) }
    : { value: v[k] ?? '', onChange: e => set(k, e.target.value) };
  return [v, set, bind, setV];
}
