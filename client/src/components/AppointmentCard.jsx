const STATUS_COLORS = {
  booked: "#1d4ed8",
  "checked-in": "#0d9488",
  "in-consultation": "#ea580c",
  completed: "#16a34a",
  cancelled: "#6b7280",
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

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const normalizedStatus = (status || "").toLowerCase();
  const badgeColor = STATUS_COLORS[normalizedStatus] || "#6b7280";
  const isVideo = (visitType || "").toLowerCase() === "video";

  return (
    <div className="appointment-card">
      <div className="appointment-card-header">
        <span className="appointment-no">#{appointmentNo}</span>
        <span className="status-badge" style={{ backgroundColor: badgeColor }}>
          {status}
        </span>
      </div>

      <div className="appointment-card-body">
        <p>
          <strong>Doctor:</strong> {doctorName}
        </p>
        <p>
          <strong>Date:</strong> {formatDate(date)}
        </p>
        <p>
          <strong>Time Slot:</strong> {timeSlot}
        </p>
        <p>
          <strong>Visit Type:</strong> {visitType}{" "}
          {isVideo && <span className="video-label">VIDEO</span>}
        </p>
        <p>
          <strong>Fee:</strong> ₹{fee}
        </p>
      </div>

      {normalizedStatus === "booked" && (
        <div className="appointment-card-actions">
          <button type="button" className="btn btn-danger" onClick={onCancel}>
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
