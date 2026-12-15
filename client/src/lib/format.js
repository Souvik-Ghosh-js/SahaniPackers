import { DAY, HR, MIN } from '@shared/logic.js';

// `now` is injected by the store so relative times follow the (simulated) server clock
let nowFn = () => Date.now();
export const setNow = fn => { nowFn = fn; };
const dayStart = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };

export const F = {
  money: n => '₹' + Math.round(n || 0).toLocaleString('en-IN'),
  moneyK: n => n >= 1e7 ? '₹' + (n / 1e7).toFixed(2) + ' Cr' : n >= 1e5 ? '₹' + (n / 1e5).toFixed(2) + ' L' : n >= 1e3 ? '₹' + (n / 1e3).toFixed(1) + 'k' : '₹' + Math.round(n || 0),
  date: ts => ts ? new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—',
  day: ts => ts ? new Date(ts).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : '—',
  time: ts => ts ? new Date(ts).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '—',
  dt: ts => ts ? new Date(ts).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—',
  smart(ts) {
    if (!ts) return '—';
    const d = dayStart(ts), t = dayStart(nowFn());
    if (d === t) return 'Today ' + F.time(ts);
    if (d === t + DAY) return 'Tomorrow ' + F.time(ts);
    if (d === t - DAY) return 'Yesterday ' + F.time(ts);
    return F.dt(ts);
  },
  rel(ts) {
    if (!ts) return '—';
    const diff = ts - nowFn(), a = Math.abs(diff), fut = diff > 0;
    let s;
    if (a < MIN) return fut ? 'in <1 min' : 'just now';
    if (a < HR) s = Math.round(a / MIN) + ' min';
    else if (a < DAY) { const h = Math.floor(a / HR), m = Math.round((a % HR) / MIN); s = h + ' h' + (m && h < 6 ? ' ' + m + ' m' : ''); }
    else { const n = Math.round(a / DAY); s = n + ' day' + (n > 1 ? 's' : ''); }
    return fut ? 'in ' + s : s + ' ago';
  },
  dur: ms => { const m = Math.round(Math.abs(ms) / MIN); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' m'; },
  pct: (v, d = 0) => v === null || v === undefined || isNaN(v) ? '—' : (v * 100).toFixed(d) + '%',
  mins: m => m === null || m === undefined ? '—' : m < 1 ? '<1 min' : m.toFixed(1) + ' min',
  initials: n => String(n || '?').replace(/^(Mr\.|Sk\.)\s*/, '').split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase(),
  toInput(ts) { const d = new Date(ts); const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; },
  fromInput: s => s ? new Date(s).getTime() : null,
};

export function downloadCsv(filename, rows) {
  const out = rows.map(r => r.map(v => { const s = String(v === null || v === undefined ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n');
  const blob = new Blob(['\ufeff' + out], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
}
