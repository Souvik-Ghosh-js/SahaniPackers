/* ============================================================
   Shared business rules — imported by BOTH the Node server
   and the React client so they always agree.
   ============================================================ */
export const DAY = 864e5, HR = 36e5, MIN = 6e4;
export const STAGES = ['Confirmed', 'Packing', 'Loaded', 'In Transit', 'Unloaded', 'Delivered', 'Closed'];
export const CHECKS = ['packed', 'loaded', 'unloaded', 'delivered'];
export const CHECK_LABEL = { packed: 'Packed', loaded: 'Loaded', unloaded: 'Unloaded', delivered: 'Delivered' };
export const ROLE_LABEL = { owner: 'Owner', ops: 'Operations', sup: 'Move Captain', crew: 'Service Crew', customer: 'Customer' };
export const TICKET_TYPES = ['Callback', 'Complaint', 'Delay', 'Missing item', 'Damage', 'Billing'];
export const LEAD_STATUSES = ['New', 'Contacted', 'Survey Scheduled', 'Quoted', 'Won', 'Lost'];
export const LEAD_SOURCES = ['Website', 'Google', 'JustDial', 'Referral', 'Walk-in', 'Facebook', 'Phone call'];
export const PAY_MODES = ['UPI', 'Cash', 'Bank transfer', 'Card'];

/* ---------- Pricing engine ---------- */
export const Pricing = {
  vehicles: {
    'Tata Ace': { local: 2500, perKm: 18 },
    'Tata 407': { local: 4500, perKm: 28 },
    '14 ft Truck': { local: 7000, perKm: 38 },
    '20 ft Container': { local: 12000, perKm: 52 },
    'Car Carrier': { local: 6000, perKm: 24 },
  },
  types: ['1BHK', '2BHK', '3BHK', '4BHK', 'Office', 'Car Transport'],
  packing: { '1BHK': 4500, '2BHK': 7500, '3BHK': 11000, '4BHK': 15000, 'Office': 14000, 'Car Transport': 1500 },
  crewSize: { '1BHK': 3, '2BHK': 4, '3BHK': 5, '4BHK': 6, 'Office': 5, 'Car Transport': 1 },
  defaultVehicle: { '1BHK': 'Tata 407', '2BHK': '14 ft Truck', '3BHK': '20 ft Container', '4BHK': '20 ft Container', 'Office': '20 ft Container', 'Car Transport': 'Car Carrier' },
  declared: { '1BHK': 150000, '2BHK': 300000, '3BHK': 500000, '4BHK': 700000, 'Office': 600000, 'Car Transport': 900000 },
  calc(o, settings) {
    const labourRate = (settings && settings.labourRate) || 900;
    const gstPct = (settings && settings.gst) || 18;
    const km = Math.max(1, Number(o.distanceKm) || 1);
    const intercity = km > 60;
    const vehicle = this.vehicles[o.vehicle] ? o.vehicle : this.defaultVehicle[o.type] || 'Tata 407';
    const veh = this.vehicles[vehicle];
    const lines = [];
    lines.push(['Packing material & packing', this.packing[o.type] || 5000]);
    const crew = this.crewSize[o.type] || 3, days = intercity ? 2 : 1;
    lines.push([`Labour (${crew} crew × ${days} day${days > 1 ? 's' : ''} @ ₹${labourRate})`, crew * days * labourRate]);
    const transport = intercity ? Math.round(km * veh.perKm / 100) * 100 : veh.local + Math.max(0, km - 15) * Math.round(veh.perKm * 1.5);
    lines.push([`Transport — ${vehicle} (${intercity ? km + ' km' : 'local, ' + km + ' km'})`, transport]);
    const stairs = (o.liftFrom ? 0 : Number(o.floorsFrom) || 0) + (o.liftTo ? 0 : Number(o.floorsTo) || 0);
    if (stairs > 0) lines.push([`Floor charges (${stairs} floor${stairs > 1 ? 's' : ''} without lift @ ₹400)`, stairs * 400]);
    if (o.insurance) lines.push([`Transit insurance (2% of ₹${Number(o.declaredValue || 0).toLocaleString('en-IN')})`, Math.round((Number(o.declaredValue) || 0) * 0.02)]);
    const subtotal = lines.reduce((s, l) => s + l[1], 0);
    const discount = Math.min(subtotal, Number(o.discount) || 0);
    const gst = Math.round((subtotal - discount) * gstPct / 100);
    return { lines, subtotal, discount, gst, gstPct, total: subtotal - discount + gst, input: { ...o, vehicle } };
  },
};

/* ---------- Selectors: pure reads over the data ----------
   ctx = { d: <data>, now: () => timestamp }                 */
export function createSelectors(ctx) {
  const S = {
    get d() { return ctx.d; },
    now: () => ctx.now(),
    user: id => ctx.d.users.find(u => u.id === id),
    cust: id => ctx.d.customers.find(c => c.id === id),
    job: id => ctx.d.jobs.find(j => j.id === id),
    lead: id => ctx.d.leads.find(l => l.id === id),
    ticket: id => ctx.d.tickets.find(t => t.id === id),
    vehicle: id => ctx.d.vehicles.find(v => v.id === id),
    name(id) {
      if (!id) return '—';
      if (id === 'system') return 'System';
      if (id.startsWith('CU-')) { const c = S.cust(id); return c ? c.name : 'Customer'; }
      const u = S.user(id); return u ? u.name : id;
    },
    roleOf(id) {
      if (!id) return '';
      if (id === 'system') return 'Automation';
      if (id.startsWith('CU-')) return 'Customer';
      const u = S.user(id); return u ? (u.title || ROLE_LABEL[u.role]) : '';
    },
    phoneOf(id) { if (!id) return ''; if (id.startsWith('CU-')) { const c = S.cust(id); return c ? c.phone : ''; } const u = S.user(id); return u ? u.phone : ''; },
    staff(role) { return ctx.d.users.filter(u => (!role || (Array.isArray(role) ? role.includes(u.role) : u.role === role))); },

    dayStart(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); },
    sameDay(a, b) { return S.dayStart(a) === S.dayStart(b); },
    isToday(ts) { return S.sameDay(ts, ctx.now()); },

    chainUser(level, t) {
      const st = ctx.d.settings; const j = S.job(t.jobId);
      if (level === 1) return (j && j.captainId) || st.opsId;
      if (level === 2) return st.opsId;
      return st.ownerAvailable ? 'U01' : st.delegateId;
    },
    levelLabel(level) { return ['', 'L1 · Move Captain', 'L2 · Ops Manager', ctx.d.settings.ownerAvailable ? 'L3 · Owner' : 'L3 · Owner (delegated)'][level] || ''; },

    paid: j => j.payments.reduce((s, p) => s + p.amount, 0),
    balance: j => Math.max(0, j.amount - S.paid(j)),
    items(j) {
      const ok = j.items.filter(i => i.status !== 'missing');
      const c = { total: j.items.length, active: ok.length, missing: j.items.length - ok.length, damaged: j.items.filter(i => i.status === 'damaged').length };
      CHECKS.forEach(k => { c[k] = ok.filter(i => i.chk[k + 'At']).length; });
      return c;
    },
    activeCheck: j => ({ Confirmed: ['packed'], Packing: ['packed', 'loaded'], Loaded: ['loaded'], 'In Transit': ['unloaded'], Unloaded: ['delivered'] }[j.status] || []),
    jobTickets: (j, openOnly) => ctx.d.tickets.filter(t => t.jobId === j.id && (!openOnly || t.status !== 'Resolved')),
    stageGate(j) {
      const i = STAGES.indexOf(j.status);
      if (j.status === 'Cancelled' || i < 0 || i >= STAGES.length - 1) return { next: null, ok: false, reasons: [] };
      const next = STAGES[i + 1]; const r = []; const c = S.items(j);
      if (next === 'Packing') {
        if (!j.captainId) r.push('Assign a Move Captain');
        if (!j.vehicleId) r.push('Assign a vehicle');
        if (!j.crewIds.length) r.push('Assign at least one crew member');
        if (j.handover && !j.handover.acceptedAt) r.push('Pending captain handover must be accepted');
      }
      if (next === 'Loaded') {
        if (c.packed < c.active) r.push(`${c.active - c.packed} item(s) not scanned as packed`);
        if (c.loaded < c.active) r.push(`${c.active - c.loaded} item(s) not scanned onto the vehicle — scan them or mark missing`);
      }
      if (next === 'Unloaded' && c.unloaded < c.active) r.push(`${c.active - c.unloaded} item(s) not scanned at unloading — scan them or mark missing`);
      if (next === 'Delivered' && c.delivered < c.active) r.push(`${c.active - c.delivered} item(s) not yet verified by the customer (or use the customer's OTP)`);
      if (next === 'Closed') {
        if (S.balance(j) > 0) r.push(`Balance ₹${S.balance(j).toLocaleString('en-IN')} pending`);
        const open = S.jobTickets(j, true).length; if (open) r.push(`${open} open ticket(s) must be resolved`);
      }
      return { next, ok: r.length === 0, reasons: r };
    },
    commitState(c) {
      if (c.status === 'Open') return c.dueAt <= ctx.now() ? 'Overdue' : 'Open';
      if (c.status === 'Kept') return c.closedAt <= c.dueAt ? 'Kept' : 'Kept late';
      return 'Broken';
    },
    ticketOverdue: t => t.status === 'Open' && t.slaDueAt <= ctx.now(),
    occupied(j) { const s = S.dayStart(j.moveAt); return [s, Math.max(j.deliveryAt, s + DAY - 1)]; },
    busy(uid, ts, excludeId) {
      const d0 = S.dayStart(ts), d1 = d0 + DAY - 1;
      return ctx.d.jobs.find(j => j.id !== excludeId && !['Closed', 'Cancelled', 'Delivered'].includes(j.status) && (j.captainId === uid || j.crewIds.includes(uid)) && (([a, b]) => a <= d1 && b >= d0)(S.occupied(j))) || null;
    },
    vehicleBusy(vid, ts, excludeId) {
      const d0 = S.dayStart(ts), d1 = d0 + DAY - 1;
      return ctx.d.jobs.find(j => j.id !== excludeId && j.vehicleId === vid && !['Closed', 'Cancelled', 'Delivered', 'Unloaded'].includes(j.status) && (([a, b]) => a <= d1 && b >= d0)(S.occupied(j))) || null;
    },
    vehicleStatus(v) {
      if (v.maintenance) return { label: 'Maintenance', tone: 'grey' };
      const j = S.vehicleBusy(v.id, ctx.now());
      if (j && ['Packing', 'Loaded', 'In Transit'].includes(j.status)) return { label: 'On job ' + j.id, tone: 'blue', job: j };
      if (j) return { label: 'Booked today · ' + j.id, tone: 'amber', job: j };
      return { label: 'Available', tone: 'green' };
    },
    checkedIn(uid) { const now = ctx.now(); return ctx.d.attendance.find(a => a.userId === uid && S.sameDay(a.at, now) && a.at <= now) || null; },
    jobsOf: uid => ctx.d.jobs.filter(j => j.captainId === uid || j.crewIds.includes(uid) || (j.handover && !j.handover.acceptedAt && j.handover.toId === uid)),
    isActive: j => ['Packing', 'Loaded', 'In Transit', 'Unloaded'].includes(j.status),

    staffStats(uid) {
      const d = ctx.d;
      const pings = d.pings.filter(p => p.toId === uid && p.status !== 'Pending');
      const pOn = pings.filter(p => p.status === 'Acknowledged');
      const pAvg = pOn.length ? pOn.reduce((s, p) => s + (p.ackAt - p.createdAt), 0) / pOn.length / MIN : null;
      const tAck = d.tickets.filter(t => t.ackBy === uid);
      const tOn = tAck.filter(t => t.ackOnTime).length;
      const tMiss = d.tickets.reduce((s, t) => s + t.escalations.filter(e => e.fromId === uid && !e.reopened).length, 0);
      const tLate = tAck.length - tOn;
      const cs = d.commitments.filter(c => c.byId === uid);
      const st = cs.map(c => S.commitState(c));
      const n = k => st.filter(s => s === k).length;
      const cKept = n('Kept'), cLate = n('Kept late'), cBroken = n('Broken'), cOver = n('Overdue'), cOpen = n('Open');
      const pingRate = pings.length ? pOn.length / pings.length : null;
      const tDen = tOn + tLate + tMiss; const ticketRate = tDen ? tOn / tDen : null;
      const cDen = cKept + cLate + cBroken + cOver; const commitRate = cDen ? cKept / cDen : null;
      const parts = [[pingRate, 40], [ticketRate, 30], [commitRate, 30]].filter(p => p[0] !== null);
      const score = parts.length ? Math.round(parts.reduce((s, p) => s + p[0] * p[1], 0) / parts.reduce((s, p) => s + p[1], 0) * 100) : null;
      const jobs = d.jobs.filter(j => j.captainId === uid || j.crewIds.includes(uid));
      const rated = jobs.filter(j => j.rating && j.captainId === uid);
      return {
        pings: { total: pings.length, onTime: pOn.length, missed: pings.length - pOn.length, avgMin: pAvg, rate: pingRate, pending: d.pings.filter(p => p.toId === uid && p.status === 'Pending').length },
        tickets: { acked: tAck.length, onTime: tOn, late: tLate, escalatedAway: tMiss, rate: ticketRate, open: d.tickets.filter(t => t.assignedTo === uid && t.status !== 'Resolved').length },
        commits: { total: cs.length, kept: cKept, late: cLate, broken: cBroken, overdue: cOver, open: cOpen, rate: commitRate },
        score, jobs: jobs.length,
        rating: rated.length ? rated.reduce((s, j) => s + j.rating, 0) / rated.length : null,
      };
    },
  };
  return S;
}
