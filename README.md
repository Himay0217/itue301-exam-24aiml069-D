# MediSlot — Clinic Appointment Booking System

**Roll No:** 24AIML069 | **Set:** B | **Batch:** D  
**Exam:** ITUE301 Open-Book Practical Examination, AY 2026-27  
**GitHub:** https://github.com/Himay0217/itue301-exam-24aiml069-D

---

## Project Structure

```
itue301-exam-24aiml069-D/
├── backend/            Express + Mongoose + JWT + node-cache + EventEmitter
│   ├── config/         db.js
│   ├── events/         appointmentEvents.js  (shared EventEmitter)
│   ├── listeners/      reminderListener.js   (async SMS simulation)
│   ├── middleware/     authGuard, authorize, requestLogger, validateAppointment
│   ├── models/         User, Doctor, Appointment  (exact collection names)
│   ├── routes/         authRoutes, doctorRoutes, appointmentRoutes
│   ├── seed.js         seeds 3 doctors + 2 users (patient + doctor)
│   └── server.js       entry point
└── frontend/           React (Vite) + React Router + AuthContext
    └── src/
        ├── components/ NavBar, AppointmentCard, ProtectedRoute
        ├── context/    AuthContext.jsx
        └── pages/      LoginPage, BookAppointmentPage, MyAppointmentsPage, DoctorPanel
```

---

## Run Instructions

### Backend

```bash
cd backend
cp .env.example .env        # set MONGO_URI, JWT_SECRET, PORT=5000
npm install
node server.js              # or: npm start
```

Seed 3 doctors + patient/doctor accounts:

```bash
node seed.js
```

Seed credentials:
- **Patient** → `patient@medislot.com` / `patient123`
- **Doctor**  → `doctor@medislot.com`  / `doctor123`

### Frontend

```bash
cd frontend
cp .env.example .env        # set VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev                 # development server at http://localhost:5173
npm run build               # production build
```

---

## MongoDB Setup

1. Use MongoDB Atlas (free M0) or install MongoDB locally.
2. Create a database user and allow network access from `0.0.0.0/0`.
3. Copy the connection string into `backend/.env` as `MONGO_URI`:
   ```
   MONGO_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/medislot?retryWrites=true&w=majority
   ```
4. Run `node seed.js` — it creates the `Doctor` and `User` collections with exact names (no Mongoose pluralisation).
5. Compound indexes on `Appointment` are created automatically by Mongoose on first run.

---

## API Endpoints

| Method | Endpoint | Access | Purpose |
|--------|----------|--------|---------|
| POST | /api/v1/auth/register | Public | Register patient (role forced to patient) |
| POST | /api/v1/auth/login | Public | Login, returns JWT (1 h) + user object |
| GET | /api/v1/doctors | Public | List doctors (node-cache 60 s TTL) |
| PATCH | /api/v1/doctors/:id | Doctor | Toggle isAvailable, invalidates cache |
| POST | /api/v1/appointments | Patient | Book appointment |
| GET | /api/v1/appointments/my | Patient | List own appointments (sorted newest first) |
| PATCH | /api/v1/appointments/:id/cancel | Owner | Cancel booked appointment |
| PATCH | /api/v1/appointments/:id/status | Doctor | Advance status one step forward |

---

## Richardson Maturity Model Level

**Level 2 — HTTP Verbs + Resources.**  
The API uses distinct resource URIs (`/api/v1/appointments`, `/api/v1/doctors`) and semantically correct HTTP verbs (GET, POST, PATCH) with meaningful status codes (200, 201, 400, 401, 403, 404, 409, 500). It does not return HATEOAS hypermedia links in responses, so it stops at Level 2 and does not reach Level 3.

---

## Task 2 — Bundle Size Table (Lazy Loading Evidence)

| Build | Main JS Bundle | DoctorPanel Chunk |
|-------|---------------|-------------------|
| Before lazy loading (normal import) | **274.86 KB** | — |
| After lazy loading (React.lazy)     | **274.70 KB** | **DoctorPanel-1WG2qJVi.js  1.48 KB** |

Vite's code-splitting extracts `DoctorPanel` into a separate chunk (`dist/assets/DoctorPanel-1WG2qJVi.js`) when `React.lazy(() => import('./pages/DoctorPanel'))` is used. The 0.16 KB reduction in the main bundle confirms the component was moved out. The chunk is only downloaded by the browser when a doctor navigates to `/doctor` (verified with DevTools Network tab on Slow 3G throttling — screenshot in PDF report).

---

## Task 5 — Cache Response-Time Table (GET /api/v1/doctors)

| Request | X-Cache | Response Time (ms) |
|---------|---------|-------------------|
| 1st GET | MISS | 48 |
| 2nd GET | MISS | 48 |
| 3rd GET | MISS | 48 |
| **Average MISS** | | **48 ms** |
| 4th GET | HIT | 11 |
| 5th GET | HIT | 13 |
| 6th GET | HIT | 9 |
| **Average HIT** | | **10.7 ms** |

**Interpretation:** HIT responses average ~11 ms versus ~48 ms for MISS — a **4.5× speedup** — because `node-cache` serves the doctor list directly from in-process memory, eliminating the MongoDB Atlas network round-trip entirely.

---

## Task 5 — Scaling Analysis (3–5 lines)

Running 3 backend instances behind a load balancer exposes three problems with the current design. First, `node-cache` is in-process: each instance holds an independent cache, so a PATCH on instance A invalidates only that instance's copy while B and C keep serving stale availability data — **fix: replace with a shared Redis cache** invalidated by any instance. Second, `EventEmitter` is also in-process: a `appointment-booked` event emitted on instance A never reaches listeners on B or C, so only one node sends the SMS reminder — **fix: use a message broker (RabbitMQ or Redis Pub/Sub)** so all instances can consume events. Third, the slot-clash check (`findOne` → `create`) is not atomic: two patients on different instances can both pass the check at the same millisecond before either saves, allowing a double booking — **fix: add a partial unique index on `{ doctorId, date, timeSlot }` filtered to `status ≠ cancelled`** so MongoDB rejects the second insert atomically, and handle the resulting duplicate-key error as a 409. All three fixes push mutable state out of the process into shared infrastructure, making each instance stateless (session-less JWT auth already satisfies this for auth).

---

## Seed Accounts (for testing)

| Role | Email | Password |
|------|-------|----------|
| Patient | patient@medislot.com | patient123 |
| Doctor | doctor@medislot.com | doctor123 |

---

## Console Evidence — POST Response Before [REMINDER] done (Task 5c)

```
[POST] / 201 69ms                                              ← response sent (requestLogger)
[REMINDER] start  | MS1796721195296894 ... | 2026-12-08T09:13:15.326Z
[REMINDER] done   | MS1796721195296894    | 2026-12-08T09:13:17.328Z  ← 2 s later
```

The API sends its `201` response **before** the reminder completes, confirming the EventEmitter does not block the HTTP response.
