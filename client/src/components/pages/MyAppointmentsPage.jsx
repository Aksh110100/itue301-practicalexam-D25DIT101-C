import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { cancelAppointment, getMyAppointments } from "../../services/api";
import AppointmentCard from "../AppointmentCard";

const STATUS_OPTIONS = [
  "All",
  "booked",
  "checked-in",
  "in-consultation",
  "completed",
  "cancelled",
];

const VISIT_TYPE_OPTIONS = ["All", "in-person", "video"];

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  useEffect(() => {
    let isMounted = true;

    async function fetchAppointments() {
      setLoading(true);
      setError("");
      try {
        const data = await getMyAppointments(token);
        const list = Array.isArray(data) ? data : data?.appointments || [];
        if (isMounted) {
          setAppointments(list);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate("/", { replace: true });
          return;
        }
        if (isMounted) {
          setError("Unable to load your appointments. Please try again.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchAppointments();
    return () => {
      isMounted = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentId) => {
    setError("");
    try {
      const data = await cancelAppointment(appointmentId, token);
      const updated = data?.appointment || data;
      setAppointments((prev) =>
        prev.map((item) =>
          (item._id || item.id) === appointmentId
            ? { ...item, ...updated, status: updated?.status || "cancelled" }
            : item
        )
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate("/", { replace: true });
        return;
      }
      setError(err.message || "Failed to cancel appointment.");
    }
  };

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === "All" || a.status === statusFilter) &&
      (typeFilter === "All" || a.visitType === typeFilter)
  );

  return (
    <div className="page-container">
      <h2>My Appointments</h2>

      <div className="filters-bar">
        <div className="filter-group">
          <label htmlFor="statusFilter">Status:</label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="typeFilter">Visit Type:</label>
          <select
            id="typeFilter"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            {VISIT_TYPE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && <p className="info-text">Loading appointments...</p>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && filteredAppointments.length === 0 && (
        <p className="info-text">No appointments found.</p>
      )}

      <div className="appointments-list">
        {filteredAppointments.map((apt) => {
          const id = apt._id || apt.id;
          return (
            <AppointmentCard
              key={id}
              appointmentNo={apt.appointmentNo}
              doctorName={apt.doctorName || apt.doctor?.name}
              date={apt.date}
              timeSlot={apt.timeSlot}
              visitType={apt.visitType}
              status={apt.status}
              fee={apt.fee}
              onCancel={() => handleCancel(id)}
            />
          );
        })}
      </div>
    </div>
  );
}
