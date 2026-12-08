# AWDF_External_Practical_Exam

---

## Task 3: Express REST API, Middleware Pipeline and JWT Authentication

### Backend Folder Structure
```text
server/
  config/
    db.js
  models/
    User.js
    Doctor.js
    Appointment.js
  middleware/
    requestLogger.js
    authGuard.js
    authorize.js
    validateAppointment.js
  controllers/
    authController.js
    doctorController.js
    appointmentController.js
  routes/
    authRoutes.js
    doctorRoutes.js
    appointmentRoutes.js
  server.js
  package.json
  .env
  .env.example
```

### Installation & Startup
```powershell
cd server
npm install
npm start        # or: node server.js
```

### Environment Variables (`server/.env`)
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/medslot
JWT_SECRET=your_local_secret
```

### MongoDB Setup (`mongosh`)
Start MongoDB Community Server, then connect with `mongosh`:
```javascript
show dbs
use medslot
show collections
```

### Creating a Doctor Account in MongoDB
Doctor accounts cannot be registered via the public `/api/v1/auth/register` endpoint (which always assigns `role: "patient"`). To create a doctor account:
1. Generate a `bcryptjs` hash from `server/`:
   ```powershell
   node -e "const b=require('bcryptjs'); console.log(b.hashSync('Doctor@123', 10));"
   ```
2. Insert the user in `mongosh`:
   ```javascript
   use medslot
   db.users.insertOne({
     name: "Dr. Meera Patel",
     email: "meera@medslot.com",
     password: "<PASTE_BCRYPT_HASH_HERE>",
     phone: "9876543210",
     role: "doctor",
     createdAt: new Date(),
     updatedAt: new Date()
   })
   ```
3. Copy the inserted `_id` and create the linked `Doctor` profile:
   ```javascript
   db.doctors.insertOne({
     userId: ObjectId("<USER_OBJECT_ID>"),
     name: "Dr. Meera Patel",
     specialization: "General Medicine",
     consultationFee: 500,
     isAvailable: true,
     createdAt: new Date(),
     updatedAt: new Date()
   })
   ```
*(Admin accounts can be created the same way in `db.users` with `role: "admin"`.)*

### API Endpoints & Access Roles
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Register a patient (`role` forced to `patient`) |
| POST | `/api/v1/auth/login` | Public | Login and receive 1h JWT + safe user info |
| GET | `/api/v1/doctors` | Public | List available doctors |
| PATCH | `/api/v1/doctors/:id` | Doctor | Toggle/update own availability |
| POST | `/api/v1/appointments` | Patient | Book appointment (server calculates fee & `appointmentNo`) |
| GET | `/api/v1/appointments/my` | Patient | Get logged-in patient's appointments |
| PATCH | `/api/v1/appointments/:id/cancel` | Authenticated (Owner) | Cancel own `booked` appointment |
| PATCH | `/api/v1/appointments/:id/status` | Doctor | Advance own appointment status |

### Middleware Pipeline
- `requestLogger.js` — Logs `[METHOD] [PATH] [STATUS] [RESPONSE-TIME]ms` using `res.on('finish')`.
- `authGuard.js` — Verifies `Authorization: Bearer <token>` with `JWT_SECRET` and sets `req.user = { id, role }`.
- `authorize.js` — Checks `req.user.role` against allowed roles and returns `403` if unauthorized.
- `validateAppointment.js` — Validates `doctorId`, `date` (not in past), `timeSlot`, and `visitType` before any DB query.

### Sample Thunder Client Requests
- **Register:** `POST http://localhost:5000/api/v1/auth/register`
  Body: `{ "name": "Aarav Shah", "email": "aarav@example.com", "password": "Password123", "phone": "9876543210" }`
- **Login:** `POST http://localhost:5000/api/v1/auth/login`
  Body: `{ "email": "aarav@example.com", "password": "Password123" }`
- **Book Appointment:** `POST http://localhost:5000/api/v1/appointments`
  Header: `Authorization: Bearer <JWT_TOKEN>`
  Body: `{ "doctorId": "<DOCTOR_ID>", "date": "2026-12-20", "timeSlot": "10:00", "visitType": "video" }`

### Richardson Maturity Model
This API reaches **Level 2 (HTTP Verbs)**: it models distinct resource URIs (`/api/v1/doctors`, `/api/v1/appointments`) and uses standard HTTP methods (`GET`, `POST`, `PATCH`) with semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not implement Level 3 HATEOAS hypermedia links in responses.

---

## Task 4 & Task 5: Schema Validation, Caching, Events & Scaling Analysis

### Task 4 Summary
- **Schemas (`timestamps: true`)**:
  - `User`: 10-digit `phone` validation, unique lowercase `email`, `password` (`select: false`), `role` enum (`patient | doctor | admin`).
  - `Doctor`: `consultationFee` (`min: 100`, `max: 5000`), `isAvailable` (`default: true`).
  - `Appointment`: compound indexes `{ doctorId: 1, date: 1, timeSlot: 1 }` and `{ patientId: 1, date: -1 }`, UTC midnight `date` normalization, server-side `fee` & `appointmentNo`.
- **Seeded Doctors**: 3 doctors in MongoDB (`Dr. Meera Patel` available, `Dr. Rohan Desai` available, `Dr. Kavita Nair` with `isAvailable: false`).

### Task 5: Caching & Event-Driven Processing
- **`node-cache` (`GET /api/v1/doctors`)**: 60s TTL under key `doctors:all`, returning `X-Cache: MISS` or `X-Cache: HIT`. Invalidated via `cache.del("doctors:all")` on `PATCH /api/v1/doctors/:id`.
- **Event-Driven Reminder**: `events/appointmentEvents.js` exports a shared `EventEmitter` instance. `POST /api/v1/appointments` emits `appointment-booked` without awaiting the 2-second `setTimeout` in `listeners/reminderListener.js`, so the `201` response and `requestLogger` line complete before `[REMINDER] done`.

### Scaling Analysis (3 Instances Behind a Load Balancer)
Running 3 backend instances behind a load balancer breaks stateful in-memory features because each instance has its own isolated memory: (1) `node-cache` becomes inconsistent across instances (invalidating on Instance A leaves stale data on B and C)—replace it with a shared **Redis** cache; (2) the in-process `EventEmitter` only fires on the instance handling the request and loses jobs if that instance restarts—replace it with a distributed message broker/queue like **RabbitMQ** or **BullMQ (Redis)**; and (3) the read-then-write slot-clash check has a race condition where two concurrent requests on different instances can both pass `findOne` and double-book—prevent this with a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` (for non-cancelled statuses) or a distributed lock. This aligns with **stateless service design**, where instances hold no local state so any instance can handle any request safely.
