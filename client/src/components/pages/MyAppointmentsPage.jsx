import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { cancelAppointment, getMyAppointments } from "../../services/api";
import AppointmentCard from "../AppointmentCard";

export default function MyAppointmentsPage() {
  const { token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
        if (isMounted) {
          setError(err.message || "Failed to load appointments.");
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
  }, [token]);

  const handleCancel = async (appointmentId) => {
    setError("");
    try {
      await cancelAppointment(appointmentId, token);
      setAppointments((prev) =>
        prev.map((item) =>
          (item._id || item.id) === appointmentId
            ? { ...item, status: "cancelled" }
            : item
        )
      );
    } catch (err) {
      setError(err.message || "Failed to cancel appointment.");
    }
  };

  return (
    <div className="page-container">
      <h2>My Appointments</h2>

      {loading && <p className="info-text">Loading appointments...</p>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && appointments.length === 0 && (
        <p className="info-text">No appointments found.</p>
      )}

      <div className="appointments-list">
        {appointments.map((apt) => {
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
