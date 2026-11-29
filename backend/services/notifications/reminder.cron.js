import cron from "node-cron";
import nodemailer from "nodemailer";
import Appointment from "../../models/Appointment.model.js";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const startAppointmentReminderJob = () => {
  // Runs every hour at minute 0
  cron.schedule("0 * * * *", async () => {
    try {
      const now = new Date();
      const next24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      const upcomingAppointments = await Appointment.find({
        status: "confirmed",
        reminderSent: false,
        appointmentDate: { $gte: now, $lte: next24Hours },
      }).populate("patientId doctorId", "name email specialization");

      for (const appt of upcomingAppointments) {
        if (!appt.patientId?.email) continue;

        await transporter.sendMail({
          from: `"Healthcare Assistant" <${process.env.SMTP_USER}>`,
          to: appt.patientId.email,
          subject: "Reminder: Upcoming Medical Appointment",
          html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.6;">
              <h3>Appointment Reminder</h3>
              <p>Hello <strong>${appt.patientId.name}</strong>,</p>
              <p>You have a confirmed appointment scheduled within the next 24 hours:</p>
              <ul>
                <li><strong>Doctor:</strong> Dr. ${appt.doctorId?.name || appt.doctorName} (${appt.doctorId?.specialization || "General"})</li>
                <li><strong>Date:</strong> ${new Date(appt.appointmentDate).toDateString()}</li>
                <li><strong>Time:</strong> ${appt.timeSlot}</li>
                <li><strong>Reason:</strong> ${appt.reason}</li>
              </ul>
              <p>Please remember to upload any recent medical reports to your portal ahead of your visit.</p>
            </div>
          `,
        });

        appt.reminderSent = true;
        await appt.save();
        console.log(`Reminder email sent to ${appt.patientId.email}`);
      }
    } catch (error) {
      console.error("Appointment Reminder Cron Error:", error.message);
    }
  });

  console.log("Appointment reminder cron job scheduled (runs hourly).");
};