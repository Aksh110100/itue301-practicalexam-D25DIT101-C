const API_BASE = "/api/v1";

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.message || `Request failed with status ${response.status}`;
    throw new Error(message);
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
