const appointmentEvents = require("../events/appointmentEvents");

appointmentEvents.on(
  "appointment-booked",
  ({ appointmentNo, doctorName, date, timeSlot }) => {
    const startTime = new Date().toISOString();
    console.log(
      `[REMINDER] start ${startTime} - Appointment ${appointmentNo} with ${doctorName} on ${new Date(
        date
      ).toISOString().slice(0, 10)} at ${timeSlot}`
    );

    setTimeout(() => {
      try {
        const doneTime = new Date().toISOString();
        console.log(
          `[REMINDER] done ${doneTime} - SMS reminder sent for ${appointmentNo}`
        );
      } catch (err) {
        console.error("[REMINDER] error:", err.message);
      }
    }, 2000);
  }
);
