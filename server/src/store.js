/* ============================================================
   In-memory store + every business action + escalation engine.
   No database: data lives in server memory (seeded at start).
   Replace this module with a DB layer later — routes stay the same.
   ============================================================ */
import { DAY, HR, MIN, STAGES, CHECKS, CHECK_LABEL, ROLE_LABEL, Pricing, createSelectors } from '../../shared/logic.js';
import { Seed } from './seed.js';

export const DB = {
  d: null,
  version: 1,
  init() { this.d = Seed.generate(); this.version++; this.tick(); },
  save() {
    if (this.d.notifications.length > 1500) this.d.notifications = this.d.notifications.slice(-1200);
    if (this.d.activity.length > 3000) this.d.activity = this.d.activity.slice(-2500);
    this.version++;
  },
  reset() { this.init(); },
  now() { return Date.now() + (this.d.clockOffset || 0); },
  advanceClock(min) { this.d.clockOffset = (this.d.clockOffset || 0) + min * MIN; this.tick(); this.save(); },
  resetClock() { this.d.clockOffset = 0; this.save(); },
  id(p) { return Seed.nextId(this.d, p); },

  /* ---------- logging & notifications ---------- */
  act(by, text, jobId, at) { this.d.activity.push({ at: at || this.now(), by, text, jobId: jobId || null }); },
  logJob(jobId, by, text, at) {
    const j = this.job(jobId); if (!j) return;
    j.timeline.push({ at: at || this.now(), by, text });
    this.act(by, text, jobId, at);
  },
  notify(userId, text, link, at) {
    if (!userId) return;
    this.d.notifications.push({ id: this.id('NT'), userId, text, link: link || '', at: at || this.now(), read: false });
  },
  notifsFor(uid) { return this.d.notifications.filter(n => n.userId === uid).sort((a, b) => b.at - a.at); },
  markRead(id) { const n = this.d.notifications.find(x => x.id === id); if (n) n.read = true; this.save(); },
  markAllRead(uid) { this.d.notifications.forEach(n => { if (n.userId === uid) n.read = true; }); this.save(); },

  /* ============================================================
     ESCALATION ENGINE — runs every few seconds on the server.
     Nothing waits on a human remembering to follow up.
     ============================================================ */
  tick() {
    const now = this.now(); const S = this.d.settings; let changed = false;
    for (const t of this.d.tickets) {
      if (t.status !== 'Open') continue;
      while (t.slaDueAt <= now && t.level < 3) {
        const from = t.assignedTo; const at = t.slaDueAt;
        t.level++;
        const to = this.chainUser(t.level, t);
        t.escalations.push({ at, fromId: from, toId: to, level: t.level });
        t.assignedTo = to; t.slaDueAt = at + S.ticketSlaMin * MIN;
        this.notify(to, `⚠ Escalated to you: "${t.subject}" (${t.id}). ${this.name(from)} did not respond within ${S.ticketSlaMin} min.`, `#/tickets?open=${t.id}`, at);
        this.notify(from, `Ticket ${t.id} was escalated to ${this.name(to)} because you did not acknowledge it in time. This is counted in your response score.`, `#/tickets?open=${t.id}`, at);
        this.notify(t.customerId, `Your request ${t.id} has been escalated to ${this.name(to)} (${this.roleOf(to)}). You will get a call shortly.`, '#/help', at);
        this.logJob(t.jobId, 'system', `Ticket ${t.id} auto-escalated to ${this.levelLabel(t.level)}: ${this.name(from)} → ${this.name(to)}`, at);
        changed = true;
      }
      if (t.level === 3 && t.slaDueAt <= now && !t.criticalNotified) {
        t.criticalNotified = true;
        ['U01', S.opsId, S.delegateId].filter((v, i, a) => a.indexOf(v) === i).forEach(u => this.notify(u, `🔴 CRITICAL: "${t.subject}" (${t.id}) is overdue at the top escalation level. Customer is waiting.`, `#/tickets?open=${t.id}`, t.slaDueAt));
        changed = true;
      }
    }
    for (const p of this.d.pings) {
      if (p.status === 'Pending' && p.dueAt <= now) {
        p.status = 'Missed';
        this.notify(p.fromId, `📵 ${this.name(p.toId)} did not acknowledge your ping within ${S.pingSlaMin} min: "${p.message}"`, '#/pings', p.dueAt);
        const j = this.job(p.jobId);
        if (j && j.captainId && j.captainId !== p.fromId && j.captainId !== p.toId) this.notify(j.captainId, `📵 ${this.name(p.toId)} is not responding (job ${j.id}). Consider a replacement.`, `#/job/${j.id}`, p.dueAt);
        this.act('system', `Ping ${p.id} to ${this.name(p.toId)} marked MISSED`, p.jobId, p.dueAt);
        changed = true;
      }
    }
    for (const c of this.d.commitments) {
      if (c.status === 'Open' && c.dueAt <= now && !c.overdueNotified) {
        c.overdueNotified = true;
        this.notify(c.byId, `⏰ Your promise to ${this.name(c.customerId)} is overdue: "${c.text}"`, '#/commitments', c.dueAt);
        if (c.byId !== 'U01') this.notify('U01', `⏰ Promise overdue — ${this.name(c.byId)} → ${this.name(c.customerId)}: "${c.text}"`, '#/commitments', c.dueAt);
        if (c.byId !== S.opsId) this.notify(S.opsId, `⏰ Promise overdue — ${this.name(c.byId)} → ${this.name(c.customerId)}: "${c.text}"`, '#/commitments', c.dueAt);
        changed = true;
      }
    }
    if (changed) this.save();
    return changed;
  },

  /* ============================================================
     ACTIONS
     ============================================================ */
  // ----- tickets / callbacks -----
  raiseTicket({ jobId, type, subject, message, raisedBy, itemId, priority }) {
    const j = this.job(jobId); if (!j) return { error: 'Job not found' };
    if (!subject) return { error: 'Please enter a subject' };
    const now = this.now(), S = this.d.settings;
    let level = 1, to = j.captainId;
    if (!to) { level = 2; to = S.opsId; }
    const t = { id: this.id('T'), jobId, customerId: j.customerId, type, priority: priority || (['Missing item', 'Damage', 'Delay'].includes(type) ? 'High' : 'Normal'), subject, message: message || '', raisedBy, createdAt: now, level, assignedTo: to, slaDueAt: now + S.ticketSlaMin * MIN, ackAt: null, ackBy: null, ackNote: '', ackOnTime: false, resolvedAt: null, resolvedBy: null, resolution: '', status: 'Open', escalations: [], itemId: itemId || null };
    this.d.tickets.push(t);
    this.notify(to, `🔔 New ${type.toLowerCase()} request from ${this.name(j.customerId)} (${j.id}): "${subject}". Acknowledge within ${S.ticketSlaMin} min.`, `#/tickets?open=${t.id}`);
    if (raisedBy !== j.customerId) this.notify(j.customerId, `A request was logged for you: "${subject}" (${t.id}). ${this.name(to)} will respond within ${S.ticketSlaMin} min.`, '#/help');
    this.logJob(jobId, raisedBy, `${type} request ${t.id} raised: "${subject}" → ${this.name(to)} (${this.levelLabel(level)})`);
    this.save();
    return { ok: true, ticket: t };
  },
  ackTicket(id, { mode, promiseAt, note }, by) {
    const t = this.ticket(id); if (!t) return { error: 'Ticket not found' };
    if (t.status !== 'Open') return { error: 'Ticket already acknowledged' };
    const now = this.now();
    t.status = 'Acknowledged'; t.ackAt = now; t.ackBy = by; t.ackOnTime = now <= t.slaDueAt;
    if (mode === 'promise') {
      if (!promiseAt || promiseAt <= now) return { error: 'Promise time must be in the future' };
      t.ackNote = `Promised to call back by ${new Date(promiseAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}${note ? ' — ' + note : ''}`;
      this.addCommitment({ jobId: t.jobId, text: `Call back re: ${t.subject}`, dueAt: promiseAt, byId: by, source: 'ticket' }, true);
    } else {
      t.ackNote = 'Called the customer' + (note ? ' — ' + note : '');
      this.d.calls.push({ id: this.id('CL'), fromId: by, toId: t.customerId, jobId: t.jobId, at: now, outcome: 'Answered', note: 'Re: ' + t.id });
    }
    if (t.assignedTo !== by) t.ackNote += ` (taken over from ${this.name(t.assignedTo)})`;
    t.assignedTo = by;
    this.notify(t.customerId, `${this.name(by)} (${this.roleOf(by)}) acknowledged your request ${t.id}: ${t.ackNote}`, '#/help');
    this.logJob(t.jobId, by, `Acknowledged ticket ${t.id}${t.ackOnTime ? '' : ' (after SLA)'}: ${t.ackNote}`);
    this.save();
    return { ok: true };
  },
  resolveTicket(id, resolution, by, opts = {}) {
    const t = this.ticket(id); if (!t) return { error: 'Ticket not found' };
    if (!resolution) return { error: 'Please describe the resolution' };
    if (t.status === 'Open') { t.ackAt = this.now(); t.ackBy = by; t.ackOnTime = this.now() <= t.slaDueAt; t.ackNote = 'Resolved directly'; }
    t.status = 'Resolved'; t.resolvedAt = this.now(); t.resolvedBy = by; t.resolution = resolution;
    if (opts.itemFound && t.itemId) {
      const j = this.job(t.jobId); const it = j.items.find(i => i.id === t.itemId);
      if (it) { it.status = 'ok'; ['packed', 'loaded', 'unloaded'].forEach(k => { if (!it.chk[k + 'At']) it.chk[k + 'At'] = this.now(); }); if (STAGES.indexOf(j.status) >= 5) it.chk.deliveredAt = this.now(); this.logJob(j.id, by, `Item ${it.tag} (${it.name}) found and delivered`); }
    }
    this.notify(t.customerId, `Your request ${t.id} was resolved by ${this.name(by)}: ${resolution}. Not satisfied? You can re-open it.`, '#/help');
    this.logJob(t.jobId, by, `Resolved ticket ${t.id}: ${resolution}`);
    this.save();
    return { ok: true };
  },
  reopenTicket(id, reason, by) {
    const t = this.ticket(id); if (!t) return { error: 'Ticket not found' };
    const S = this.d.settings, now = this.now();
    t.status = 'Open'; t.level = 2; t.escalations.push({ at: now, fromId: t.assignedTo, toId: S.opsId, level: 2, reopened: true });
    t.assignedTo = S.opsId; t.slaDueAt = now + S.ticketSlaMin * MIN; t.ackAt = null; t.ackBy = null; t.resolvedAt = null; t.criticalNotified = false;
    t.message += `\n\nRe-opened: ${reason || 'Customer not satisfied'}`;
    t.reopened = (t.reopened || 0) + 1;
    this.notify(S.opsId, `↩ Ticket ${t.id} re-opened by ${this.name(by)}: ${reason || ''}`, `#/tickets?open=${t.id}`);
    this.logJob(t.jobId, by, `Re-opened ticket ${t.id}: ${reason || ''}`);
    this.save(); return { ok: true };
  },
  reassignTicket(id, toId, by) {
    const t = this.ticket(id); if (!t || !toId) return { error: 'Choose a person' };
    const from = t.assignedTo; t.assignedTo = toId; t.slaDueAt = Math.max(t.slaDueAt, this.now() + this.d.settings.ticketSlaMin * MIN);
    this.notify(toId, `Ticket ${t.id} assigned to you by ${this.name(by)}: "${t.subject}"`, `#/tickets?open=${t.id}`);
    this.logJob(t.jobId, by, `Ticket ${t.id} reassigned ${this.name(from)} → ${this.name(toId)}`);
    this.save(); return { ok: true };
  },

  // ----- pings (crew call acknowledgement) -----
  sendPing(fromId, toId, jobId, message) {
    if (!toId) return { error: 'Choose who to ping' };
    if (!message) return { error: 'Enter a message' };
    const now = this.now();
    const p = { id: this.id('P'), fromId, toId, jobId: jobId || null, message, createdAt: now, dueAt: now + this.d.settings.pingSlaMin * MIN, ackAt: null, status: 'Pending', reply: '' };
    this.d.pings.push(p);
    this.notify(toId, `📣 ${this.name(fromId)}: "${message}" — tap Acknowledge within ${this.d.settings.pingSlaMin} min`, '#/home');
    this.act(fromId, `Pinged ${this.name(toId)}: ${message}`, jobId);
    this.save(); return { ok: true, ping: p };
  },
  ackPing(id, reply, by) {
    const p = this.d.pings.find(x => x.id === id); if (!p) return { error: 'Not found' };
    if (p.ackAt) return { error: 'Already acknowledged' };
    p.ackAt = this.now(); p.reply = reply || 'OK';
    const late = p.status === 'Missed';
    if (!late) p.status = 'Acknowledged';
    this.notify(p.fromId, `${late ? '⌛ Late reply' : '✅'} ${this.name(p.toId)} acknowledged: "${p.reply}" (re: ${p.message})`, '#/pings');
    this.act(by, `Acknowledged ping ${p.id}${late ? ' (late)' : ''}: ${p.reply}`, p.jobId);
    this.save(); return { ok: true, late };
  },

  // ----- call log -----
  logCall(fromId, toId, jobId, outcome, note) {
    const now = this.now();
    this.d.calls.push({ id: this.id('CL'), fromId, toId, jobId: jobId || null, at: now, outcome, note: note || '' });
    let auto = null;
    const isCust = fromId.startsWith('CU-');
    if (outcome === 'No answer') {
      if (isCust && jobId) {
        const r = this.raiseTicket({ jobId, type: 'Callback', subject: `Missed call — customer tried calling ${this.name(toId)}`, message: `Customer called ${this.name(toId)} (${this.roleOf(toId)}) and got no answer. Call back.`, raisedBy: fromId });
        auto = { kind: 'ticket', ticket: r.ticket };
      } else if (!isCust && toId && !toId.startsWith('CU-')) {
        const r = this.sendPing(fromId, toId, jobId, `Missed call from ${this.name(fromId)} — call back now`);
        auto = { kind: 'ping', ping: r.ping };
      }
    }
    this.act(fromId, `Call to ${this.name(toId)}: ${outcome}${note ? ' — ' + note : ''}`, jobId);
    if (jobId && !isCust) this.logJob(jobId, fromId, `📞 Called ${this.name(toId)} — ${outcome}${note ? ': ' + note : ''}`);
    this.save();
    return { ok: true, auto };
  },

  // ----- commitments -----
  addCommitment({ jobId, text, dueAt, byId, source }, noSave) {
    const j = this.job(jobId); if (!j) return { error: 'Choose a job' };
    if (!text) return { error: 'Describe the promise' };
    if (!dueAt) return { error: 'Choose a due time' };
    const c = { id: this.id('C'), jobId, customerId: j.customerId, text, byId, createdAt: this.now(), dueAt, status: 'Open', closedAt: null, source: source || 'manual', overdueNotified: false };
    this.d.commitments.push(c);
    this.notify(j.customerId, `${this.name(byId)} promised: "${text}" by ${new Date(dueAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}`, '#/home');
    this.logJob(jobId, byId, `Promise logged: "${text}" (due ${new Date(dueAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })})`);
    if (!noSave) this.save();
    return { ok: true, commitment: c };
  },
  closeCommitment(id, status, by) {
    const c = this.d.commitments.find(x => x.id === id); if (!c) return { error: 'Not found' };
    c.status = status; c.closedAt = this.now(); c.closedBy = by;
    const st = this.commitState(c);
    if (status === 'Kept') this.notify(c.customerId, `✅ Promise fulfilled: "${c.text}"`, '#/home');
    this.logJob(c.jobId, by, `Promise ${st.toLowerCase()}: "${c.text}"`);
    this.save(); return { ok: true, state: st };
  },

  // ----- jobs -----
  createJob(o, by) {
    if (!o.name || !o.phone) return { error: 'Customer name and mobile are required' };
    if (!o.moveAt) return { error: 'Choose the move date' };
    let c = this.d.customers.find(x => x.phone.replace(/\D/g, '') === String(o.phone).replace(/\D/g, ''));
    if (!c) { c = { id: this.id('CU'), name: o.name, phone: o.phone, email: o.email || '' }; this.d.customers.push(c); }
    const km = Number(o.distanceKm) || 10; const intercity = km > 60;
    const quote = o.quote || Pricing.calc({ type: o.type, distanceKm: km, vehicle: o.vehicle || Pricing.defaultVehicle[o.type], floorsFrom: o.floorsFrom, floorsTo: o.floorsTo, liftFrom: o.liftFrom, liftTo: o.liftTo, insurance: o.insurance, declaredValue: o.declaredValue || Pricing.declared[o.type], discount: o.discount }, this.d.settings);
    const j = {
      id: this.id('SPM'), customerId: c.id, leadId: o.leadId || null, type: o.type,
      from: { addr: o.fromAddr || o.fromArea, area: o.fromArea, floor: Number(o.floorsFrom) || 0, lift: !!o.liftFrom },
      to: { addr: o.toAddr || o.toArea, area: o.toArea, floor: Number(o.floorsTo) || 0, lift: !!o.liftTo },
      intercity, distanceKm: km, vehicleType: quote.input.vehicle, moveAt: o.moveAt,
      deliveryAt: o.moveAt + (intercity ? (Math.ceil(km / 450) + 1) * DAY + 2 * HR : 7 * HR),
      status: 'Confirmed', captainId: null, crewIds: [], vehicleId: null, quote, amount: quote.total, payments: [],
      items: Seed.makeItems(o.type), timeline: [], notes: [], handover: null, brief: o.brief || '', deliveryOtp: String(1000 + Math.floor(Math.random() * 9000)),
      rating: null, review: '', reviewAt: null, reviewReply: '', reviewRequestedAt: null, createdAt: this.now(), insurance: !!o.insurance, declaredValue: Number(o.declaredValue) || 0, cancelReason: '',
    };
    this.d.jobs.push(j);
    this.logJob(j.id, by, `Booking confirmed. Quote ₹${j.amount.toLocaleString('en-IN')} accepted.`);
    if (Number(o.advance) > 0) this.addPayment(j.id, { amount: Number(o.advance), mode: o.mode || 'UPI', ref: '' }, by, true);
    this.notify(c.id, `Booking ${j.id} confirmed for ${new Date(o.moveAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}. Login with booking ID + mobile to track everything.`, '#/home');
    this.save();
    return { ok: true, job: j };
  },
  assignTeam(jobId, { captainId, crewIds, vehicleId }, by) {
    const j = this.job(jobId); if (!j) return { error: 'Job not found' };
    const started = STAGES.indexOf(j.status) >= 1;
    if (captainId && j.captainId && captainId !== j.captainId && started) return { error: 'Move already started — use "Transfer captaincy" so the new captain formally accepts the handover.' };
    const changes = [];
    if (captainId !== undefined && captainId !== j.captainId) {
      const old = j.captainId; j.captainId = captainId || null;
      changes.push(`Move Captain: ${this.name(old)} → ${this.name(captainId)}`);
      if (captainId) {
        this.notify(captainId, `You are the Move Captain for ${j.id} (${this.name(j.customerId)}) on ${new Date(j.moveAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}. You own this move end-to-end.`, `#/job/${j.id}`);
        this.notify(j.customerId, `Your Move Captain is ${this.name(captainId)} — one point of contact from packing to delivery.`, '#/home');
        this.d.tickets.filter(t => t.jobId === j.id && t.status === 'Open' && t.level === 1).forEach(t => { t.assignedTo = captainId; });
      }
    }
    if (crewIds) {
      const added = crewIds.filter(x => !j.crewIds.includes(x)), removed = j.crewIds.filter(x => !crewIds.includes(x));
      j.crewIds = crewIds.slice();
      added.forEach(u => this.notify(u, `You are assigned to job ${j.id} on ${new Date(j.moveAt).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} — ${j.from.area} → ${j.to.area}`, '#/home'));
      if (added.length) changes.push('Crew added: ' + added.map(u => this.name(u)).join(', '));
      if (removed.length) changes.push('Crew removed: ' + removed.map(u => this.name(u)).join(', '));
    }
    if (vehicleId !== undefined && vehicleId !== j.vehicleId) { j.vehicleId = vehicleId || null; const v = this.vehicle(vehicleId); changes.push('Vehicle: ' + (v ? `${v.number} (${v.type})` : 'none')); }
    if (changes.length) this.logJob(j.id, by, 'Team updated — ' + changes.join('; '));
    this.save(); return { ok: true, changes };
  },
  requestHandover(jobId, toId, note, by) {
    const j = this.job(jobId); if (!j) return { error: 'Job not found' };
    if (!toId || toId === j.captainId) return { error: 'Choose a different supervisor' };
    if (!note || note.length < 15) return { error: 'Write a proper handover note (at least 15 characters): items status, customer expectations, pending promises.' };
    j.handover = { fromId: j.captainId, toId, note, at: this.now(), by, acceptedAt: null };
    this.notify(toId, `🤝 Handover requested for ${j.id}. Read the note and accept to become Move Captain.`, `#/job/${j.id}`);
    this.logJob(j.id, by, `Captaincy handover requested: ${this.name(j.captainId)} → ${this.name(toId)}. Note: "${note}"`);
    this.save(); return { ok: true };
  },
  acceptHandover(jobId, by) {
    const j = this.job(jobId); if (!j || !j.handover) return { error: 'No pending handover' };
    if (j.handover.toId !== by) return { error: 'Only the incoming captain can accept' };
    const from = j.captainId; j.captainId = by; j.handover.acceptedAt = this.now();
    j.handovers = j.handovers || []; j.handovers.push(j.handover); j.handover = null;
    this.d.tickets.filter(t => t.jobId === j.id && t.status !== 'Resolved' && t.assignedTo === from && t.level === 1).forEach(t => { t.assignedTo = by; });
    this.notify(from, `${this.name(by)} accepted the handover for ${j.id}. You are no longer captain.`, `#/job/${j.id}`);
    this.notify(j.customerId, `Your Move Captain is now ${this.name(by)} (handover from ${this.name(from)} with full notes). Same single point of contact.`, '#/home');
    this.logJob(j.id, by, `Handover accepted. ${this.name(by)} is now Move Captain.`);
    this.save(); return { ok: true };
  },
  cancelHandover(jobId, by) { const j = this.job(jobId); if (j && j.handover) { this.logJob(j.id, by, 'Handover request cancelled'); j.handover = null; this.save(); } return { ok: true }; },
  advanceStage(jobId, by) {
    const j = this.job(jobId); const g = this.stageGate(j);
    if (!g.next) return { error: 'No further stage' };
    if (!g.ok) return { error: g.reasons.join(' • ') };
    j.status = g.next;
    const c = this.items(j);
    const msg = { Packing: `Packing started`, Loaded: `Loaded ${c.loaded}/${c.total} items — verified by scan${c.missing ? ` (${c.missing} flagged missing)` : ''}`, 'In Transit': `Vehicle departed${j.intercity ? ' for ' + j.to.area : ''}`, Unloaded: `Unloaded ${c.unloaded}/${c.total} items at destination`, Delivered: 'Delivery completed', Closed: 'Job closed' }[g.next];
    this.logJob(j.id, by, msg);
    const cmsg = { Packing: 'Our team has started packing your items.', Loaded: `All your items are loaded (${c.loaded}/${c.total} scanned).`, 'In Transit': 'Your goods are on the way.', Unloaded: `Your items are unloaded. Please verify each item in the app, or share your delivery OTP with the captain.`, Delivered: 'Delivery completed. Thank you!', Closed: 'Your move is closed. Please rate us!' }[g.next];
    this.notify(j.customerId, `${j.id}: ${cmsg}`, '#/home');
    if (g.next === 'Closed' && !j.rating) j.reviewRequestedAt = this.now();
    this.save(); return { ok: true, stage: g.next };
  },
  scanItem(jobId, itemId, check, by, on = true) {
    const j = this.job(jobId); const it = j && j.items.find(i => i.id === itemId);
    if (!it) return { error: 'Item not found' };
    if (it.status === 'missing' && on) return { error: `${it.tag} is flagged missing. Mark it found first.` };
    const idx = CHECKS.indexOf(check);
    if (on) { for (let k = 0; k <= idx; k++) if (!it.chk[CHECKS[k] + 'At']) it.chk[CHECKS[k] + 'At'] = this.now(); it.chk[check + 'By'] = by; }
    else { for (let k = idx; k < 4; k++) delete it.chk[CHECKS[k] + 'At']; }
    this.save(); return { ok: true, item: it };
  },
  scanTag(jobId, tag, check, by) {
    const j = this.job(jobId); let q = String(tag).trim().toUpperCase();
    if (/^\d+$/.test(q)) q = 'SP-' + q.padStart(3, '0');
    const it = j.items.find(i => i.tag === q);
    if (!it) return { error: `Tag ${q} does not belong to this job` };
    if (it.chk[check + 'At']) return { error: `${it.tag} (${it.name}) already scanned as ${CHECK_LABEL[check].toLowerCase()}` };
    const r = this.scanItem(jobId, it.id, check, by); return r.error ? r : { ok: true, item: it };
  },
  scanAll(jobId, check, by) {
    const j = this.job(jobId); let n = 0;
    j.items.forEach(it => { if (it.status !== 'missing' && !it.chk[check + 'At']) { this.scanItem(jobId, it.id, check, by); n++; } });
    if (n) this.logJob(jobId, by, `Bulk-scanned ${n} item(s) as ${CHECK_LABEL[check].toLowerCase()}`);
    this.save(); return { ok: true, n };
  },
  markItem(jobId, itemId, status, by, note) {
    const j = this.job(jobId); const it = j.items.find(i => i.id === itemId);
    if (!it) return { error: 'Item not found' };
    const prev = it.status; it.status = status; it.note = note || it.note || '';
    if (status === 'missing') {
      ['unloaded', 'delivered'].forEach(k => delete it.chk[k + 'At']);
      if (STAGES.indexOf(j.status) <= 1) delete it.chk.loadedAt;
      this.raiseTicket({ jobId, type: 'Missing item', subject: `Missing: ${it.name} (${it.tag})`, message: note || `Flagged missing at stage "${j.status}" by ${this.name(by)}.`, raisedBy: by, itemId: it.id, priority: 'High' });
      this.notify('U01', `🔍 Item flagged missing on ${j.id}: ${it.tag} ${it.name} (value ₹${(it.value || 0).toLocaleString('en-IN')})`, `#/job/${j.id}`);
    } else if (status === 'damaged') {
      this.raiseTicket({ jobId, type: 'Damage', subject: `Damaged: ${it.name} (${it.tag})`, message: note || `Reported damaged by ${this.name(by)}.`, raisedBy: by, itemId: it.id, priority: 'High' });
    } else if (prev === 'missing') {
      this.logJob(jobId, by, `Item ${it.tag} (${it.name}) found`);
    }
    this.save(); return { ok: true };
  },
  addItem(jobId, o, by) {
    const j = this.job(jobId); if (!o.name) return { error: 'Item name required' };
    const n = j.items.length + 1;
    const it = { id: 'i' + Date.now(), tag: 'SP-' + String(n).padStart(3, '0'), name: o.name, room: o.room || 'Other', cat: o.cat || 'Carton', fragile: !!o.fragile, value: Number(o.value) || 0, status: 'ok', chk: {} };
    while (j.items.some(x => x.tag === it.tag)) it.tag = 'SP-' + String(Number(it.tag.slice(3)) + 1).padStart(3, '0');
    j.items.push(it);
    this.logJob(jobId, by, `Item added to inventory: ${it.tag} ${it.name}`);
    this.save(); return { ok: true, item: it };
  },
  addNote(jobId, text, customerVisible, by) {
    if (!text || !text.trim()) return { error: 'Write something' };
    const j = this.job(jobId);
    j.notes.push({ id: this.id('N'), at: this.now(), by, text: text.trim(), customerVisible: !!customerVisible });
    const team = [j.captainId, ...j.crewIds, this.d.settings.opsId].filter(u => u && u !== by);
    team.forEach(u => this.notify(u, `💬 ${this.name(by)} on ${j.id}: ${text.slice(0, 80)}`, `#/job/${j.id}?tab=coord`));
    if (customerVisible && !by.startsWith('CU-')) this.notify(j.customerId, `Update on your move: ${text.slice(0, 100)}`, '#/home');
    this.save(); return { ok: true };
  },
  setBrief(jobId, text, by) { const j = this.job(jobId); j.brief = text; this.logJob(jobId, by, 'Job brief updated'); this.save(); return { ok: true }; },
  addPayment(jobId, { amount, mode, ref }, by, noSave) {
    const j = this.job(jobId); const a = Math.round(Number(amount));
    if (!a || a <= 0) return { error: 'Enter a valid amount' };
    if (a > this.balance(j)) return { error: `Amount exceeds balance (₹${this.balance(j).toLocaleString('en-IN')})` };
    j.payments.push({ id: this.id('PAY'), amount: a, at: this.now(), mode: mode || 'UPI', ref: ref || '', by });
    this.logJob(jobId, by, `Payment received ₹${a.toLocaleString('en-IN')} via ${mode}${ref ? ' (' + ref + ')' : ''}`);
    if (!by.startsWith('CU-')) this.notify(j.customerId, `Payment of ₹${a.toLocaleString('en-IN')} received. Balance: ₹${this.balance(j).toLocaleString('en-IN')}`, '#/payments');
    else this.notify(this.d.settings.opsId, `💰 ${this.name(by)} paid ₹${a.toLocaleString('en-IN')} online for ${j.id}`, `#/job/${j.id}?tab=pay`);
    if (!noSave) this.save();
    return { ok: true };
  },
  verifyOtp(jobId, otp, by) {
    const j = this.job(jobId);
    if (j.status !== 'Unloaded') return { error: 'Delivery can be verified only after unloading' };
    if (String(otp).trim() !== j.deliveryOtp) return { error: 'Wrong OTP. Ask the customer to check the app.' };
    j.items.forEach(it => { if (it.status !== 'missing' && !it.chk.deliveredAt) it.chk.deliveredAt = this.now(); });
    this.logJob(j.id, by, `Delivery verified with customer OTP`);
    return this.advanceStage(jobId, by);
  },
  customerConfirm(jobId, by) {
    const j = this.job(jobId); const c = this.items(j);
    if (j.status !== 'Unloaded') return { error: 'Not ready for confirmation' };
    if (c.delivered < c.active) return { error: `Please tick all received items (${c.active - c.delivered} left) or report them missing` };
    this.logJob(j.id, by, `Customer verified ${c.delivered}/${c.total} items in the app`);
    return this.advanceStage(jobId, by);
  },
  reschedule(jobId, moveAt, reason, by) {
    const j = this.job(jobId); if (!moveAt) return { error: 'Choose a date' };
    const delta = moveAt - j.moveAt; j.moveAt = moveAt; j.deliveryAt += delta;
    const when = new Date(moveAt).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    this.logJob(jobId, by, `Rescheduled to ${when}${reason ? ' — ' + reason : ''}`);
    this.notify(j.customerId, `Your move ${j.id} is rescheduled to ${when}.`, '#/home');
    [j.captainId, ...j.crewIds].filter(Boolean).forEach(u => this.notify(u, `Job ${j.id} rescheduled to ${when}`, `#/job/${j.id}`));
    this.save(); return { ok: true };
  },
  cancelJob(jobId, reason, by) {
    const j = this.job(jobId); if (!reason) return { error: 'Reason is required' };
    j.status = 'Cancelled'; j.cancelReason = reason;
    this.logJob(jobId, by, `Job cancelled: ${reason}`);
    this.notify(j.customerId, `Your booking ${j.id} has been cancelled. Reason: ${reason}`, '#/home');
    this.save(); return { ok: true };
  },
  submitReview(jobId, rating, text, by) {
    const j = this.job(jobId); if (!rating) return { error: 'Choose a star rating' };
    j.rating = Number(rating); j.review = text || ''; j.reviewAt = this.now();
    this.logJob(jobId, by, `Customer rated ${rating}★`);
    this.notify('U01', `${'★'.repeat(rating)} New review from ${this.name(j.customerId)}: "${(text || '').slice(0, 60)}"`, '#/reviews');
    if (rating <= 3) this.notify(this.d.settings.opsId, `⚠ Low rating (${rating}★) on ${j.id}. Please call the customer.`, `#/job/${j.id}`);
    this.save(); return { ok: true };
  },
  replyReview(jobId, text, by) { const j = this.job(jobId); if (!text) return { error: 'Write a reply' }; j.reviewReply = text; this.notify(j.customerId, `${this.name(by)} replied to your review`, '#/review'); this.save(); return { ok: true }; },
  requestReview(jobId, by) { const j = this.job(jobId); j.reviewRequestedAt = this.now(); this.notify(j.customerId, `How was your move with us? Please rate ${j.id}.`, '#/review'); this.act(by, `Requested review for ${j.id}`, jobId); this.save(); return { ok: true }; },

  // ----- leads -----
  addLead(o, by) {
    if (!o.name || !o.phone) return { error: 'Name and phone are required' };
    const now = this.now();
    const l = { id: this.id('L'), name: o.name, phone: o.phone, status: 'New', type: o.type, fromArea: o.fromArea, to: o.to, distanceKm: Number(o.distanceKm) || 10, moveAt: o.moveAt || now + 7 * DAY, source: o.source, createdAt: now, followUpAt: now + HR, assignedTo: o.assignedTo || by, notes: o.notes || '', log: [{ at: now, by, text: `Lead created (${o.source})` }], quote: null, surveyAt: null, surveyBy: null, jobId: null, lostReason: '', floorsFrom: 0, floorsTo: 0, liftFrom: true, liftTo: true };
    this.d.leads.push(l);
    if (l.assignedTo !== by) this.notify(l.assignedTo, `New lead assigned: ${l.name} (${l.type}, ${l.fromArea} → ${l.to}). Call within 1 hour.`, `#/lead/${l.id}`);
    this.save(); return { ok: true, lead: l };
  },
  leadLog(id, text, by) { const l = this.lead(id); l.log.push({ at: this.now(), by, text }); },
  leadCall(id, outcome, note, followUpAt, by) {
    const l = this.lead(id);
    this.leadLog(id, `📞 Call — ${outcome}${note ? ': ' + note : ''}`, by);
    if (outcome === 'Answered' && l.status === 'New') l.status = 'Contacted';
    l.followUpAt = followUpAt || (this.now() + (outcome === 'Answered' ? DAY : 2 * HR));
    this.leadLog(id, `Next follow-up ${new Date(l.followUpAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}`, by);
    this.save(); return { ok: true };
  },
  scheduleSurvey(id, at, supId, by) {
    const l = this.lead(id); if (!at || !supId) return { error: 'Choose date and supervisor' };
    l.surveyAt = at; l.surveyBy = supId; l.status = 'Survey Scheduled'; l.followUpAt = at + 3 * HR;
    const when = new Date(at).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    this.leadLog(id, `Survey scheduled ${when} with ${this.name(supId)}`, by);
    this.notify(supId, `📋 Site survey: ${l.name}, ${l.fromArea} on ${when}`, `#/lead/${l.id}`);
    this.save(); return { ok: true };
  },
  saveQuote(id, input, send, by) {
    const l = this.lead(id);
    const q = Pricing.calc(input, this.d.settings);
    Object.assign(l, { type: input.type, distanceKm: Number(input.distanceKm), floorsFrom: Number(input.floorsFrom) || 0, floorsTo: Number(input.floorsTo) || 0, liftFrom: !!input.liftFrom, liftTo: !!input.liftTo });
    l.quote = q;
    if (send) { q.sentAt = this.now(); l.status = 'Quoted'; l.followUpAt = this.now() + DAY; this.leadLog(id, `Quote sent: ₹${q.total.toLocaleString('en-IN')} (valid 7 days)`, by); }
    else this.leadLog(id, `Quote drafted: ₹${q.total.toLocaleString('en-IN')}`, by);
    this.save(); return { ok: true, quote: q };
  },
  convertLead(id, o, by) {
    const l = this.lead(id);
    if (!l.quote) return { error: 'Create a quote first' };
    const r = this.createJob({ name: l.name, phone: l.phone, type: l.type, fromArea: l.fromArea, toArea: l.to, distanceKm: l.distanceKm, moveAt: o.moveAt || l.moveAt, quote: l.quote, advance: o.advance, mode: o.mode, leadId: l.id, fromAddr: o.fromAddr, toAddr: o.toAddr }, by);
    if (r.error) return r;
    l.status = 'Won'; l.jobId = r.job.id; l.followUpAt = null;
    this.leadLog(id, `Won — converted to job ${r.job.id}`, by);
    this.save(); return r;
  },
  setLeadStatus(id, status, by, reason) {
    const l = this.lead(id); l.status = status;
    if (status === 'Lost') { l.lostReason = reason || 'Not specified'; l.followUpAt = null; }
    this.leadLog(id, `Status → ${status}${reason ? ': ' + reason : ''}`, by);
    this.save(); return { ok: true };
  },
  updateLead(id, patch, by) { const l = this.lead(id); Object.assign(l, patch); this.leadLog(id, 'Lead details updated', by); this.save(); return { ok: true }; },

  // ----- staff / fleet / settings / attendance -----
  addStaff(o, by) {
    if (!o.name || !o.username || !o.password) return { error: 'Name, username and password are required' };
    if (this.d.users.some(u => u.username === o.username.toLowerCase())) return { error: 'Username already taken' };
    const u = { id: this.id('U'), name: o.name, role: o.role, username: o.username.toLowerCase(), password: o.password, phone: o.phone || '', active: true, skill: o.skill || '', title: o.role === 'crew' ? 'Service Crew — ' + (o.skill || 'Loader') : o.role === 'sup' ? 'Move Captain (Supervisor)' : 'Operations', joinedAt: this.now() };
    this.d.users.push(u); this.act(by, `Added staff ${u.name} (${ROLE_LABEL[u.role]})`); this.save(); return { ok: true, user: u };
  },
  toggleStaff(id, by) { const u = this.user(id); if (u.role === 'owner') return { error: 'Owner account cannot be deactivated' }; u.active = !u.active; this.act(by, `${u.active ? 'Activated' : 'Deactivated'} ${u.name}`); this.save(); return { ok: true, active: u.active }; },
  addVehicle(o, by) { if (!o.number) return { error: 'Registration number required' }; const v = { id: this.id('V'), number: o.number.toUpperCase(), type: o.type, driverId: o.driverId || null, maintenance: false, notes: '' }; this.d.vehicles.push(v); this.act(by, `Added vehicle ${v.number}`); this.save(); return { ok: true }; },
  toggleMaintenance(id, notes, by) { const v = this.vehicle(id); v.maintenance = !v.maintenance; v.notes = v.maintenance ? (notes || 'Under maintenance') : ''; this.act(by, `${v.number} ${v.maintenance ? 'sent to maintenance' : 'back in service'}`); this.save(); return { ok: true }; },
  updateSettings(patch, by) {
    const S = this.d.settings;
    if (patch.ownerAvailable !== undefined && patch.ownerAvailable !== S.ownerAvailable) {
      this.notify(S.delegateId, patch.ownerAvailable ? 'Owner is available again — top-level escalations go to the owner.' : `Owner is unavailable — you will receive all top-level (L3) escalations as delegate.`, '#/tickets');
      // re-route open L3 tickets
      this.d.tickets.filter(t => t.status === 'Open' && t.level === 3).forEach(t => { t.assignedTo = patch.ownerAvailable ? 'U01' : (patch.delegateId || S.delegateId); });
    }
    Object.assign(S, patch); this.act(by, 'Settings updated'); this.save(); return { ok: true };
  },
  checkIn(uid) {
    if (this.checkedIn(uid)) return { error: 'Already checked in today' };
    const now = this.now(); this.d.attendance.push({ userId: uid, at: now });
    const late = new Date(now).getHours() >= 8;
    this.act(uid, `Checked in${late ? ' (late)' : ''}`);
    if (late) this.notify(this.d.settings.opsId, `${this.name(uid)} checked in late at ${new Date(now).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`, '#/staff');
    this.save(); return { ok: true, late };
  },
};

// mix in the shared read-only selectors (items, stageGate, staffStats, …)
const sel = createSelectors({ get d() { return DB.d; }, now: () => DB.now() });
for (const k of Object.getOwnPropertyNames(sel)) { if (k !== "d" && k !== "now") Object.defineProperty(DB, k, Object.getOwnPropertyDescriptor(sel, k)); }
