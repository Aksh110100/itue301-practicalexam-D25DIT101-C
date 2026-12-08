const mongoose = require("mongoose");
const NodeCache = require("node-cache");
const Doctor = require("../models/Doctor");

const doctorCache = new NodeCache({ stdTTL: 60 });
const DOCTORS_CACHE_KEY = "doctors:all";

const getDoctors = async (req, res, next) => {
  try {
    const cached = doctorCache.get(DOCTORS_CACHE_KEY);
    if (cached) {
      res.set("X-Cache", "HIT");
      return res.status(200).json({
        success: true,
        doctors: cached,
      });
    }

    const doctors = await Doctor.find({ isAvailable: true })
      .select("name specialization consultationFee isAvailable")
      .sort({ name: 1 });

    doctorCache.set(DOCTORS_CACHE_KEY, doctors);
    res.set("X-Cache", "MISS");

    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (error) {
    next(error);
  }
};

const updateDoctorAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID.",
      });
    }

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found.",
      });
    }

    if (doctor.userId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Forbidden. You can only update your own availability.",
      });
    }

    if (typeof req.body.isAvailable === "boolean") {
      doctor.isAvailable = req.body.isAvailable;
    } else {
      doctor.isAvailable = !doctor.isAvailable;
    }

    await doctor.save();
    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: "Doctor availability updated.",
      doctor: {
        id: doctor._id,
        name: doctor.name,
        specialization: doctor.specialization,
        consultationFee: doctor.consultationFee,
        isAvailable: doctor.isAvailable,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getMyDoctorProfile = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id }).select(
      "name specialization consultationFee isAvailable"
    );
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found.",
      });
    }
    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDoctors, getMyDoctorProfile, updateDoctorAvailability };
