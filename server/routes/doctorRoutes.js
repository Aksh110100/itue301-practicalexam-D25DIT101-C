const express = require("express");
const {
  getDoctors,
  getMyDoctorProfile,
  updateDoctorAvailability,
} = require("../controllers/doctorController");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");

const router = express.Router();

router.get("/", getDoctors);
router.get("/me", authGuard, authorize("doctor"), getMyDoctorProfile);
router.patch("/:id", authGuard, authorize("doctor"), updateDoctorAvailability);

module.exports = router;
