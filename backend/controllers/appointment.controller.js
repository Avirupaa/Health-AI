import Appointment from "../models/Appointment.model.js";
import User from "../models/User.model.js";
import { ApiError } from "../utils/ApiError.js";

// POST /api/appointments (Patient books an appointment)
export const createAppointment = async (req, res, next) => {
  try {
    const { doctorId, appointmentDate, timeSlot, reason } = req.body;

    if (!doctorId || !appointmentDate || !timeSlot || !reason) {
      return next(new ApiError(400, "All appointment fields are required"));
    }

    const doctor = await User.findOne({ _id: doctorId, role: "doctor" });
    if (!doctor) {
      return next(new ApiError(404, "Selected doctor not found"));
    }

    const appointment = await Appointment.create({
      patientId: req.user._id,
      doctorId,
      appointmentDate,
      timeSlot,
      reason,
    });

    res.status(201).json({
      success: true,
      appointment,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/appointments (Patient sees their bookings; Doctor sees their schedule)
export const getAppointments = async (req, res, next) => {
  try {
    const filter =
      req.user.role === "doctor"
        ? { doctorId: req.user._id }
        : { patientId: req.user._id };

    const appointments = await Appointment.find(filter)
      .populate("patientId", "name email age gender")
      .populate("doctorId", "name email specialization")
      .sort({ appointmentDate: 1 });

    res.status(200).json({
      success: true,
      appointments,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/appointments/:id/status (Confirm, complete, or cancel)
export const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ["pending", "confirmed", "completed", "cancelled"];

    if (!allowedStatuses.includes(status)) {
      return next(new ApiError(400, "Invalid appointment status"));
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return next(new ApiError(404, "Appointment not found"));
    }

    // Ensure only the assigned doctor or patient can update the appointment
    const isOwner =
      appointment.patientId.toString() === req.user._id.toString() ||
      appointment.doctorId.toString() === req.user._id.toString();

    if (!isOwner) {
      return next(new ApiError(403, "Not authorized to update this appointment"));
    }

    appointment.status = status;
    await appointment.save();

    res.status(200).json({
      success: true,
      appointment,
    });
  } catch (error) {
    next(error);
  }
};