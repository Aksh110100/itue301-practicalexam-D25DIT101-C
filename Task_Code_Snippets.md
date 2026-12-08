# MediSlot – Key Code Snippets (Tasks 1–5)

Copy and paste these concise snippets under the respective tasks in your submission document.

---

## Task 1: React Component Architecture, Routing & State

### 1. Lazy Loading & Routes (`client/src/App.jsx`)
```jsx
const DoctorPanel = lazy(() => import("./components/pages/DoctorPanel"));

<Suspense fallback={<p className="info-text">Loading...</p>}>
  <Routes>
    <Route path="/" element={<LoginPage />} />
    <Route path="/book" element={<ProtectedRoute><BookAppointmentPage /></ProtectedRoute>} />
    <Route path="/my-appointments" element={<ProtectedRoute><MyAppointmentsPage /></ProtectedRoute>} />
    <Route path="/doctor" element={<ProtectedRoute allowedRoles={["doctor"]}><DoctorPanel /></ProtectedRoute>} />
  </Routes>
</Suspense>
```

### 2. Dynamic Fee Calculation (`client/src/components/pages/BookAppointmentPage.jsx`)
```jsx
const payableFee = selectedDoctor
  ? visitType === "video"
    ? Math.round(selectedDoctor.consultationFee * 0.8)
    : selectedDoctor.consultationFee
  : 0;
```

### 3. AuthContext (`client/src/context/AuthContext.jsx`)
```jsx
const login = (userData, authToken) => {
  setUser(userData);
  setToken(authToken);
  setRole(userData?.role || "patient");
};

const logout = () => {
  setUser(null);
  setToken(null);
  setRole(null);
};
```

---

## Task 2: API Consumption, Filtering & Cancellation

### 1. Centralized API Base URL (`client/src/services/api.js`)
```js
const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const API_BASE = `${BASE_URL}/api/v1`;
```

### 2. Client-Side Filtering (`client/src/components/pages/MyAppointmentsPage.jsx`)
```js
const filteredAppointments = appointments.filter(
  (a) =>
    (statusFilter === "All" || a.status === statusFilter) &&
    (typeFilter === "All" || a.visitType === typeFilter)
);
```

### 3. Cancel Appointment & Update State (`client/src/components/pages/MyAppointmentsPage.jsx`)
```js
const data = await cancelAppointment(appointmentId, token);
const updated = data?.appointment || data;
setAppointments((prev) =>
  prev.map((item) =>
    (item._id || item.id) === appointmentId
      ? { ...item, ...updated, status: updated?.status || "cancelled" }
      : item
  )
);
```

---

## Task 3: Express REST API, Middleware & JWT

### 1. Request Logger (`server/middleware/requestLogger.js`)
```js
const requestLogger = (req, res, next) => {
  const startTime = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - startTime;
    console.log(`[${req.method}] ${req.originalUrl} ${res.statusCode} ${duration}ms`);
  });
  next();
};
```

### 2. JWT Auth Guard & Role Authorization (`server/middleware/authGuard.js` & `authorize.js`)
```js
// authGuard.js
const decoded = jwt.verify(token, process.env.JWT_SECRET);
req.user = { id: decoded.id, role: decoded.role };

// authorize.js
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: "Forbidden." });
  }
  next();
};
```

### 3. Forced Patient Role on Register (`server/controllers/authController.js`)
```js
const user = await User.create({
  name,
  email,
  password,
  phone,
  role: "patient", // Always forced to patient
});
```

---

## Task 4: Mongoose Schemas, Validation & Business Rules

### 1. Appointment Indexes (`server/models/Appointment.js`)
```js
appointmentSchema.index({ patientId: 1, date: -1 });
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });
```

### 2. Slot Clash Check & Server Fee (`server/controllers/appointmentController.js`)
```js
const existingSlot = await Appointment.findOne({
  doctorId,
  date: appointmentDateUTC,
  timeSlot,
  status: { $ne: "cancelled" },
});
if (existingSlot) {
  return res.status(409).json({ success: false, message: "This time slot is already booked." });
}

const fee = visitType === "video"
  ? Math.round(doctor.consultationFee * 0.8)
  : doctor.consultationFee;
```

### 3. Forward-Only Status Transition (`server/controllers/appointmentController.js`)
```js
const STATUS_TRANSITIONS = {
  booked: "checked-in",
  "checked-in": "in-consultation",
  "in-consultation": "completed",
};
```

---

## Task 5: Caching & Event-Driven Processing

### 1. In-Memory Cache (`server/controllers/doctorController.js`)
```js
const doctorCache = new NodeCache({ stdTTL: 60 });
const DOCTORS_CACHE_KEY = "doctors:all";

const cached = doctorCache.get(DOCTORS_CACHE_KEY);
if (cached) {
  res.set("X-Cache", "HIT");
  return res.status(200).json({ success: true, doctors: cached });
}
```

### 2. Event Emitter & Async Reminder (`server/events/appointmentEvents.js` & `listeners/reminderListener.js`)
```js
// Emit after saving appointment (non-blocking)
appointmentEvents.emit("appointment-booked", {
  appointmentNo: appointment.appointmentNo,
  doctorName: doctor.name,
  date: appointment.date,
  timeSlot: appointment.timeSlot,
});

// Listener
appointmentEvents.on("appointment-booked", ({ appointmentNo }) => {
  console.log(`[REMINDER] start ${new Date().toISOString()} - ${appointmentNo}`);
  setTimeout(() => {
    console.log(`[REMINDER] done ${new Date().toISOString()} - ${appointmentNo}`);
  }, 2000);
});
```
