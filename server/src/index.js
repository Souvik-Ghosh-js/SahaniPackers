/* ============================================================
   Sahani Packers & Movers — Operations CRM API (Express)
   In-memory demo backend: no database. Data is re-seeded on
   every server start (or via POST /api/demo/reset).
   ============================================================ */
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DB } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 4000;

DB.init();
// Escalation engine: SLA timers are checked continuously, independent of any user being online
setInterval(() => DB.tick(), 5000);

const app = express();
app.use(express.json({ limit: '1mb' }));

/* ---------------- sessions ---------------- */
const sessions = new Map(); // token -> { kind, id, jobId }
function resolve(s) {
  if (!s) return null;
  if (s.kind === 'staff') { const u = DB.user(s.id); return u && u.active ? { kind: 'staff', id: u.id, name: u.name, role: u.role } : null; }
  const c = DB.cust(s.id), j = DB.job(s.jobId);
  return c && j ? { kind: 'customer', id: c.id, name: c.name, role: 'customer', jobId: j.id } : null;
}
function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const me = resolve(sessions.get(token));
  if (!me) return res.status(401).json({ error: 'Please log in' });
  req.me = me; req.token = token; next();
}
const newSession = s => { const t = crypto.randomUUID(); sessions.set(t, s); return t; };

/* ---------------- auth routes ---------------- */
app.post('/api/login/staff', (req, res) => {
  const { username, password } = req.body || {};
  const u = DB.d.users.find(x => x.username === String(username || '').trim().toLowerCase());
  if (!u || u.password !== password) return res.status(401).json({ error: 'Invalid username or password' });
  if (!u.active) return res.status(403).json({ error: 'This account is deactivated. Please contact the owner.' });
  const token = newSession({ kind: 'staff', id: u.id });
  DB.act(u.id, 'Logged in'); DB.save();
  res.json({ token, me: resolve(sessions.get(token)) });
});
app.post('/api/login/customer', (req, res) => {
  const { bookingId, phone } = req.body || {};
  const j = DB.job(String(bookingId || '').trim().toUpperCase());
  const digits = s => String(s || '').replace(/\D/g, '').slice(-10);
  if (!j) return res.status(404).json({ error: 'Booking ID not found' });
  const c = DB.cust(j.customerId);
  if (digits(c.phone) !== digits(phone)) return res.status(401).json({ error: 'Mobile number does not match this booking' });
  const token = newSession({ kind: 'customer', id: c.id, jobId: j.id });
  res.json({ token, me: resolve(sessions.get(token)) });
});
app.post('/api/logout', auth, (req, res) => { sessions.delete(req.token); res.json({ ok: true }); });
app.get('/api/me', auth, (req, res) => res.json({ me: req.me }));

// Public list of demo accounts for the login screen (demo only — remove in production)
app.get('/api/demo/accounts', (req, res) => {
  const staff = [
    ['owner', 'owner123', 'Sees everything: escalations, promises, staff scores, revenue'],
    ['priya', 'ops123', 'Leads, dispatch, tickets, crew pings'],
    ['amit', 'ops123', 'Sales: leads, quotes, conversions'],
    ['bikash', 'sup123', 'Move Captain on today’s live packing job'],
    ['rakesh', 'sup123', 'Unloaded job + a missing-item case'],
    ['pintu', 'crew123', 'Crew member with an un-acknowledged ping'],
    ['mithun', 'crew123', 'Crew on today’s packing job'],
  ].map(([username, password, hint]) => { const u = DB.d.users.find(x => x.username === username); return u && { username, password, hint, id: u.id, name: u.name, title: u.title }; }).filter(Boolean);
  const customers = ['Ananya Chatterjee', 'Rohit Banerjee', 'Sneha Mukherjee', 'Debashis Sen'].map(n => {
    const c = DB.d.customers.find(x => x.name === n); const j = c && DB.d.jobs.find(x => x.customerId === c.id);
    return j && { id: c.id, name: c.name, phone: c.phone, jobId: j.id, status: j.status, route: `${j.from.area} → ${j.to.area}` };
  }).filter(Boolean);
  res.json({ staff, customers, sla: { ticket: DB.d.settings.ticketSlaMin, ping: DB.d.settings.pingSlaMin } });
});

/* ---------------- data scoping per role ---------------- */
const pubUser = (u, full) => { const { password, ...rest } = u; if (!full) delete rest.username; return rest; };
function scope(me) {
  const d = DB.d;
  const base = { settings: d.settings, seq: undefined, notifications: d.notifications.filter(n => n.userId === me.id) };
  if (me.role === 'owner' || me.role === 'ops') {
    return { ...base, users: d.users.map(u => pubUser(u, me.role === 'owner')), customers: d.customers, leads: d.leads, jobs: d.jobs, tickets: d.tickets, pings: d.pings, commitments: d.commitments, calls: d.calls.slice(-400), vehicles: d.vehicles, attendance: d.attendance };
  }
  if (me.role === 'sup' || me.role === 'crew') {
    const jobs = DB.jobsOf(me.id); const ids = new Set(jobs.map(j => j.id));
    const custIds = new Set(jobs.map(j => j.customerId));
    const leads = me.role === 'sup' ? d.leads.filter(l => l.surveyBy === me.id) : [];
    return {
      ...base, users: d.users.map(u => pubUser(u)), customers: d.customers.filter(c => custIds.has(c.id) || leads.some(l => l.phone === c.phone)), leads, jobs,
      tickets: d.tickets.filter(t => ids.has(t.jobId) || t.assignedTo === me.id || t.ackBy === me.id || t.escalations.some(e => e.fromId === me.id)),
      pings: d.pings.filter(p => p.toId === me.id || p.fromId === me.id || (me.role === 'sup' && ids.has(p.jobId))),
      commitments: d.commitments.filter(c => c.byId === me.id || (me.role === 'sup' && ids.has(c.jobId))),
      calls: d.calls.filter(c => c.fromId === me.id || c.toId === me.id).slice(-200), vehicles: d.vehicles, attendance: d.attendance.filter(a => DB.isToday(a.at)),
    };
  }
  // customer: only their own booking
  const jobs = d.jobs.filter(j => j.customerId === me.id);
  const vids = new Set(jobs.map(j => j.vehicleId));
  const { opsId, delegateId, ownerAvailable, ticketSlaMin, pingSlaMin, company, gst } = d.settings;
  return {
    ...base, settings: { opsId, delegateId, ownerAvailable, ticketSlaMin, pingSlaMin, company, gst },
    users: d.users.map(u => ({ id: u.id, name: u.name, role: u.role, title: u.title, phone: u.phone, skill: u.skill, active: u.active })),
    customers: d.customers.filter(c => c.id === me.id), leads: [], jobs,
    tickets: d.tickets.filter(t => t.customerId === me.id),
    commitments: d.commitments.filter(c => c.customerId === me.id),
    pings: [], calls: [], vehicles: d.vehicles.filter(v => vids.has(v.id)), attendance: d.attendance.filter(a => DB.isToday(a.at)),
  };
}

app.get('/api/state', auth, (req, res) => {
  const meta = { version: DB.version, serverNow: Date.now(), clockOffset: DB.d.clockOffset || 0 };
  if (Number(req.query.v) === DB.version && req.query.u === req.me.id) return res.json({ unchanged: true, ...meta });
  res.json({ ...meta, me: req.me, data: scope(req.me) });
});

/* ---------------- actions (RPC) with permission checks ---------------- */
const isMgmt = me => me.role === 'owner' || me.role === 'ops';
const deny = msg => { const e = new Error(msg || 'You are not allowed to do that'); e.status = 403; throw e; };
function canJob(me, jobId) {
  const j = DB.job(jobId); if (!j) deny('Job not found');
  if (isMgmt(me)) return j;
  if (me.role === 'customer') { if (j.customerId !== me.id) deny(); return j; }
  if (!DB.jobsOf(me.id).includes(j)) deny('This job is not assigned to you');
  return j;
}
const isCaptain = (me, j) => j.captainId === me.id;
const mgmtOrCaptain = (me, jobId) => { const j = canJob(me, jobId); if (!isMgmt(me) && !isCaptain(me, j)) deny('Only the Move Captain or the office can do this'); return j; };
const staffOnly = me => { if (me.kind !== 'staff') deny(); };
const mgmtOnly = me => { if (!isMgmt(me)) deny(); };

const ACTIONS = {
  raiseTicket: (me, a) => { canJob(me, a.jobId); return DB.raiseTicket({ ...a, raisedBy: me.id }); },
  ackTicket: (me, a) => { const t = DB.ticket(a.id); if (!t) deny('Not found'); if (!isMgmt(me) && t.assignedTo !== me.id && DB.job(t.jobId)?.captainId !== me.id) deny(); return DB.ackTicket(a.id, a.opts || {}, me.id); },
  resolveTicket: (me, a) => { const t = DB.ticket(a.id); if (!t) deny('Not found'); if (!isMgmt(me) && t.assignedTo !== me.id && DB.job(t.jobId)?.captainId !== me.id) deny(); return DB.resolveTicket(a.id, a.resolution, me.id, a.opts || {}); },
  reopenTicket: (me, a) => { const t = DB.ticket(a.id); if (!t) deny('Not found'); if (me.role === 'customer' ? t.customerId !== me.id : !isMgmt(me)) deny(); return DB.reopenTicket(a.id, a.reason, me.id); },
  reassignTicket: (me, a) => { mgmtOnly(me); return DB.reassignTicket(a.id, a.toId, me.id); },
  sendPing: (me, a) => { if (!['owner', 'ops', 'sup'].includes(me.role)) deny(); if (a.jobId) canJob(me, a.jobId); return DB.sendPing(me.id, a.toId, a.jobId || null, a.message); },
  ackPing: (me, a) => { const p = DB.d.pings.find(x => x.id === a.id); if (!p || p.toId !== me.id) deny(); return DB.ackPing(a.id, a.reply, me.id); },
  logCall: (me, a) => { if (a.jobId) canJob(me, a.jobId); else if (me.role === 'customer') deny(); return DB.logCall(me.id, a.toId, a.jobId || null, a.outcome, a.note); },
  addCommitment: (me, a) => { staffOnly(me); if (me.role === 'crew') deny(); canJob(me, a.jobId); return DB.addCommitment({ jobId: a.jobId, text: a.text, dueAt: a.dueAt, byId: isMgmt(me) && a.byId ? a.byId : me.id, source: 'manual' }); },
  closeCommitment: (me, a) => { const c = DB.d.commitments.find(x => x.id === a.id); if (!c) deny('Not found'); if (!isMgmt(me) && c.byId !== me.id) deny(); return DB.closeCommitment(a.id, a.status, me.id); },
  createJob: (me, a) => { mgmtOnly(me); return DB.createJob(a, me.id); },
  assignTeam: (me, a) => { mgmtOnly(me); return DB.assignTeam(a.jobId, a.team || {}, me.id); },
  requestHandover: (me, a) => { mgmtOrCaptain(me, a.jobId); return DB.requestHandover(a.jobId, a.toId, a.note, me.id); },
  acceptHandover: (me, a) => DB.acceptHandover(a.jobId, me.id),
  cancelHandover: (me, a) => { mgmtOrCaptain(me, a.jobId); return DB.cancelHandover(a.jobId, me.id); },
  advanceStage: (me, a) => { const j = mgmtOrCaptain(me, a.jobId); if (j.status === 'Delivered' && !isMgmt(me)) deny('Only the office can close a job (payment check)'); return DB.advanceStage(a.jobId, me.id); },
  scanItem: (me, a) => { const j = canJob(me, a.jobId); if (me.role === 'customer' && (a.check !== 'delivered' || j.status !== 'Unloaded')) deny('You can tick items only after unloading'); return DB.scanItem(a.jobId, a.itemId, a.check, me.id, a.on !== false); },
  scanTag: (me, a) => { staffOnly(me); canJob(me, a.jobId); return DB.scanTag(a.jobId, a.tag, a.check, me.id); },
  scanAll: (me, a) => {
    const j = canJob(me, a.jobId);
    if (me.role === 'customer') { if (a.check !== 'delivered' || j.status !== 'Unloaded') deny('You can confirm items only after unloading'); }
    else if (a.check === 'delivered' && !isMgmt(me)) deny('Only the customer (or OTP) can verify delivery');
    return DB.scanAll(a.jobId, a.check, me.id);
  },
  markItem: (me, a) => { canJob(me, a.jobId); if (me.role === 'customer' && !['missing', 'damaged'].includes(a.status)) deny(); return DB.markItem(a.jobId, a.itemId, a.status, me.id, a.note); },
  addItem: (me, a) => { staffOnly(me); if (me.role === 'crew') deny(); canJob(me, a.jobId); return DB.addItem(a.jobId, a.item || {}, me.id); },
  addNote: (me, a) => { canJob(me, a.jobId); return DB.addNote(a.jobId, a.text, me.role === 'customer' ? true : a.customerVisible, me.id); },
  setBrief: (me, a) => { mgmtOrCaptain(me, a.jobId); return DB.setBrief(a.jobId, a.text, me.id); },
  addPayment: (me, a) => { canJob(me, a.jobId); if (!isMgmt(me) && me.role !== 'customer') deny(); return DB.addPayment(a.jobId, a.payment || {}, me.id); },
  verifyOtp: (me, a) => { mgmtOrCaptain(me, a.jobId); return DB.verifyOtp(a.jobId, a.otp, me.id); },
  customerConfirm: (me, a) => { if (me.role !== 'customer') deny(); canJob(me, a.jobId); return DB.customerConfirm(a.jobId, me.id); },
  reschedule: (me, a) => { mgmtOnly(me); return DB.reschedule(a.jobId, a.moveAt, a.reason, me.id); },
  cancelJob: (me, a) => { mgmtOnly(me); return DB.cancelJob(a.jobId, a.reason, me.id); },
  submitReview: (me, a) => { if (me.role !== 'customer') deny(); canJob(me, a.jobId); return DB.submitReview(a.jobId, a.rating, a.text, me.id); },
  replyReview: (me, a) => { mgmtOnly(me); return DB.replyReview(a.jobId, a.text, me.id); },
  requestReview: (me, a) => { mgmtOnly(me); return DB.requestReview(a.jobId, me.id); },
  addLead: (me, a) => { mgmtOnly(me); return DB.addLead(a, me.id); },
  leadCall: (me, a) => { mgmtOnly(me); return DB.leadCall(a.id, a.outcome, a.note, a.followUpAt, me.id); },
  scheduleSurvey: (me, a) => { mgmtOnly(me); return DB.scheduleSurvey(a.id, a.at, a.supId, me.id); },
  saveQuote: (me, a) => { mgmtOnly(me); return DB.saveQuote(a.id, a.input, a.send, me.id); },
  convertLead: (me, a) => { mgmtOnly(me); return DB.convertLead(a.id, a.opts || {}, me.id); },
  setLeadStatus: (me, a) => { mgmtOnly(me); return DB.setLeadStatus(a.id, a.status, me.id, a.reason); },
  updateLead: (me, a) => { mgmtOnly(me); return DB.updateLead(a.id, a.patch || {}, me.id); },
  addStaff: (me, a) => { if (me.role !== 'owner') deny('Only the owner can add staff logins'); return DB.addStaff(a, me.id); },
  toggleStaff: (me, a) => { if (me.role !== 'owner') deny('Only the owner can activate/deactivate staff'); return DB.toggleStaff(a.id, me.id); },
  addVehicle: (me, a) => { mgmtOnly(me); return DB.addVehicle(a, me.id); },
  toggleMaintenance: (me, a) => { mgmtOnly(me); return DB.toggleMaintenance(a.id, a.notes, me.id); },
  updateSettings: (me, a) => { if (me.role !== 'owner') deny('Only the owner can change settings'); return DB.updateSettings(a.patch || {}, me.id); },
  checkIn: (me) => { staffOnly(me); return DB.checkIn(me.id); },
  markRead: (me, a) => { const n = DB.d.notifications.find(x => x.id === a.id); if (!n || n.userId !== me.id) deny(); return DB.markRead(a.id) || { ok: true }; },
  markAllRead: (me) => DB.markAllRead(me.id) || { ok: true },
};

app.post('/api/action/:name', auth, (req, res) => {
  const fn = ACTIONS[req.params.name];
  if (!fn) return res.status(404).json({ error: 'Unknown action' });
  try {
    const r = fn(req.me, req.body || {}) || { ok: true };
    if (r.error) return res.status(400).json(r);
    res.json({ ...r, version: DB.version });
  } catch (e) {
    if (!e.status) console.error(e);
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Server error: ' + e.message });
  }
});

/* ---------------- demo controls ---------------- */
app.post('/api/demo/clock', auth, (req, res) => {
  const min = Number((req.body || {}).min) || 0;
  if (min === 0) DB.resetClock(); else DB.advanceClock(Math.max(1, Math.min(24 * 60, min)));
  res.json({ ok: true, clockOffset: DB.d.clockOffset });
});
app.post('/api/demo/reset', auth, (req, res) => { DB.reset(); res.json({ ok: true }); });

/* ---------------- serve the built React app ---------------- */
const dist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.listen(PORT, () => console.log(`Sahani CRM API running on http://localhost:${PORT}${fs.existsSync(dist) ? '  (serving client/dist)' : ''}`));
