const mongoose = require("mongoose");
const {
  ALLOWED_TIME_SLOTS,
  ALLOWED_VISIT_TYPES,
} = require("../models/Appointment");

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.Types.ObjectId.isValid(doctorId)) {
    return res.status(400).json({
      success: false,
      message: "A valid doctorId is required.",
    });
  }

  if (!date) {
    return res.status(400).json({
      success: false,
      message: "Appointment date is required.",
    });
  }

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({
      success: false,
      message: "Invalid appointment date.",
    });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const appointmentDay = new Date(parsedDate);
  appointmentDay.setHours(0, 0, 0, 0);

  if (appointmentDay < today) {
    return res.status(400).json({
      success: false,
      message: "Appointment date cannot be in the past.",
    });
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Invalid timeSlot. Allowed values: ${ALLOWED_TIME_SLOTS.join(", ")}.`,
    });
  }

  if (!visitType || !ALLOWED_VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: `Invalid visitType. Allowed values: ${ALLOWED_VISIT_TYPES.join(", ")}.`,
    });
  }

  next();
};

module.exports = validateAppointment;
