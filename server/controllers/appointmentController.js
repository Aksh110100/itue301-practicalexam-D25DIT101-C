const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const appointmentEvents = require("../events/appointmentEvents");

const STATUS_TRANSITIONS = {
  booked: "checked-in",
  "checked-in": "in-consultation",
  "in-consultation": "completed",
};

const generateAppointmentNo = () => {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(100 + Math.random() * 900);
  return `APT-${timestamp}-${random}`;
};

const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;
    const patientId = req.user.id;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: "Selected doctor does not exist or is currently unavailable.",
      });
    }

    const parsedDate = new Date(date);
    const appointmentDateUTC = new Date(
      Date.UTC(
        parsedDate.getUTCFullYear(),
        parsedDate.getUTCMonth(),
        parsedDate.getUTCDate()
      )
    );

    const existingSlot = await Appointment.findOne({
      doctorId,
      date: appointmentDateUTC,
      timeSlot,
      status: { $ne: "cancelled" },
    });

    if (existingSlot) {
      return res.status(409).json({
        success: false,
        message: "This time slot is already booked for the selected doctor.",
      });
    }

    const fee =
      visitType === "video"
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId,
      doctorId,
      date: appointmentDateUTC,
      timeSlot,
      visitType,
      fee,
      status: "booked",
    });

    appointmentEvents.emit("appointment-booked", {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      message: "Appointment booked successfully.",
      appointment: {
        id: appointment._id,
        appointmentNo: appointment.appointmentNo,
        patientId: appointment.patientId,
        doctorId: appointment.doctorId,
        doctorName: doctor.name,
        date: appointment.date,
        timeSlot: appointment.timeSlot,
        visitType: appointment.visitType,
        fee: appointment.fee,
        status: appointment.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate("doctorId", "name specialization consultationFee")
      .sort({ date: -1, timeSlot: 1 });

    const formatted = appointments.map((apt) => ({
      id: apt._id,
      _id: apt._id,
      appointmentNo: apt.appointmentNo,
      doctorName: apt.doctorId?.name || "Unknown Doctor",
      doctor: apt.doctorId,
      date: apt.date,
      timeSlot: apt.timeSlot,
      visitType: apt.visitType,
      status: apt.status,
      fee: apt.fee,
    }));

    return res.status(200).json({
      success: true,
      appointments: formatted,
    });
  } catch (error) {
    next(error);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID.",
      });
    }

    const appointment = await Appointment.findById(id).populate(
      "doctorId",
      "name specialization consultationFee"
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Forbidden. You can only cancel your own appointments.",
      });
    }

    if (appointment.status !== "booked") {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status '${appointment.status}'.`,
      });
    }

    appointment.status = "cancelled";
    await appointment.save();

    return res.status(200).json({
      success: true,
      message: "Appointment cancelled successfully.",
      appointment: {
        id: appointment._id,
        _id: appointment._id,
        appointmentNo: appointment.appointmentNo,
        doctorName: appointment.doctorId?.name || "Unknown Doctor",
        doctor: appointment.doctorId,
        date: appointment.date,
        timeSlot: appointment.timeSlot,
        visitType: appointment.visitType,
        status: appointment.status,
        fee: appointment.fee,
      },
    });
  } catch (error) {
    next(error);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID.",
      });
    }

    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found for this account.",
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    if (appointment.doctorId.toString() !== doctor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Forbidden. You can only update your own appointments.",
      });
    }

    const nextStatus = STATUS_TRANSITIONS[appointment.status];
    if (!nextStatus) {
      return res.status(400).json({
        success: false,
        message: `Cannot advance appointment from status '${appointment.status}'.`,
      });
    }

    appointment.status = nextStatus;
    await appointment.save();

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to '${nextStatus}'.`,
      appointment,
    });
  } catch (error) {
    next(error);
  }
};

const getDoctorAppointments = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found for this account.",
      });
    }

    const appointments = await Appointment.find({ doctorId: doctor._id })
      .populate("patientId", "name email phone")
      .sort({ date: 1, timeSlot: 1 });

    const formatted = appointments.map((apt) => ({
      id: apt._id,
      _id: apt._id,
      appointmentNo: apt.appointmentNo,
      patientName: apt.patientId?.name || "Patient",
      date: apt.date,
      timeSlot: apt.timeSlot,
      visitType: apt.visitType,
      status: apt.status,
      fee: apt.fee,
    }));

    return res.status(200).json({
      success: true,
      appointments: formatted,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
