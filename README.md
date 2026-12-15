# Sahani Packers & Movers: Operations CRM (demo)

Next.js (App Router, React 19). **No database:** the server generates about 6 months of realistic demo data in memory every time it starts. Every number on screen is computed from those records, and every button calls a real API action.

## Run it

```bash
npm install
npm run dev                     # → http://localhost:3000
```

Production build:

```bash
npm run build && npm start      # → http://localhost:3000
```

Data resets whenever the server restarts. You can also use **Reset demo data** in the demo dock at the bottom of the screen.

Logins are signed tokens (7-day expiry), so you stay logged in across server restarts. In production set a private `SESSION_SECRET` environment variable; without it a built-in demo secret is used.

> The in-memory data needs one long-running Node process (`next dev` or `next start`). On serverless hosting each instance would have its own copy, so plug in a database before deploying there.

## Logins (each role has its own login)

| Role | Username / password | What to show |
|---|---|---|
| Owner | `owner` / `owner123` | Dashboard of the 4 problems, escalations, promise tracker, staff scores, revenue, settings |
| Operations Manager | `priya` / `ops123` | Leads, dispatch, team assignment, ticket queue, crew pings |
| Sales | `amit` / `ops123` | Lead → quote → booking |
| Move Captain | `bikash` / `sup123` (also `rakesh`, `sanjay`, `tapas`) | Live packing job, item scanning, handovers |
| Service crew | `pintu` / `crew123` (also `mithun`, `raju`, …) | Phone-first screen: check-in, acknowledge pings |
| Customer | Booking ID + mobile (e.g. `SPM-24155` / `98300 11111`) | Track the move, verify items, request a callback, pay, review |

The login screen lists all demo accounts with one-tap login. The **Switch user** menu in the demo dock jumps between roles without logging out.

## How each problem is solved

| Problem | What the system does |
|---|---|
| **Different supervisor at each step, no coordination** | Every job has exactly **one Move Captain**, accountable from packing to delivery. Changing captain requires a **written handover note that the new captain must accept**; until then the old captain stays accountable. Every job has one shared **coordination feed** and timeline for office, captain, crew and customer. |
| **Owner doesn't pick up after commitment** | Every customer request has an **SLA**. If it isn't acknowledged in 30 min it **auto-escalates** Captain → Ops Manager → Owner (or the owner's delegate when the owner marks himself unavailable). Every promise made to a customer goes into the **Promise Tracker** with a deadline. Overdue promises alert the maker, Ops and the Owner, and the owner's own on-time record is on his dashboard. |
| **Missing items** | Every item is **tagged** (SP-001…) and **scanned at packing, loading, unloading and delivery**. A job **cannot move to the next stage** while any item is unaccounted for. The missing item must be flagged, which opens a high-priority ticket and alerts the owner. The customer verifies delivery item by item or with an OTP. |
| **Service boys don't take calls** | A call with no answer automatically sends a **ping** that must be acknowledged within 10 min. Missed pings alert the captain and lower that person's **accountability score**, which everyone can see. Crew also check in daily. |

## 5-minute demo script

1. **Owner** → dashboard: the 4 problem cards, "Needs your attention" (a billing complaint that went unanswered and escalated to the owner).
2. **Customer Ananya** (`SPM-24155`) → *Request callback*. Note the promise: Captain → Ops → Owner.
3. Click **+15 min** twice: the request escalates to Priya. Log in as **Priya** to see it with a red overdue badge.
4. **Bikash** → *Scan items* on SPM-24155. Try **Mark "Loaded"** (blocked: items not scanned). Scan a tag, *Scan all remaining*, then report one item missing. The stage unlocks and the owner is alerted.
5. **Pintu** (crew, phone view) → tap **On my way** on the waiting ping, then **Check in**.
6. **Customer Rohit** (`SPM-24158` / `98330 44444`) → *My Items* → tick items → **Confirm delivery** → pay → rate.
7. **Owner** → Staff Accountability: who answers and who doesn't, with each person's score.

## Project layout

```
app/                     Next.js routes: one folder per screen (/jobs, /job/[id], /tickets, …)
app/api/[...path]/       Route handler that serves the whole API
app/layout.jsx           Root layout, fonts, global CSS; providers.jsx shows login or the app shell
server/api.js            Login sessions, per-role data scoping, permission-checked actions, demo controls
server/db.js             In-memory store, every business action, the escalation engine
server/seed.js           Demo data generator (relative to "now", so it always looks live)
lib/logic.js             Business rules used by BOTH server and client: pricing, stage gates, SLA state, scores
lib/store.jsx            Client store context (polls every 4 s), lib/api.js fetch wrapper, lib/format.js
components/              UI kit, dialogs (every action), shared tables, app layout, role gate
views/                   Screen components: Dashboards, Jobs, Leads, Accountability, Admin, Customer portal, Login
```

Each `app/**/page.jsx` maps the signed-in role to a view (for example `/` is the owner dashboard, the captain's day or the customer's tracker). Roles without access see a "no access" message, and the API enforces the same rules.

### API

- `POST /api/login/staff` `{username,password}` · `POST /api/login/customer` `{bookingId,phone}` → `{token}`
- `GET /api/state?v=<version>` → the data this user may see (customers only get their own booking; crew only their jobs). Returns `{unchanged:true}` when nothing has changed.
- `POST /api/action/:name` → e.g. `raiseTicket`, `ackTicket`, `sendPing`, `scanTag`, `advanceStage`, `assignTeam`, `requestHandover`, `addPayment`, `convertLead` … Each one checks role and job ownership on the server.
- `POST /api/demo/clock` `{min}` (fast-forward the simulated clock) · `POST /api/demo/reset`

The escalation engine runs on the server every 5 s, whether or not anyone is logged in.

## Going to production (next steps)

- Replace the in-memory store in `server/db.js` with a database (PostgreSQL/MongoDB). The actions and routes stay the same.
- Hash passwords; send OTPs for customer login.
- Hook notifications and pings to **WhatsApp/SMS** and calls to a **click-to-call masked number** provider (Exotel/Knowlarity) so calls are logged automatically.
- Use the phone camera to scan QR labels on cartons instead of typing tags.
