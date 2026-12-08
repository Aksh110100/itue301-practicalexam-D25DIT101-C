const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const API_BASE = `${BASE_URL}/api/v1`;

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.message || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export function loginUser(credentials) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export function getDoctors() {
  return request("/doctors");
}

export function bookAppointment(appointmentData, token) {
  return request("/appointments", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify(appointmentData),
  });
}

export function getMyAppointments(token) {
  return request("/appointments/my", {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

export function cancelAppointment(appointmentId, token) {
  return request(`/appointments/${appointmentId}/cancel`, {
    method: "PATCH",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

export function getMyDoctorProfile(token) {
  return request("/doctors/me", {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

export function updateDoctorAvailability(doctorId, isAvailable, token) {
  return request(`/doctors/${doctorId}`, {
    method: "PATCH",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify({ isAvailable }),
  });
}

export function getDoctorAppointments(token) {
  return request("/appointments/doctor", {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

export function updateAppointmentStatus(appointmentId, token) {
  return request(`/appointments/${appointmentId}/status`, {
    method: "PATCH",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}
