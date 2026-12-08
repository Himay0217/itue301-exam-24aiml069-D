# MediSlot — Clinic Appointment Booking System

**Roll No:** 24AIML069 | **Set:** B | **Batch:** D  
**Exam:** ITUE301 Open-Book Practical Examination, AY 2026-27

---

## Project Structure

```
itue301-exam-24aiml069-D/
├── backend/   Express + Mongoose + JWT + node-cache
└── frontend/  React (Vite) + React Router
```

---

## Run Instructions

### Backend

```bash
cd backend
cp .env.example .env        # fill in MONGO_URI, JWT_SECRET, PORT
npm install
node server.js              # or: npm start
```

Seed doctors (after server is up):

```bash
node seed.js
```

### Frontend

```bash
cd frontend
cp .env.example .env        # set VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev                 # development
npm run build               # production build
```

---

## MongoDB Setup

1. Install MongoDB locally or use MongoDB Atlas.
2. Set `MONGO_URI` in `backend/.env` (e.g. `mongodb://localhost:27017/medislot`).
3. Run `node seed.js` to insert 3 doctors (one marked `isAvailable: false`).
4. To create a doctor user account, insert directly via Compass/mongosh:

```js
db.users.insertOne({
  name: "Dr. Rahul Mehta",
  email: "rahul@medislot.com",
  password: "<bcrypt-hash>",   // hash with bcrypt.hashSync('password', 10)
  role: "doctor"
})
```

---

## Richardson Maturity Model Level

**Level 2 — HTTP Verbs + Resources.**  
The API uses distinct resource URIs (`/api/v1/appointments`, `/api/v1/doctors`) and correct HTTP verbs (GET, POST, PATCH) with meaningful status codes (200, 201, 400, 401, 403, 404, 409, 500). It does not implement HATEOAS hypermedia links, so it does not reach Level 3.

---

## Task 2 — Bundle Size Table (Lazy Loading)

| Build               | Main JS Bundle | DoctorPanel Chunk |
|---------------------|---------------|-------------------|
| Before lazy loading | ~XXX KB       | —                 |
| After lazy loading  | ~XXX KB       | ~XX KB (separate) |

> Fill in after running `npm run build` both times. Screenshot of Vite build output and DevTools Network tab (Slow 3G) are in the PDF report.

---

## Task 5 — Cache Response-Time Table

| Request | Type | Response Time (ms) |
|---------|------|--------------------|
| 1st GET /doctors | MISS | ___ |
| 2nd GET /doctors | MISS | ___ |
| 3rd GET /doctors | MISS | ___ |
| **Average MISS**  |      | ___ |
| 4th GET /doctors | HIT  | ___ |
| 5th GET /doctors | HIT  | ___ |
| 6th GET /doctors | HIT  | ___ |
| **Average HIT**   |      | ___ |

> HIT requests are significantly faster because the response is served from in-process memory (node-cache) without a MongoDB round-trip; fill in actual values from Postman after running the server.

---

## Task 5 — Scaling Analysis

When MediSlot runs as 3 instances behind a load balancer:

- **node-cache** is in-process, so each instance holds its own cache. Instance A may serve stale doctor availability while Instance B has already invalidated its copy after a PATCH.
- **EventEmitter** is also in-process; a `appointment-booked` event emitted on Instance A is never received by listeners on Instances B or C, so reminders fire on only one node.
- **Slot-clash check** (`Appointment.findOne`) is not atomic across instances; two patients on different instances can pass the check simultaneously before either saves, allowing double-booking.

**Fixes:** Replace node-cache with a shared Redis cache (invalidated by any instance); replace the in-process EventEmitter with a message broker (RabbitMQ or Redis Pub/Sub) so all instances can consume events; replace the find-then-save clash check with a MongoDB unique index on `{ doctorId, date, timeSlot }` plus an `upsert` or atomic `findOneAndUpdate` with a `$setOnInsert` guard, keeping the service stateless.
