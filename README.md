# CampusEDGE: Hostel Management System

A hostel management portal for students and wardens: hostel allotment, gate passes, a QR-based mess wallet, visitor passes, complaints, fee bills and more, all in one web app.

> **Stack:** Node.js + Express 5 · MongoDB Atlas (Mongoose) · React 18 (single-page, loaded from CDN) · QRCode.js · html5-qrcode

---

## Highlights

| | Feature | What it does |
|---|---|---|
| 🧑‍🎓 | **Student registration** | New students sign up with their academic and guardian details. Accounts are saved in the database, and passwords are hashed. |
| 🏠 | **Hostel allotment** | Form groups of up to 4 via invite links, rank hostels, and get rooms allotted by group average CGPA. |
| 🚪 | **Gate pass workflow** | Students request outings; the warden approves or rejects with a reason. Status updates live every 5 seconds. |
| 🍽️ | **Mess QR wallet** | Scan the mess QR to mark a meal. Points are deducted by meal time, with paneer/egg specials priced at ₹75. |
| 🔐 | **Signed QR passes** | HMAC-signed Exit/Entry and visitor QR passes that guards can verify. |
| 🛡️ | **Guard portal** | Security guards scan student QR passes with a camera, log entries and exits, and flag curfew violations after 8:30 PM. |
| ⭐ | **Room ratings** | Residents rate their room on 4 categories. Hostel averages show while students rank preferences, and the warden sees the lowest-rated rooms. |
| 🎨 | **Blue & gold theme + dark mode** | A clean, responsive UI built on a shared design system, with a light/dark toggle in the header. |

---

## Quick Start

**Requirements:** [Node.js](https://nodejs.org) **20 or newer** (`node -v`), Git, and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (or a local MongoDB).

```bash
git clone https://github.com/NamanBansal9/Hostel-Management-System-CampusEdge-.git
cd Hostel-Management-System-CampusEdge-/code/backend
npm install
cp .env.example .env        # Windows: Copy-Item .env.example .env
```

Open `.env` and set `MONGODB_URI` to your Atlas connection string (see below). Then:

```bash
npm start
```

Open **http://localhost:5000**. The backend serves the frontend too, so no second server is needed.
On the first start with an empty database, demo data is created automatically.

| Command | Purpose |
|---|---|
| `npm start` | Connect to MongoDB and start the server on port 5000 |
| `npm run reset-db` | Delete the database (recreated with demo data on next start) |

<details>
<summary><b>MongoDB Atlas setup (one time, free)</b></summary>

1. Create a free **M0** cluster at mongodb.com/atlas.
2. **Database Access** → add a database user with a password (letters and numbers only is easiest).
3. **Network Access** → **Add IP Address** → **Allow access from anywhere** (`0.0.0.0/0`).
4. **Connect → Drivers** → copy the `mongodb+srv://...` string and put it in `code/backend/.env`:
   ```
   MONGODB_URI=mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/
   ```
   Replace `USER` and `PASS`. **Never commit `.env`**; it's git-ignored.

The whole team can share one Atlas cluster: everyone puts the same `MONGODB_URI` in their own `.env`.
No Atlas? Leave `MONGODB_URI` unset and the server uses a local MongoDB at `mongodb://127.0.0.1:27017`.
</details>

## Install on a phone

CampusEDGE can be installed as a Progressive Web App (PWA) on Android and iPhone. The phone app uses the same web frontend and API, so keep the Express server and MongoDB database deployed and reachable. For a real deployment, set `MONGODB_URI`, `JWT_SECRET`, and `QR_HMAC_SECRET` in the host's environment and serve the app over HTTPS. The frontend and `/api` must share the same origin; the backend serves the frontend from `code/frontend`.

After deploying, open the HTTPS site on your phone:

- **Android / Chrome:** use the browser menu and choose **Install app** or **Add to Home screen**.
- **iPhone / Safari:** tap **Share**, then **Add to Home Screen**.

The app needs an internet connection for sign-in and hostel data. Camera-based QR scanning requires browser permission and a secure HTTPS connection. To run the project locally, open `http://localhost:5000` on the same computer; phones cannot use their own `localhost` to reach a server running on another device.

## Public demo deployment (Vercel + MongoDB Atlas)

The backend is configured for Vercel's Hobby plan and serves the app as an Express function, while Vercel serves the copied frontend assets from its CDN. The Hobby plan is free for personal and non-commercial projects; this hosting setup is intended for the class demo, not a production hostel system. See [Express on Vercel](https://vercel.com/docs/frameworks/backend/express) and [Hobby plan limits](https://vercel.com/docs/plans/hobby).

1. Create a MongoDB Atlas cluster and database user. Use a strong database password and add `0.0.0.0/0` to the Atlas IP access list so the hosted function can connect.
2. In Vercel, choose **Add New → Project**, connect the repository, and keep the **Root Directory** at the repository root. If the repository does not appear, ask Naman to authorize Vercel's GitHub app for it or fork the repository into your own GitHub account and import that fork.
3. Add these environment variables in the Vercel project settings for Production: `MONGODB_URI`, `MONGODB_DB` (`campusedge`), `JWT_SECRET`, `QR_HMAC_SECRET`, `DEMO_STUDENT_PASSWORD`, `DEMO_WARDEN_PASSWORD`, and `DEMO_GUARD_PASSWORD`. Keep them private. Use unique random secrets and demo passwords of at least 16 characters. Never put them in GitHub or chat.
4. Deploy the project, then open its `vercel.app` URL. The first API request initializes the database and seeds the demo records. Use the demo email addresses shown in the login screens with the passwords you configured.

Use a fresh Atlas database for the demo: existing accounts are not overwritten when demo passwords change. Vercel's Hobby plan has function duration and usage limits; the project sets a 60-second maximum for its first database initialization. See [MongoDB Atlas free cluster setup](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/).

<details>
<summary><b>Windows notes</b></summary>

- Install Node with `winget install OpenJS.NodeJS.LTS`, then open a **new** PowerShell window.
- If `npm` says *running scripts is disabled*, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
- If `git clone` fails midway on slow Wi-Fi, use `git clone --depth 1 ...`.
- If the server says *Could not connect to MongoDB*, check the user and password in `MONGODB_URI` and that Atlas Network Access allows your IP.
</details>

<details>
<summary><b>Port 5000 already in use?</b></summary>

If `curl localhost:5000/api/status` returns a non-CampusEDGE page, another app (often a Docker container) is using the port.
Linux: `sudo ss -ltnp | grep 5000`, then `docker stop <name>`. Or run on another port with `PORT=5001 npm start`, but note the frontend expects the API on 5000.
</details>

### Demo accounts

| Role | Demo account |
|---|---|---|
| Student | `naman@campusedge.edu` |
| Warden / Admin | `warden@campusedge.edu` |
| Security Guard | `guard@campusedge.edu` |
| 200 allotment students | rolls `1024171000` – `1024171199` |

Each sign-in page has a **Continue as … Demo** button. The server signs into that role's shared demo account using its configured password; demo passwords are not sent to the browser. Anyone with access to the public app can use these accounts, so keep only sample data in the demo database. To try it as a new student, click **Create an account**.

---

## Features

### 1. Registration & Login
- **Sign-up form** with name, roll number (9–12 digits), email, password (8+ characters), gender, CGPA, course, year, phone, guardian details and address.
- Validated on both the browser and the server. Duplicate emails or roll numbers are rejected, and all errors are shown at once.
- Login works with **email or roll number**. You stay signed in for 7 days.
- Passwords are **scrypt-hashed**. Tokens are HMAC-signed and checked on every request.
- If a session expires, you're signed out automatically and taken back to login.
- Wardens can't self-register; admin accounts are seeded.

### 2. Hostel Allotment (`Home (Allotment)` tab)
**Students**
- **Create a group** (1–4 members, same block). The creator becomes the leader and gets a **6-character invite code / link** (`/?join=CODE`).
- Friends open the link, sign in, and the code is pre-filled → **Join**.
- The leader **ranks hostels** with ↑ ↓. Members can leave; leadership passes on automatically.
- After publishing: a **result card** with hostel, room, room type, which choice was met, merit rank and roommates.

**Warden** (`Admin Dashboard → Hostel Allotment`)
- **Merit list preview** → **Run Allotment** (draft, can re-run) → **Publish Results** → students' hostel/room update across the app.
- **Reset Round** clears results and restores previous rooms.
- Stats cards, per-hostel occupancy bars, searchable results table and a list of groups without a room.

**Rules**

| Rule | Detail |
|---|---|
| Hostels | **A, B → Boys** · **C, D → Girls** (219 beds total) |
| Room types | Single AC · Single Non-AC · 2-Seater AC · 3-Seater · 4-Seater |
| Ranking | Group **average CGPA** (high → low); ties go to the group created first |
| Placement | 1. Exact-size room: 1st choice → 2nd choice → other hostels in the block<br>2. Smallest **larger** room, same order<br>3. **Split** across the fewest rooms, inside one hostel if possible (e.g. 4 → 2+2), else across the block<br>4. No room only if the block has no beds left |
| Fairness | Never paired with strangers (split rooms hold only your group); groups lock once the allotment is run |

### 3. Gate Pass (outing permission)
- **Student → Gate Pass Request:** destination, reason, leaving time, return time. Full **history** with status and warden remarks.
- **Warden → Gate Pass Requests:** filter Pending / Approved / Rejected / All, then **Approve** or **Reject with an optional reason**.
- Both sides **auto-refresh every 5 seconds**, so no reload is needed.

### 4. Mess Wallet & QR Entry (`Mess Points` tab)
- Wallet balance (1 point = ₹1), recharge (first recharge must reach the 50% deposit of ₹10,000), today's menu, and transactions.
- The warden prints the **mess QR** (`Admin Dashboard → Mess QR`). Students scan it with their **phone camera**; there's no app to install.
- **Points are deducted only when you scan**, so skipping a meal costs nothing.

| Meal | Time (IST) | Price |
|---|---|---|
| Breakfast | 7:00 – 9:00 AM | ₹30 |
| Lunch | 12:00 – 3:00 PM | ₹50 · **₹75** if paneer/egg |
| Dinner | 7:00 – 9:00 PM | ₹50 · **₹75** if paneer/egg |

- One scan per meal per day. Scans outside meal hours, repeat scans and forged QRs are all rejected with a clear message.
- The weekly menu (Sodexo Agira, 1–15 Oct) is in `weekly_menu` in `server.js`. Specials are **Tue lunch** and **Fri dinner**.

### 5. Guard Portal (`Guard Portal` tab)
- Guard login (admins can use it too). Shows the guard on duty, the IST clock and whether the 8:30 PM curfew is active.
- **Live camera scanner** (html5-qrcode) or paste a QR link → verifies the HMAC signature and expiry, shows the student and any approved gate pass.
- **Record ENTRY / EXIT**. Entries after 8:30 PM are auto-flagged **LATE** with the minutes late.
- Stats (movements today, curfew violations, students outside), movement register, student quick lookup by name or roll number, curfew violations report.

### 6. Room Ratings (`Room Rating` tab)
- After allotment results are published, students rate **their own room** 1–5 on **Cleanliness, Ventilation & Light, Furniture, Quietness**, plus an optional comment (max 500 characters). They can edit it any time.
- Reviews show the first name and last initial only (e.g. "Naman B.").
- **Hostel averages** (overall, per category and per room type) appear on the Room Rating tab and as ★ badges next to each hostel while ranking preferences.
- **Warden → Room Ratings:** hostel scorecards, the 10 lowest-rated rooms, and recent reviews.
- Ratings from earlier rooms are kept as past ratings. The demo data includes 140 past-semester ratings.

### 7. Other modules
- **Dashboard:** inside/outside status, profile, mess balance, late entries (curfew 8:30 PM), unpaid bills.
- **Exit / Entry QR:** a signed QR valid for 5 minutes, with a verification page for guards.
- **Visitor Pass:** inter-hostel visit QR tickets.
- **Notices · Fee Bills · Vacation Leave · Holidays · Complaints · Movement Logs**

---

## Project Structure

```
code/
├── backend/
│   ├── server.js          # Express API + Mongoose models + allotment engine (single file)
│   ├── package.json       # npm start / npm run reset-db
│   ├── .env.example       # copy to .env and add your MONGODB_URI
│   └── .gitignore         # ignores node_modules/ and .env
├── frontend/
│   ├── index.html         # ★ the live app: React via CDN, all pages + styles
│   └── src/App.jsx        # older Vite app, NOT loaded (see Known Issues)
├── README.md              # this file
└── HANDOVER_README.md     # deep technical notes for developers
```

---

## Data Storage

**Everything is saved in MongoDB** and survives restarts. Hostel/room layouts and the weekly mess menu are configuration in `server.js`.

| Area | Collections |
|---|---|
| Accounts | `users` |
| Allotment | `groups` · `groupmembers` · `allotmentrounds` · `allotmentresults` · `allotmentassignments` · `allotmentpreviouses` |
| Gate & guard | `gatepasses` · `movements` · `visitorpasses` |
| Mess | `messwallets` · `messrecharges` · `messtransactions` |
| Ratings | `roomratings` |
| Other | `complaints` · `vacationleaves` · `notices` · `bills` · `holidays` · `counters` (numeric IDs) |

Safety rules enforced by the database: unique email and roll number, one group per student, one mess scan per student per meal per day, and one rating per student per room. Mess deductions are atomic, so the balance can never go negative.

---

## API Reference

All protected routes need the header `Authorization: Bearer <token>`. Every response has the shape `{ success, message, ... }`.

<details>
<summary><b>Auth</b></summary>

| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/register` | public |
| POST | `/api/auth/login` | public |
| GET | `/api/auth/me` | logged in |
</details>

<details>
<summary><b>Hostel allotment</b></summary>

| Method | Route | Access |
|---|---|---|
| GET | `/api/allotment/hostels` | logged in |
| GET | `/api/allotment/me` | student |
| POST | `/api/allotment/group` · `/group/join` · `/group/leave` | student |
| PUT | `/api/allotment/group/preferences` | group leader |
| GET | `/api/admin/allotment` | admin |
| POST | `/api/admin/allotment/run` · `/publish` · `/reset` | admin |
</details>

<details>
<summary><b>Gate pass</b></summary>

| Method | Route | Access |
|---|---|---|
| POST | `/api/gatepass` | student |
| GET | `/api/gatepass/history` | student |
| GET | `/api/admin/gatepass?status=PENDING` | admin |
| PATCH | `/api/admin/gatepass/:id/approve` · `/reject` | admin |
</details>

<details>
<summary><b>Mess</b></summary>

| Method | Route | Access |
|---|---|---|
| GET | `/api/mess/wallet` · `/today` · `/transactions` | student |
| GET | `/api/mess/weekly-menu` | public |
| POST | `/api/mess/recharge` | student |
| POST | `/api/mess/scan` | student |
| GET | `/api/admin/mess/qr/:messId` | admin |
</details>

<details>
<summary><b>Guard</b></summary>

| Method | Route | Access |
|---|---|---|
| GET | `/api/guard/dashboard` | guard / admin |
| POST | `/api/guard/verify-scan` | guard / admin |
| POST | `/api/guard/record-movement` | guard / admin |
| GET | `/api/guard/students/search?q=` | guard / admin |
</details>

<details>
<summary><b>Room ratings</b></summary>

| Method | Route | Access |
|---|---|---|
| GET | `/api/ratings/summary` | logged in |
| GET | `/api/ratings/room/:roomId` | logged in |
| GET | `/api/ratings/me` | student |
| POST | `/api/ratings` | student (own allotted room) |
| GET | `/api/admin/ratings` | admin |
</details>

<details>
<summary><b>Other</b></summary>

`GET /api/status` · `GET /api/student/dashboard` · `POST /api/qr/generate/movement` · `POST /api/qr/generate/visitor` · `GET /api/qr/verify` · `GET /api/movements` · `GET|POST /api/complaints` · `GET|POST /api/vacation-leaves` · `GET /api/notices` · `GET /api/bills` (own bills) · `POST /api/bills/pay` (own bills) · `GET /api/holidays`
</details>

---

## Design System

| Token | Value |
|---|---|
| Primary (blue) | `#0284C7 → #0EA5E9` gradient: main buttons, active tabs |
| Accent (gold) | `#F59E0B → #D97706` gradient: payments, print, specials, pending |
| Background | `#F8FAFC` with soft blue/amber radial glows |
| Cards | white · `1px #E2E8F0` border · 20px radius |
| Status | green = approved/paid · amber = pending/special · red = rejected/late |
| Fonts | **Outfit** (UI) · **JetBrains Mono** (numbers, roll numbers, codes) |

**Dark mode:** light is the default. The ☾/☀ button in the header switches themes, and the choice is saved per browser (`localStorage` key `campusedge_theme`). Dark colours are defined once under `:root[data-theme="dark"]`, so new components that use the CSS variables (`var(--bg-card)`, `var(--text-main)`, `var(--border-color)`, ...) get dark mode for free. Avoid hardcoded colours like `#FFFFFF` in inline styles. QR codes always stay on white so they can be scanned.

Reusable classes: `.card` `.card-gold` `.btn` `.btn-gold` `.btn-outline` `.btn-danger` `.badge` `.badge-success|gold|danger` `.input` `.panel` `.mono`

---

## Testing Tips

- **Two roles at once:** use a normal window for the student and an incognito window for the warden.
- **Mess scans outside meal hours (Linux):** `faketime '2026-10-16 20:30:00' npm start` simulates Friday dinner (₹75). On Windows, temporarily widen `MEAL_WINDOWS` in `server.js`, and don't commit that change.
- **Phone testing:** open `http://<laptop-IP>:5000` on the laptop (so the QR has the right address) with the phone on the same Wi-Fi.
- **Fresh start:** `npm run reset-db` (wipes the shared Atlas database for everyone using it).
- **Test the guard flow:** student opens **Exit / Entry QR**; the guard scans it in **Guard Portal** (or pastes the link) and records the movement.

---

## Known Issues

- `frontend/src/App.jsx` + `main.jsx` form a separate Vite app that **nothing loads**. `index.html` is the real frontend. The team needs to decide whether to delete `src/` or migrate into it.
- `db.js` / `schema.sql` (MySQL) are **unused**; the backend runs on MongoDB.
- Multi-step operations (publish/reset allotment) don't use database transactions, so a crash midway could leave partial data. Fix it with Reset Round.
- The guard scan accepts any approved gate pass for that student, not just one valid for today.
- The mess QR is static: a photo of it works from anywhere, but each student is still charged and limited to one scan per meal.
- The weekly menu is hardcoded and must be updated every 15 days.

## Roadmap

- [ ] Warden replies to / resolves complaints; act on low-rated rooms
- [ ] Room swaps with warden approval + audit log
- [ ] Admin: edit the weekly menu, manually assign a group to a room
- [ ] Approved gate pass unlocks the Exit QR; auto-flag late returns
- [ ] Student profile editing, password reset
- [ ] Notifications (in-app / email) when results publish or a pass is reviewed
- [ ] Split `server.js` / `index.html` into modules

---

## Changelog

| Date | Update |
|---|---|
| 14 Oct 2026 | Gate pass request → approve/reject with reason + history, 5 s live polling |
| 14 Oct 2026 | Mess QR entry: meal windows, ₹30/₹50/₹75 pricing, one scan per meal, weekly menu |
| 14 Oct 2026 | Warden login + Admin Dashboard (gate passes, printable mess QR) |
| 15 Oct 2026 | Removed fake demo mess transaction; deduction only on scan |
| 15 Oct 2026 | New blue & gold design system (Outfit + JetBrains Mono) |
| 28 Oct 2026 | Hostel allotment: groups, invite links, preferences, CGPA merit allotment, run/publish/reset, 200-student demo |
| 28 Oct 2026 | Student registration, SQLite database, hashed passwords, signed tokens, auto-logout, JSON error handling |
| 28 Oct 2026 | Allotment fallback: other hostels in the block, then split groups across the fewest rooms, so every grouped student gets a bed |
| 22 Nov 2026 | Security guard role + Guard Portal (camera QR scanning, entry/exit log, curfew flags, student lookup) |
| 22 Nov 2026 | Backend moved to **MongoDB Atlas** (Mongoose): every module now persists; full API check (122 automated checks passing) |
| 22 Nov 2026 | **Room ratings**: residents rate their room on 4 categories; hostel stars in preferences; warden ratings dashboard |
| 22 Nov 2026 | Fixes: per-student bills (no more paying others' bills), dashboard no longer shows other students' mess transactions, complaints need a title and description |
| 22 Nov 2026 | **Dark mode**: header toggle, light by default, choice remembered per browser; covers all portals including Guard |
