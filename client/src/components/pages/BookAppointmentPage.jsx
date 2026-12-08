import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { bookAppointment, getDoctors } from "../../services/api";

const TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
];

export default function BookAppointmentPage() {
  const { token } = useAuth();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState("");

  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState("in-person");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function fetchDoctors() {
      setLoadingDoctors(true);
      setDoctorsError("");
      try {
        const data = await getDoctors();
        const list = Array.isArray(data) ? data : data?.doctors || [];
        if (isMounted) {
          setDoctors(list);
          if (list.length > 0) {
            setSelectedDoctorId(list[0]._id || list[0].id || "");
          }
        }
      } catch (err) {
        if (isMounted) {
          setDoctorsError(err.message || "Failed to load doctors.");
        }
      } finally {
        if (isMounted) {
          setLoadingDoctors(false);
        }
      }
    }

    fetchDoctors();
    return () => {
      isMounted = false;
    };
  }, []);

  const selectedDoctor = doctors.find(
    (doc) => (doc._id || doc.id) === selectedDoctorId
  );

  // Dynamic fee calculation during rendering (not stored in separate state)
  const payableFee = selectedDoctor
    ? visitType === "video"
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    setSubmitSuccess("");
    setSubmitting(true);

    try {
      await bookAppointment(
        {
          doctorId: selectedDoctorId,
          date,
          timeSlot,
          visitType,
        },
        token
      );
      setSubmitSuccess("Appointment booked successfully.");
    } catch (err) {
      setSubmitError(err.message || "Failed to book appointment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="form-card">
        <h2>Book Appointment</h2>

        {loadingDoctors && <p className="info-text">Loading doctors...</p>}
        {doctorsError && <div className="alert alert-error">{doctorsError}</div>}
        {submitError && <div className="alert alert-error">{submitError}</div>}
        {submitSuccess && <div className="alert alert-success">{submitSuccess}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="doctor">Doctor</label>
            <select
              id="doctor"
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
              disabled={loadingDoctors || doctors.length === 0}
              required
            >
              {doctors.length === 0 ? (
                <option value="">No doctors available</option>
              ) : (
                doctors.map((doc) => {
                  const docId = doc._id || doc.id;
                  return (
                    <option key={docId} value={docId}>
                      {doc.name} (₹{doc.consultationFee})
                    </option>
                  );
                })
              )}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="date">Appointment Date</label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="timeSlot">Time Slot</label>
            <select
              id="timeSlot"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              required
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Visit Type</label>
            <div className="radio-group">
              <label className="radio-label">
                <input
                  type="radio"
                  name="visitType"
                  value="in-person"
                  checked={visitType === "in-person"}
                  onChange={(e) => setVisitType(e.target.value)}
                />
                In-person
              </label>
              <label className="radio-label">
                <input
                  type="radio"
                  name="visitType"
                  value="video"
                  checked={visitType === "video"}
                  onChange={(e) => setVisitType(e.target.value)}
                />
                Video (20% off)
              </label>
            </div>
          </div>

          {selectedDoctor && (
            <div className="fee-box">
              <span>Payable Fee:</span>
              <strong>₹{payableFee}</strong>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting || loadingDoctors || !selectedDoctorId}
          >
            {submitting ? "Booking..." : "Book Appointment"}
          </button>
        </form>
      </div>
    </div>
  );
}
