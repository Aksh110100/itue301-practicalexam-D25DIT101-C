import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  getDoctorAppointments,
  getMyDoctorProfile,
  updateAppointmentStatus,
  updateDoctorAvailability,
} from "../../services/api";

const NEXT_STATUS_LABEL = {
  booked: "Check In",
  "checked-in": "Start Consultation",
  "in-consultation": "Complete",
};

function formatDate(dateValue) {
  if (!dateValue) return "";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return dateValue;
  const day = String(parsed.getDate()).padStart(2, "0");
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const year = parsed.getFullYear();
  return `${day}/${month}/${year}`;
}

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingAvailability, setUpdatingAvailability] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadDoctorData() {
      setLoading(true);
      setError("");
      try {
        const [profileRes, aptRes] = await Promise.all([
          getMyDoctorProfile(token),
          getDoctorAppointments(token),
        ]);
        if (isMounted) {
          setDoctor(profileRes.doctor);
          setAppointments(aptRes.appointments || []);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate("/", { replace: true });
          return;
        }
        if (isMounted) {
          setError(err.message || "Failed to load doctor panel.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadDoctorData();
    return () => {
      isMounted = false;
    };
  }, [token, logout, navigate]);

  const handleToggleAvailability = async () => {
    if (!doctor) return;
    setUpdatingAvailability(true);
    setError("");
    try {
      const res = await updateDoctorAvailability(
        doctor._id || doctor.id,
        !doctor.isAvailable,
        token
      );
      setDoctor(res.doctor);
    } catch (err) {
      setError(err.message || "Failed to update availability.");
    } finally {
      setUpdatingAvailability(false);
    }
  };

  const handleAdvanceStatus = async (appointmentId) => {
    setError("");
    try {
      const res = await updateAppointmentStatus(appointmentId, token);
      const updated = res.appointment;
      setAppointments((prev) =>
        prev.map((apt) =>
          (apt._id || apt.id) === appointmentId
            ? { ...apt, status: updated.status }
            : apt
        )
      );
    } catch (err) {
      setError(err.message || "Failed to update appointment status.");
    }
  };

  return (
    <div className="page-container">
      <h2>Doctor Panel</h2>

      {loading && <p className="info-text">Loading doctor panel...</p>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && doctor && (
        <div className="panel-card" style={{ marginBottom: "20px" }}>
          <h3>{doctor.name}</h3>
          <p className="subtitle">
            {doctor.specialization} • Fee: ₹{doctor.consultationFee}
          </p>
          <p style={{ marginBottom: "12px" }}>
            <strong>Availability:</strong>{" "}
            {doctor.isAvailable ? "Available" : "Unavailable"}
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleToggleAvailability}
            disabled={updatingAvailability}
          >
            {updatingAvailability
              ? "Updating..."
              : doctor.isAvailable
              ? "Mark Unavailable"
              : "Mark Available"}
          </button>
        </div>
      )}

      {!loading && (
        <div>
          <h3 style={{ marginBottom: "12px", color: "#1e3a8a" }}>
            Patient Appointments
          </h3>

          {appointments.length === 0 ? (
            <p className="info-text">No appointments scheduled yet.</p>
          ) : (
            <div className="appointments-list">
              {appointments.map((apt) => {
                const id = apt._id || apt.id;
                const nextLabel = NEXT_STATUS_LABEL[apt.status];
                return (
                  <div key={id} className="appointment-card">
                    <div className="appointment-card-header">
                      <span className="appointment-no">#{apt.appointmentNo}</span>
                      <span
                        className="status-badge"
                        style={{ backgroundColor: "#1d4ed8" }}
                      >
                        {apt.status}
                      </span>
                    </div>
                    <div className="appointment-card-body">
                      <p>
                        <strong>Patient:</strong> {apt.patientName}
                      </p>
                      <p>
                        <strong>Date:</strong> {formatDate(apt.date)}
                      </p>
                      <p>
                        <strong>Time Slot:</strong> {apt.timeSlot}
                      </p>
                      <p>
                        <strong>Visit Type:</strong> {apt.visitType}
                      </p>
                      <p>
                        <strong>Fee:</strong> ₹{apt.fee}
                      </p>
                    </div>
                    {nextLabel && (
                      <div className="appointment-card-actions">
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => handleAdvanceStatus(id)}
                        >
                          {nextLabel}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
