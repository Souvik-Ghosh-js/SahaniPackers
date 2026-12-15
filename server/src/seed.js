/* ============================================================
   Demo seed data — generated relative to server start time so
   the demo always looks live. Every number on screen is computed
   from these records; nothing is a hard-coded total.
   ============================================================ */
import { DAY, HR, MIN, STAGES, Pricing } from '../../shared/logic.js';

export const Seed = (() => {
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  const BASES = { SPM: 24100, T: 1000, P: 500, C: 300, L: 200, CU: 1000, PAY: 7000, N: 1, NT: 1, CL: 1, A: 1, V: 10, U: 40, I: 1 };
  function nextId(db, p) {
    db.seq[p] = (db.seq[p] || 0) + 1;
    const n = BASES[p] + db.seq[p];
    return `${p}-${n}`;
  }

  const AREAS = ['Salt Lake Sector II', 'New Town Action Area 1', 'Behala', 'Garia', 'Dum Dum', 'Ballygunge', 'Tollygunge', 'Howrah', 'Lake Town', 'Park Circus', 'Jadavpur', 'Rajarhat', 'Barasat', 'Kasba', 'Bhowanipore', 'Baguiati', 'Esplanade', 'Sealdah', 'Bansdroni', 'Ultadanga', 'Kankurgachi', 'Phoolbagan', 'Beleghata', 'Kestopur', 'Santoshpur'];
  const CITIES = [['Bengaluru (Whitefield)', 1880], ['Delhi (Dwarka)', 1530], ['Pune (Hinjewadi)', 1990], ['Bhubaneswar (Patia)', 440], ['Siliguri', 570], ['Guwahati', 1030], ['Hyderabad (Gachibowli)', 1500], ['Patna', 580], ['Ranchi', 400], ['Durgapur', 170], ['Mumbai (Andheri)', 2050]];
  const BUILDINGS = ['Sunrise Apartment', 'Green View Residency', 'Shanti Niketan', 'Lake Palace Housing', 'Rajdeep Enclave', 'Utsa Heights', 'Ganga Kutir', 'Akash Deep', 'Tirupati Tower', 'Silver Oak Residency', 'Purbachal Housing', 'Rose Valley', 'Nabadiganta Complex', 'Mitra Bhavan'];
  const FIRST = ['Ananya', 'Rohit', 'Sourav', 'Priyanka', 'Arindam', 'Moumita', 'Debashis', 'Sneha', 'Abhijit', 'Riya', 'Subhajit', 'Payel', 'Kunal', 'Tanushree', 'Arnab', 'Ishita', 'Sayan', 'Puja', 'Vikram', 'Neha', 'Anirban', 'Swati', 'Rahul', 'Madhurima', 'Amit', 'Shreya', 'Sudipto', 'Ankita', 'Joydeep', 'Rupa', 'Nilanjan', 'Pallavi', 'Saptarshi', 'Megha', 'Indranil', 'Koel'];
  const LAST = ['Chatterjee', 'Banerjee', 'Mukherjee', 'Ganguly', 'Sen', 'Bose', 'Dutta', 'Ghosh', 'Saha', 'Roy', 'Das', 'Sarkar', 'Agarwal', 'Jain', 'Sharma', 'Majumdar', 'Bhattacharya', 'Chakraborty', 'Pal', 'Nandi', 'Kundu', 'Mitra'];

  const ITEMS = {
    'Living Room': [['3-Seater Sofa', 'Furniture', 0, 18000], ['Sofa Chairs (pair)', 'Furniture', 0, 8000], ['LED TV 55"', 'Electronics', 1, 45000], ['TV Unit', 'Furniture', 0, 9000], ['Centre Table (glass top)', 'Furniture', 1, 6000], ['Showcase / Crockery Cabinet', 'Furniture', 1, 15000], ['Carton – Books', 'Carton', 0, 2000], ['Carton – Decor items', 'Carton', 1, 3000], ['Floor Lamp', 'Decor', 1, 2500], ['Carpet (rolled)', 'Furnishing', 0, 7000], ['Wall Paintings (set of 3)', 'Decor', 1, 12000]],
    'Bedroom': [['Queen Bed (dismantled)', 'Furniture', 0, 25000], ['Mattress', 'Furnishing', 0, 12000], ['Steel Almirah', 'Furniture', 0, 14000], ['Dressing Table with mirror', 'Furniture', 1, 8000], ['Carton – Clothes', 'Carton', 0, 3000], ['Carton – Clothes & linen', 'Carton', 0, 3000], ['Side Table', 'Furniture', 0, 3000], ['Split AC (uninstalled)', 'Electronics', 1, 32000]],
    'Kitchen': [['Refrigerator', 'Appliance', 1, 28000], ['Microwave Oven', 'Appliance', 1, 9000], ['Gas Stove + Cylinder', 'Appliance', 0, 4000], ['Carton – Utensils', 'Carton', 0, 3000], ['Carton – Crockery (fragile)', 'Carton', 1, 6000], ['Water Purifier', 'Appliance', 1, 12000], ['Mixer Grinder', 'Appliance', 0, 4000]],
    'Dining': [['Dining Table (6 seater)', 'Furniture', 1, 22000], ['Dining Chairs (set of 6)', 'Furniture', 0, 12000]],
    'Utility': [['Washing Machine', 'Appliance', 1, 26000], ['Bicycle', 'Vehicle', 0, 8000], ['Carton – Miscellaneous', 'Carton', 0, 1500], ['Shoe Rack', 'Furniture', 0, 3000], ['Plants (pots)', 'Decor', 1, 2000]],
    'Puja Room': [['Puja Mandir (wooden)', 'Furniture', 1, 9000], ['Carton – Puja items', 'Carton', 1, 2000]],
  };
  const LAYOUT = { '1BHK': ['Living Room', 'Bedroom', 'Kitchen', 'Utility'], '2BHK': ['Living Room', 'Bedroom', 'Bedroom 2', 'Kitchen', 'Dining', 'Utility'], '3BHK': ['Living Room', 'Bedroom', 'Bedroom 2', 'Bedroom 3', 'Kitchen', 'Dining', 'Utility', 'Puja Room'], '4BHK': ['Living Room', 'Bedroom', 'Bedroom 2', 'Bedroom 3', 'Bedroom 4', 'Kitchen', 'Dining', 'Utility', 'Puja Room'] };
  const CARS = ['Hyundai Creta', 'Maruti Swift', 'Honda City', 'Tata Nexon', 'Toyota Innova'];

  function makeItems(type, R) {
    const items = []; let n = 0;
    const add = (room, [name, cat, fragile, value]) => { n++; items.push({ id: 'i' + n, tag: 'SP-' + String(n).padStart(3, '0'), name, room, cat, fragile: !!fragile, value, status: 'ok', chk: {} }); };
    if (type === 'Office') {
      for (let i = 1; i <= 6; i++) add('Office floor', [`Workstation Desk #${i}`, 'Furniture', 0, 9000]);
      for (let i = 1; i <= 6; i++) add('Office floor', [`Office Chair #${i}`, 'Furniture', 0, 6000]);
      for (let i = 1; i <= 4; i++) add('Office floor', [`Desktop PC + Monitor #${i}`, 'Electronics', 1, 45000]);
      add('Server room', ['Server Rack', 'Electronics', 1, 90000]); add('Server room', ['Network Switch & Router', 'Electronics', 1, 25000]);
      for (let i = 1; i <= 2; i++) add('Admin', [`Filing Cabinet #${i}`, 'Furniture', 0, 8000]);
      for (let i = 1; i <= 6; i++) add('Admin', [`Carton – Files #${i}`, 'Carton', 0, 1000]);
      add('Admin', ['Laser Printer', 'Electronics', 1, 18000]); add('Conference', ['Conference Table', 'Furniture', 0, 30000]); add('Conference', ['Projector', 'Electronics', 1, 35000]);
      return items;
    }
    if (type === 'Car Transport') {
      add('Vehicle', [`Car – ${CARS[Math.floor(R() * CARS.length)]}`, 'Vehicle', 0, 900000]);
      add('Vehicle', ['Car keys + documents pouch', 'Documents', 1, 0]);
      return items;
    }
    LAYOUT[type].forEach(room => (ITEMS[room.replace(/ \d$/, '')] || []).forEach(t => add(room, t)));
    return items;
  }

  const REVIEWS = {
    5: ['Excellent service! The team packed everything carefully and nothing was damaged.', 'Very professional crew. Shifted our flat in a single day without any stress.', 'Highly recommend Sahani Packers. The supervisor and team were superb.', 'Smooth intercity move — everything arrived on time and in perfect condition.', 'Good packing quality and very reasonable price.', 'Polite boys, very careful with the fragile crockery. Thank you!', 'Best movers in Kolkata. Will use again.'],
    4: ['Good work overall, slight delay in the truck arriving.', 'Packing was very good. Took a bit longer than promised.', 'Nice service, but coordination between the packing and unloading team can improve.', 'Value for money. Had to call twice to get an update on the truck.'],
    3: ['Items reached safely but there was a different supervisor on each day which caused confusion.', 'Okay service. The owner promised a callback about the bill which never came.', 'One carton went missing for two days and was found later. Needs better tracking.'],
    2: ['Service boys did not pick up calls on the moving day. A box of kitchen items was missing.', 'Owner did not take calls after confirming the booking. Very stressful experience.'],
  };

  function generate() {
    const R = mulberry(7319);
    const pick = a => a[Math.floor(R() * a.length)];
    const int = (a, b) => a + Math.floor(R() * (b - a + 1));
    const chance = p => R() < p;
    const sample = (arr, k) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, k); };
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const T0 = d0.getTime();
    const NOW = Date.now();
    const at = (day, h = 9, m = 0) => T0 + day * DAY + h * HR + m * MIN;

    const db = {
      version: 1, seedDay: T0, clockOffset: 0, seq: {},
      users: [], customers: [], leads: [], jobs: [], tickets: [], pings: [], commitments: [], calls: [], vehicles: [], notifications: [], activity: [], attendance: [],
      settings: {
        ticketSlaMin: 30, pingSlaMin: 10, ownerAvailable: true, opsId: 'U02', delegateId: 'U03', labourRate: 900, gst: 18,
        company: { name: 'Sahani Packers & Movers', address: '175/1/B/2 MM Rd, Kadapara, Kankurgachi, Kolkata 700054', phone: '+91 XXXXX XXXXX', gstin: '19XXXXX0000X1ZX', email: 'bookings@example.com' },
      },
    };
    const nid = p => nextId(db, p);

    /* ---------- Staff ---------- */
    const U = (id, name, role, username, password, extra = {}) => db.users.push({ id, name, role, username, password, phone: '90000 ' + (10000 + parseInt(id.slice(1), 10) * 37).toString().slice(0, 5), active: true, skill: extra.skill || '', title: extra.title || '', joinedAt: at(-int(200, 1400)) });
    U('U01', 'Mr. Sahani', 'owner', 'owner', 'owner123', { title: 'Owner' });
    U('U02', 'Priya Das', 'ops', 'priya', 'ops123', { title: 'Operations Manager' });
    U('U03', 'Amit Roy', 'ops', 'amit', 'ops123', { title: 'Sales & Booking Executive' });
    U('U10', 'Bikash Mondal', 'sup', 'bikash', 'sup123', { title: 'Move Captain (Supervisor)' });
    U('U11', 'Rakesh Yadav', 'sup', 'rakesh', 'sup123', { title: 'Move Captain (Supervisor)' });
    U('U12', 'Sanjay Paul', 'sup', 'sanjay', 'sup123', { title: 'Move Captain (Supervisor)' });
    U('U13', 'Tapas Ghosh', 'sup', 'tapas', 'sup123', { title: 'Move Captain (Supervisor)' });
    const crewDefs = [['U20', 'Raju Shaw', 'Driver'], ['U21', 'Mithun Das', 'Packer'], ['U22', 'Sk. Imran', 'Carpenter'], ['U23', 'Bablu Prasad', 'Loader'], ['U24', 'Gopal Haldar', 'Driver'], ['U25', 'Arjun Singh', 'Packer'], ['U26', 'Sunil Mahato', 'Loader'], ['U27', 'Pintu Sarkar', 'Loader'], ['U28', 'Deepak Ram', 'Driver'], ['U29', 'Rahul Barik', 'Packer'], ['U30', 'Manoj Turi', 'AC Technician'], ['U31', 'Ajay Naskar', 'Loader']];
    crewDefs.forEach(([id, name, skill]) => U(id, name, 'crew', name.split(' ').pop().toLowerCase() === 'imran' ? 'imran' : name.split(' ')[0].toLowerCase(), 'crew123', { skill, title: 'Service Crew — ' + skill }));
    const sups = ['U10', 'U11', 'U12', 'U13'];
    const crewIds = crewDefs.map(c => c[0]);
    // historic responsiveness (drives realistic accountability scores)
    const P = { U01: 0.6, U02: 0.93, U03: 0.88, U10: 0.95, U11: 0.6, U12: 0.9, U13: 0.84, U27: 0.5, U31: 0.58, U23: 0.78 };
    const prob = id => P[id] !== undefined ? P[id] : 0.93;

    /* ---------- Fleet ---------- */
    [['V1', 'WB-04-K-2231', 'Tata 407', 'U24'], ['V2', 'WB-02-AJ-7781', '14 ft Truck', 'U20'], ['V3', 'WB-26-B-4410', '14 ft Truck', 'U28'], ['V4', 'WB-23-F-9032', '20 ft Container', 'U20'], ['V5', 'WB-25-H-1187', '20 ft Container', 'U28'], ['V6', 'WB-06-C-5560', 'Tata Ace', 'U24'], ['V7', 'WB-11-D-3321', 'Car Carrier', 'U20'], ['V8', 'WB-19-G-8810', 'Tata 407', 'U28']]
      .forEach(([id, number, type, driverId]) => db.vehicles.push({ id, number, type, driverId, maintenance: id === 'V8', notes: id === 'V8' ? 'Clutch plate replacement — garage till Friday' : '' }));
    const vehOf = type => db.vehicles.filter(v => v.type === Pricing.defaultVehicle[type] && !v.maintenance);

    /* ---------- Customers & jobs ---------- */
    const usedNames = new Set();
    function makeCustomer(name, phone) {
      let n = name;
      while (!n || usedNames.has(n)) n = pick(FIRST) + ' ' + pick(LAST);
      usedNames.add(n);
      const c = { id: nid('CU'), name: n, phone: phone || ('9' + int(100000000, 999999999)).replace(/(\d{5})(\d{5})/, '$1 $2'), email: n.toLowerCase().replace(/[^a-z]+/g, '.') + '@example.com' };
      db.customers.push(c); return c;
    }
    const addr = area => `Flat ${int(1, 6)}${pick('ABCD')}, ${pick(BUILDINGS)}, ${area}`;

    function makeJob(o) {
      const cust = makeCustomer(o.customer, o.phone);
      const intercity = !!o.city;
      const distanceKm = intercity ? o.city[1] : (o.km || int(4, 26));
      const vehicleType = Pricing.defaultVehicle[o.type];
      const fromArea = o.fromArea || pick(AREAS);
      let toArea = intercity ? o.city[0] : (o.toArea || pick(AREAS));
      while (toArea === fromArea) toArea = pick(AREAS);
      const floorsFrom = int(0, 4), floorsTo = int(0, 5), liftFrom = chance(.5), liftTo = chance(.6);
      const insurance = intercity || chance(.3);
      const declaredValue = Pricing.declared[o.type];
      const quote = Pricing.calc({ type: o.type, distanceKm, vehicle: vehicleType, floorsFrom, floorsTo, liftFrom, liftTo, insurance, declaredValue, discount: chance(.3) ? 500 * int(1, 4) : 0 }, db.settings);
      const transitDays = intercity ? Math.ceil(distanceKm / 450) + 1 : 0;
      const job = {
        id: nid('SPM'), customerId: cust.id, leadId: o.leadId || null, type: o.type,
        from: { addr: o.fromAddr || addr(fromArea), area: fromArea, floor: floorsFrom, lift: liftFrom },
        to: { addr: intercity ? `${pick(BUILDINGS)}, ${toArea}` : addr(toArea), area: toArea, floor: floorsTo, lift: liftTo },
        intercity, distanceKm, vehicleType, moveAt: o.moveAt,
        deliveryAt: o.moveAt + (intercity ? transitDays * DAY + 2 * HR : 7 * HR),
        status: o.status, captainId: o.captainId || null, crewIds: o.crewIds || [], vehicleId: o.vehicleId || null,
        quote, amount: quote.total, payments: [], items: makeItems(o.type, R), timeline: [], notes: [], handover: null,
        brief: o.brief || '', deliveryOtp: String(int(1000, 9999)), rating: null, review: '', reviewAt: null, reviewReply: '', reviewRequestedAt: null,
        createdAt: o.createdAt || (o.moveAt - int(3, 12) * DAY), insurance, declaredValue, cancelReason: '',
      };
      db.jobs.push(job);
      return job;
    }

    const T = (job, at, by, text) => job.timeline.push({ at, by, text });
    function pay(job, amount, at, mode, by) { job.payments.push({ id: nid('PAY'), amount: Math.round(amount), at, mode, ref: mode === 'Cash' ? '' : ('TXN' + int(10000000, 99999999)), by }); }

    // Build history consistent with the job's status
    function buildHistory(job, opts = {}) {
      const si = STAGES.indexOf(job.status);
      const n = job.items.length;
      const by0 = chance(.5) ? 'U02' : 'U03';
      T(job, job.createdAt, by0, `Booking confirmed. Quote ₹${job.amount.toLocaleString('en-IN')} accepted.`);
      const adv = Math.round(job.amount * 0.2 / 100) * 100;
      pay(job, adv, job.createdAt + 2 * HR, pick(['UPI', 'UPI', 'Bank transfer', 'Cash']), by0);
      T(job, job.createdAt + 2 * HR, by0, `Advance received ₹${adv.toLocaleString('en-IN')}`);
      if (job.captainId) T(job, job.createdAt + 3 * HR, 'U02', `Move Captain assigned: ${db.users.find(u => u.id === job.captainId).name} — single point of contact for this move`);
      const m = job.moveAt;
      const packedFrac = opts.packedFrac !== undefined ? opts.packedFrac : 1;
      job.items.forEach((it, idx) => {
        if (si >= 1 && (si > 1 || idx < Math.floor(n * packedFrac))) it.chk.packedAt = m + HR + Math.floor(idx / n * 3 * HR);
        if (si >= 2) it.chk.loadedAt = m + 4 * HR + Math.floor(idx / n * HR);
        if (si >= 4) it.chk.unloadedAt = job.deliveryAt - 2 * HR + Math.floor(idx / n * HR);
        if (si >= 5) it.chk.deliveredAt = job.deliveryAt;
      });
      if (si >= 1) T(job, m, job.captainId, `Packing started. Crew checked in (${job.crewIds.length}).`);
      if (si >= 2) { T(job, m + 3.5 * HR, job.captainId, `All ${n} items packed & tagged`); T(job, m + 5 * HR, job.captainId, `Loaded ${n}/${n} items onto ${job.vehicleType} — verified`); }
      if (si >= 3) T(job, m + 5.5 * HR, job.captainId, `Vehicle departed${job.intercity ? ' for ' + job.to.area : ''}`);
      if (si >= 4) T(job, job.deliveryAt - HR, job.captainId, `Unloaded ${n}/${n} items at destination`);
      if (si >= 5) T(job, job.deliveryAt, job.captainId, `Delivery verified by customer (OTP) — ${n}/${n} items received`);
      if (si >= 5 && !opts.dues) { pay(job, job.amount - adv, job.deliveryAt + HR, pick(['UPI', 'Cash', 'Bank transfer', 'Card']), 'U02'); T(job, job.deliveryAt + HR, 'U02', `Balance received ₹${(job.amount - adv).toLocaleString('en-IN')}`); }
      if (si >= 6) T(job, job.deliveryAt + 2 * HR, 'U02', 'Job closed');
    }

    function histTicket(job) {
      const created = job.moveAt + int(2, 30) * HR;
      const type = pick(['Callback', 'Delay', 'Billing', 'Missing item', 'Damage', 'Callback', 'Callback']);
      const subj = { Callback: 'Please call me back about the schedule', Delay: 'Truck has not reached yet — need an update', Billing: 'Invoice amount differs from the quote', 'Missing item': 'One carton not found after unloading', Damage: 'Dressing table mirror cracked' }[type];
      const sla = 30 * MIN;
      const t = { id: nid('T'), jobId: job.id, customerId: job.customerId, type, priority: ['Missing item', 'Damage'].includes(type) ? 'High' : 'Normal', subject: subj, message: subj + '.', raisedBy: job.customerId, createdAt: created, level: 1, assignedTo: job.captainId, slaDueAt: created + sla, ackAt: null, ackBy: null, ackNote: '', ackOnTime: false, resolvedAt: null, resolvedBy: null, resolution: '', status: 'Resolved', escalations: [], itemId: null };
      const chain = [job.captainId, 'U02', 'U01'];
      let lvlStart = created;
      for (let l = 0; l < 3; l++) {
        const who = chain[l];
        if (l === 2 || chance(prob(who))) {
          const onTime = l < 2 ? true : chance(prob('U01'));
          t.ackAt = lvlStart + (onTime ? int(3, 26) : int(40, 160)) * MIN; t.ackBy = who; t.ackOnTime = onTime; t.level = l + 1; t.assignedTo = who; t.slaDueAt = lvlStart + sla;
          break;
        }
        t.escalations.push({ at: lvlStart + sla, fromId: who, toId: chain[l + 1], level: l + 2 });
        lvlStart += sla;
      }
      t.ackNote = 'Called customer';
      t.resolvedAt = t.ackAt + int(1, 20) * HR; t.resolvedBy = t.ackBy;
      t.resolution = { Callback: 'Called and confirmed schedule.', Delay: 'Shared live location; delivered same evening.', Billing: 'Corrected invoice shared.', 'Missing item': 'Carton was loaded in wrong vehicle — delivered next day.', Damage: 'Mirror replaced at company cost.' }[type];
      db.tickets.push(t);
    }

    function histPings(job) {
      const k = int(2, 4);
      for (let i = 0; i < k; i++) {
        const to = i === 0 ? job.captainId : pick(job.crewIds);
        const from = to === job.captainId ? 'U02' : (chance(.5) ? job.captainId : 'U02');
        const created = job.moveAt - int(1, 14) * HR - int(0, 50) * MIN;
        const ok = chance(prob(to));
        db.pings.push({ id: nid('P'), fromId: from, toId: to, jobId: job.id, message: pick(['Confirm reporting time for tomorrow', 'Reach site by 7:30 AM', 'Bring extra bubble wrap', 'Call customer before reaching', 'Collect cartons from godown']), createdAt: created, dueAt: created + 10 * MIN, ackAt: ok ? created + int(1, 9) * MIN : (chance(.5) ? created + int(20, 90) * MIN : null), status: ok ? 'Acknowledged' : 'Missed', reply: ok ? pick(['OK', 'On my way', 'Done', 'Ji, will do']) : '' });
      }
    }

    const CTEXT = {
      U01: ['Call back to confirm final price', 'Personally call after delivery for feedback', 'Arrange ₹500 discount on final bill', 'Call back regarding insurance claim'],
      U02: ['Share packing schedule on WhatsApp', 'Confirm truck arrival time by evening', 'Send GST invoice by email', 'Arrange carpenter for bed re-assembly'],
      U03: ['Send revised quotation', 'Confirm survey slot', 'Share insurance policy copy'],
      sup: ['Re-assemble wardrobe on delivery day', 'Return the extra cartons by Saturday', 'Call before reaching the destination', 'Re-install AC next day'],
    };
    function histCommit(job) {
      const r = R();
      const by = r < 0.35 ? 'U01' : r < 0.6 ? 'U02' : r < 0.7 ? 'U03' : job.captainId;
      const texts = CTEXT[by] || CTEXT.sup;
      const created = job.createdAt + int(1, 48) * HR;
      const due = created + int(4, 48) * HR;
      const c = { id: nid('C'), jobId: job.id, customerId: job.customerId, text: pick(texts), byId: by, createdAt: created, dueAt: due, status: 'Kept', closedAt: due - int(1, 3) * HR, source: 'manual', overdueNotified: true };
      if (!chance(prob(by))) {
        if (chance(.5)) c.closedAt = due + int(2, 30) * HR; else { c.status = 'Broken'; c.closedAt = due + 2 * DAY; }
      }
      db.commitments.push(c);
    }

    /* ---------- Historic (closed) jobs: ~6 months ---------- */
    const pastDays = Array.from({ length: 54 }, () => -int(4, 182)).sort((a, b) => a - b);
    pastDays.forEach(day => {
      const type = pick(['1BHK', '1BHK', '2BHK', '2BHK', '2BHK', '3BHK', '3BHK', '4BHK', 'Office', 'Car Transport']);
      const city = type !== 'Office' && day < -12 && chance(.25) ? pick(CITIES) : (type === 'Car Transport' && day < -12 ? pick(CITIES) : null);
      const cap = pick(sups);
      const crew = type === 'Car Transport' ? [pick(['U20', 'U24', 'U28'])] : sample(crewIds, Pricing.crewSize[type]);
      const vs = vehOf(type);
      const job = makeJob({ type, city, moveAt: at(day, int(7, 10)), status: 'Closed', captainId: cap, crewIds: crew, vehicleId: vs.length ? pick(vs).id : null });
      buildHistory(job);
      if (chance(.82)) {
        const rr = R(); const rating = rr < 0.6 ? 5 : rr < 0.87 ? 4 : rr < 0.96 ? 3 : 2;
        job.rating = rating; job.review = pick(REVIEWS[rating]); job.reviewAt = job.deliveryAt + int(4, 60) * HR;
        if (chance(.45)) job.reviewReply = rating >= 4 ? 'Thank you for choosing Sahani Packers & Movers! 🙏' : 'We are sorry for the trouble. We have fixed this process — every move now has one Move Captain and digital item tracking.';
      }
      if (chance(.32)) histTicket(job);
      histPings(job);
      if (chance(.8)) histCommit(job);
    });

    /* ---------- Live jobs (today and around) ---------- */
    const jA = makeJob({ customer: 'Ananya Chatterjee', phone: '98300 11111', type: '2BHK', fromArea: 'Salt Lake Sector II', toArea: 'New Town Action Area 2', km: 9, moveAt: at(0, 8), status: 'Packing', captainId: 'U10', crewIds: ['U21', 'U23', 'U25', 'U27'], vehicleId: 'V2', brief: 'Glass dining table & showcase — double bubble wrap. 3rd floor at destination (lift available). Customer has a pet cat — keep main door closed.' });
    buildHistory(jA, { packedFrac: 0.6 });
    jA.notes.push({ id: nid('N'), at: at(0, 8, 20), by: 'U10', text: 'Reached site with 4 crew. Pintu has not reported yet.', customerVisible: false });
    jA.notes.push({ id: nid('N'), at: at(0, 9, 5), by: 'U10', text: 'Kitchen and bedroom packing in progress. Fragile items being wrapped first.', customerVisible: true });

    const jB = makeJob({ customer: 'Debashis Sen', phone: '98310 22222', type: '3BHK', fromArea: 'Ballygunge', city: ['Bengaluru (Whitefield)', 1880], moveAt: at(-3, 8), status: 'In Transit', captainId: 'U12', crewIds: ['U20', 'U22', 'U29'], vehicleId: 'V4', brief: 'Intercity. Car not included. Unloading crew at Bengaluru: Sanjay + partner team.' });
    buildHistory(jB);
    jB.notes.push({ id: nid('N'), at: at(-1, 19), by: 'U20', text: 'Crossed Visakhapatnam. All good.', customerVisible: true });
    jB.notes.push({ id: nid('N'), at: at(0, 7, 30), by: 'U12', text: 'Truck halted 4 hrs at Vijayawada checkpost (e-way bill check). ETA pushed by half a day.', customerVisible: true });

    const jC = makeJob({ customer: 'Moumita Ganguly', phone: '98320 33333', type: 'Office', fromArea: 'Salt Lake Sector V', toArea: 'New Town Action Area 1', km: 7, moveAt: at(0, 18), status: 'Confirmed', captainId: 'U13', crewIds: ['U28', 'U30', 'U31', 'U24', 'U26'], vehicleId: 'V5', brief: 'Evening office shift (after 6 PM). Server rack — anti-static wrap. Building needs gate pass: collect from security desk.' });
    buildHistory(jC);

    const jD = makeJob({ customer: 'Rohit Banerjee', phone: '98330 44444', type: '1BHK', fromArea: 'Garia', toArea: 'Jadavpur', km: 6, moveAt: at(0, 7), status: 'Unloaded', captainId: 'U11', crewIds: ['U24', 'U26', 'U31'], vehicleId: 'V1' });
    jD.deliveryAt = at(0, 13);
    buildHistory(jD);

    const jE = makeJob({ customer: 'Sneha Mukherjee', phone: '98340 55555', type: '2BHK', fromArea: 'Lake Town', toArea: 'Rajarhat', km: 14, moveAt: at(-1, 8), status: 'Delivered', captainId: 'U11', crewIds: ['U21', 'U23', 'U25', 'U29'], vehicleId: 'V3' });
    jE.deliveryAt = at(-1, 16);
    buildHistory(jE, { dues: true });
    const missE = jE.items.find(i => i.name.includes('Utensils'));
    missE.status = 'missing'; delete missE.chk.deliveredAt; delete missE.chk.unloadedAt;

    const jF = makeJob({ customer: 'Arindam Bose', type: '2BHK', fromArea: 'Kasba', toArea: 'Santoshpur', km: 5, moveAt: at(-3, 9), status: 'Closed', captainId: 'U10', crewIds: ['U21', 'U25', 'U27', 'U29'], vehicleId: 'V2' });
    buildHistory(jF);

    // Upcoming
    const jG = makeJob({ customer: 'Payel Saha', type: '3BHK', fromArea: 'Behala', toArea: 'Howrah', km: 16, moveAt: at(1, 8), status: 'Confirmed', captainId: 'U10', crewIds: ['U21', 'U25', 'U29', 'U22', 'U23'], vehicleId: 'V5', brief: 'Old wooden almirah — dismantle carefully. Narrow staircase at pickup.' });
    buildHistory(jG);
    const jH = makeJob({ customer: 'Kunal Agarwal', type: '1BHK', fromArea: 'Dum Dum', toArea: 'Barasat', km: 12, moveAt: at(1, 9), status: 'Confirmed' });
    buildHistory(jH);
    const jI = makeJob({ customer: 'Tanushree Dutta', type: '2BHK', fromArea: 'Kasba', city: ['Bhubaneswar (Patia)', 440], moveAt: at(2, 8), status: 'Confirmed', captainId: 'U13', crewIds: ['U26', 'U28'] });
    buildHistory(jI);
    const jJ = makeJob({ customer: 'Arnab Majumdar', type: 'Car Transport', fromArea: 'Tollygunge', city: ['Siliguri', 570], moveAt: at(3, 9), status: 'Confirmed' });
    buildHistory(jJ);
    const jK = makeJob({ customer: 'Ishita Roy', type: '2BHK', fromArea: 'Bhowanipore', toArea: 'Baguiati', km: 15, moveAt: at(5, 8), status: 'Confirmed', captainId: 'U11', crewIds: ['U23', 'U27', 'U31', 'U26'], vehicleId: 'V3' });
    buildHistory(jK);
    const jL = makeJob({ customer: 'Sayan Kundu', type: '3BHK', fromArea: 'Park Circus', city: ['Pune (Hinjewadi)', 1990], moveAt: at(7, 8), status: 'Confirmed', vehicleId: 'V4' });
    buildHistory(jL);
    const jM = makeJob({ customer: 'Neha Jain', type: 'Office', fromArea: 'Esplanade', toArea: 'Salt Lake Sector V', km: 11, moveAt: at(10, 9), status: 'Confirmed', captainId: 'U12' });
    buildHistory(jM);
    const jN = makeJob({ customer: 'Vikram Sharma', type: '1BHK', fromArea: 'Ultadanga', toArea: 'Kestopur', km: 8, moveAt: at(12, 8), status: 'Confirmed' });
    buildHistory(jN);

    /* ---------- Live tickets ---------- */
    const tk = (o) => { const t = Object.assign({ id: nid('T'), priority: 'Normal', level: 1, ackAt: null, ackBy: null, ackNote: '', ackOnTime: false, resolvedAt: null, resolvedBy: null, resolution: '', status: 'Open', escalations: [], itemId: null }, o); db.tickets.push(t); return t; };
    const c1 = NOW - 12 * MIN;
    tk({ jobId: jA.id, customerId: jA.customerId, type: 'Callback', subject: 'Call me about AC uninstallation charges', message: 'The crew says AC uninstallation is extra. This was not told during the quote. Please call me.', raisedBy: jA.customerId, createdAt: c1, assignedTo: 'U10', slaDueAt: c1 + 30 * MIN });
    const c2 = NOW - 50 * MIN;
    tk({ jobId: jB.id, customerId: jB.customerId, type: 'Delay', priority: 'High', subject: 'Truck delayed — no update since morning', message: 'Delivery was promised for tomorrow. Driver phone is switched off. Need an exact ETA.', raisedBy: jB.customerId, createdAt: c2, level: 2, assignedTo: 'U02', slaDueAt: c2 + 60 * MIN, escalations: [{ at: c2 + 30 * MIN, fromId: 'U12', toId: 'U02', level: 2 }] });
    const c3 = NOW - 100 * MIN;
    tk({ jobId: jE.id, customerId: jE.customerId, type: 'Billing', priority: 'High', subject: 'Discount promised by owner not in final bill', message: 'Owner promised ₹1,000 discount on the phone during booking. Final bill does not show it. Nobody is picking up. I will pay the balance only after this is fixed.', raisedBy: jE.customerId, createdAt: c3, level: 3, assignedTo: 'U01', slaDueAt: c3 + 90 * MIN, escalations: [{ at: c3 + 30 * MIN, fromId: 'U11', toId: 'U02', level: 2 }, { at: c3 + 60 * MIN, fromId: 'U02', toId: 'U01', level: 3 }] });
    const c4 = at(-1, 17);
    tk({ jobId: jE.id, customerId: jE.customerId, type: 'Missing item', priority: 'High', subject: `Missing: ${missE.name} (${missE.tag})`, message: 'One carton of kitchen utensils not received.', raisedBy: jE.customerId, createdAt: c4, assignedTo: 'U11', slaDueAt: c4 + 30 * MIN, status: 'Acknowledged', ackAt: c4 + 14 * MIN, ackBy: 'U11', ackOnTime: true, ackNote: 'Promised callback / action', itemId: missE.id });
    T(jE, c4, jE.customerId, `Customer reported missing item ${missE.tag} — ${missE.name}`);
    const c5 = at(-1, 11);
    tk({ jobId: jD.id, customerId: jD.customerId, type: 'Callback', subject: 'Confirm crew reporting time', message: 'What time will the team come tomorrow?', raisedBy: jD.customerId, createdAt: c5, assignedTo: 'U02', slaDueAt: c5 + 60 * MIN, status: 'Resolved', ackAt: c5 + 52 * MIN, ackBy: 'U02', ackOnTime: true, level: 2, escalations: [{ at: c5 + 30 * MIN, fromId: 'U11', toId: 'U02', level: 2 }], resolvedAt: c5 + 60 * MIN, resolvedBy: 'U02', resolution: 'Told customer team will report at 7 AM.' });

    /* ---------- Live pings ---------- */
    db.pings.push({ id: nid('P'), fromId: 'U02', toId: 'U27', jobId: jA.id, message: 'You are late for Salt Lake site. Bring 20 extra cartons + tape from godown.', createdAt: NOW - 4 * MIN, dueAt: NOW + 6 * MIN, ackAt: null, status: 'Pending', reply: '' });
    db.pings.push({ id: nid('P'), fromId: 'U02', toId: 'U31', jobId: jC.id, message: 'Confirm for evening office shift at Sector V (6 PM).', createdAt: NOW - 35 * MIN, dueAt: NOW - 25 * MIN, ackAt: null, status: 'Missed', reply: '' });
    db.pings.push({ id: nid('P'), fromId: 'U13', toId: 'U30', jobId: jC.id, message: 'Bring AC tools — 3 split ACs to uninstall at office.', createdAt: NOW - 70 * MIN, dueAt: NOW - 60 * MIN, ackAt: NOW - 66 * MIN, status: 'Acknowledged', reply: 'Ji, done' });
    db.pings.push({ id: nid('P'), fromId: 'U02', toId: 'U12', jobId: jB.id, message: 'Customer escalated delay. Share exact ETA + call him.', createdAt: NOW - 18 * MIN, dueAt: NOW - 8 * MIN, ackAt: null, status: 'Missed', reply: '' });

    /* ---------- Live commitments ---------- */
    const cm = o => db.commitments.push(Object.assign({ id: nid('C'), status: 'Open', closedAt: null, source: 'manual', overdueNotified: false }, o));
    cm({ jobId: jE.id, customerId: jE.customerId, text: 'Call customer back about the ₹1,000 discount', byId: 'U01', createdAt: at(-2, 12), dueAt: NOW - 2 * HR });
    cm({ jobId: jE.id, customerId: jE.customerId, text: `Trace missing carton ${missE.tag} at godown & deliver it`, byId: 'U11', createdAt: c4 + 14 * MIN, dueAt: at(0, 18), source: 'ticket' });
    cm({ jobId: jA.id, customerId: jA.customerId, text: 'Share photos of packed fragile items on WhatsApp', byId: 'U10', createdAt: at(0, 8, 30), dueAt: at(0, 13) });
    cm({ jobId: jB.id, customerId: jB.customerId, text: 'Daily truck location update by 8 PM', byId: 'U12', createdAt: at(-3, 10), dueAt: at(0, 20) });
    cm({ jobId: jG.id, customerId: jG.customerId, text: 'Send packing schedule & material list', byId: 'U02', createdAt: at(-1, 15), dueAt: at(0, 17) });
    cm({ jobId: jC.id, customerId: jC.customerId, text: 'Arrange building gate pass before 5 PM', byId: 'U13', createdAt: at(-1, 12), dueAt: at(0, 17) });
    cm({ jobId: jF.id, customerId: jF.customerId, text: 'Owner to personally call for feedback', byId: 'U01', createdAt: at(-2, 18), dueAt: at(-1, 19), status: 'Kept', closedAt: at(-1, 18), overdueNotified: true });

    /* ---------- Leads ---------- */
    const L = (o) => {
      const lead = Object.assign({ id: nid('L'), phone: ('9' + int(100000000, 999999999)).replace(/(\d{5})(\d{5})/, '$1 $2'), assignedTo: pick(['U03', 'U03', 'U02']), notes: '', log: [], quote: null, surveyAt: null, surveyBy: null, jobId: null, lostReason: '', floorsFrom: int(0, 4), floorsTo: int(0, 4), liftFrom: chance(.5), liftTo: chance(.5) }, o);
      if (!lead.name) { let n; do { n = pick(FIRST) + ' ' + pick(LAST); } while (usedNames.has(n)); usedNames.add(n); lead.name = n; }
      lead.log.push({ at: lead.createdAt, by: 'system', text: `Lead created from ${lead.source}` });
      db.leads.push(lead); return lead;
    };
    const city = () => pick(CITIES);
    const lt = (status, created, extra = {}) => {
      const type = extra.type || pick(['1BHK', '2BHK', '2BHK', '3BHK', 'Office']);
      const ic = extra.ic !== undefined ? extra.ic : chance(.3);
      const cc = city();
      return L(Object.assign({ status, type, fromArea: pick(AREAS), to: ic ? cc[0] : pick(AREAS), distanceKm: ic ? cc[1] : int(5, 25), moveAt: at(int(4, 30), 8), source: pick(['Website', 'Google', 'JustDial', 'Referral', 'Walk-in', 'Facebook', 'Phone call']), createdAt: created, followUpAt: created + 2 * HR }, extra));
    };
    lt('New', NOW - 20 * MIN, { followUpAt: NOW + 40 * MIN, notes: 'Wants packing on a Sunday.' });
    lt('New', NOW - 95 * MIN, { followUpAt: NOW - 35 * MIN });
    lt('New', NOW - 3 * HR, { followUpAt: NOW - 2 * HR, source: 'JustDial' });
    lt('New', NOW - 6 * HR, { followUpAt: at(0, 19) });
    const lc = [lt('Contacted', at(-2, 11), { followUpAt: NOW - 3 * HR, notes: 'Asked for price for 2BHK with AC uninstall.' }), lt('Contacted', at(-1, 16), { followUpAt: at(1, 11) }), lt('Contacted', at(-3, 10), { followUpAt: at(0, 16) }), lt('Contacted', at(-4, 12), { followUpAt: NOW - 26 * HR })];
    lc.forEach(l => l.log.push({ at: l.createdAt + HR, by: l.assignedTo, text: 'Called customer — interested, wants survey' }));
    const ls = [lt('Survey Scheduled', at(-2, 10), { surveyAt: at(1, 11), surveyBy: 'U12', followUpAt: at(1, 14) }), lt('Survey Scheduled', at(-1, 12), { surveyAt: at(0, 16), surveyBy: 'U10', followUpAt: at(0, 18) }), lt('Survey Scheduled', at(-3, 15), { surveyAt: at(2, 10), surveyBy: 'U13', followUpAt: at(2, 13) })];
    ls.forEach(l => l.log.push({ at: l.createdAt + 2 * HR, by: l.assignedTo, text: `Survey scheduled with ${db.users.find(u => u.id === l.surveyBy).name}` }));
    for (let i = 0; i < 4; i++) {
      const l = lt('Quoted', at(-int(1, 6), 12), { followUpAt: i === 0 ? NOW - 5 * HR : at(int(0, 3), 12) });
      const veh = Pricing.defaultVehicle[l.type];
      l.quote = Pricing.calc({ type: l.type, distanceKm: l.distanceKm, vehicle: veh, floorsFrom: l.floorsFrom, floorsTo: l.floorsTo, liftFrom: l.liftFrom, liftTo: l.liftTo, insurance: l.distanceKm > 60, declaredValue: Pricing.declared[l.type], discount: 0 }, db.settings);
      l.quote.sentAt = l.createdAt + 26 * HR;
      l.log.push({ at: l.createdAt + 26 * HR, by: l.assignedTo, text: `Quote sent: ₹${l.quote.total.toLocaleString('en-IN')}` });
    }
    [[jG, 'Referral'], [jI, 'Google']].forEach(([j, src]) => {
      const c = db.customers.find(x => x.id === j.customerId);
      const l = L({ name: c.name, phone: c.phone, status: 'Won', type: j.type, fromArea: j.from.area, to: j.to.area, distanceKm: j.distanceKm, moveAt: j.moveAt, source: src, createdAt: j.createdAt - 2 * DAY, followUpAt: null, jobId: j.id, quote: j.quote });
      l.log.push({ at: j.createdAt, by: 'U03', text: `Won — converted to job ${j.id}` });
      j.leadId = l.id;
    });
    lt('Lost', at(-5, 11), { lostReason: 'Price too high', followUpAt: null });
    lt('Lost', at(-8, 15), { lostReason: 'Chose another mover', followUpAt: null });

    /* ---------- Attendance today ---------- */
    [...sups, ...crewIds].forEach(id => {
      if (['U27', 'U31'].includes(id)) return; // not checked in yet
      const t = at(0, 6, int(30, 59));
      if (t <= NOW) db.attendance.push({ userId: id, at: t });
    });

    /* ---------- Starter notifications ---------- */
    const nt = (userId, text, link, a) => db.notifications.push({ id: nid('NT'), userId, text, link, at: a, read: false });
    nt('U02', `New lead from Website: ${db.leads[0].name}`, `#/lead/${db.leads[0].id}`, NOW - 20 * MIN);
    nt('U10', `Customer ${db.customers.find(c => c.id === jA.customerId).name} requested a callback`, `#/tickets`, c1);
    nt(jA.customerId, `Your Move Captain is Bikash Mondal. He is your single point of contact from packing to delivery.`, '#/home', at(-2, 12));
    nt(jE.customerId, `Your request about the missing carton has been acknowledged by Rakesh Yadav.`, '#/help', c4 + 14 * MIN);

    return db;
  }

  return { generate, nextId, makeItems: type => makeItems(type, Math.random), AREAS, CITIES };
})();
