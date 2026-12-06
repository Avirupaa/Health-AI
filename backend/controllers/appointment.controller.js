import Appointment from "../models/Appointment.model.js";
import User from "../models/User.model.js";
import { ApiError } from "../utils/ApiError.js";
import { validateAppointmentReason, validatePersonName, validateTimeSlot } from "../utils/validation.js";

function escapeRegex(value) {
  return String(value ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripDoctorTitle(name) {
  return String(name ?? "").replace(/^dr\.?\s+/i, "").trim();
}

function isAppointmentOwner(appointment, user) {
  const userId = user._id.toString();
  if (
    appointment.patientId?.toString() === userId ||
    appointment.doctorId?.toString() === userId ||
    appointment.createdBy?.toString() === userId
  ) {
    return true;
  }
  if (user.role === "doctor" && appointment.doctorName) {
    const docCore = stripDoctorTitle(user.name).toLowerCase();
    return Boolean(docCore) && appointment.doctorName.toLowerCase().includes(docCore);
  }
  return false;
}

const ALLOWED_FREQUENCIES = new Set(["none", "daily", "weekly", "monthly"]);

function getNextRecurringDate(dateValue, frequency) {
  const base = new Date(dateValue);
  const year = base.getUTCFullYear();
  const month = base.getUTCMonth();
  const day = base.getUTCDate();

  if (frequency === "daily") {
    return new Date(Date.UTC(year, month, day + 1));
  }
  if (frequency === "weekly") {
    return new Date(Date.UTC(year, month, day + 7));
  }
  if (frequency === "monthly") {
    const targetMonth = month + 1;
    const daysInTargetMonth = new Date(Date.UTC(year, targetMonth + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, targetMonth, Math.min(day, daysInTargetMonth)));
  }
  return null;
}

// POST /api/appointments
export const createAppointment = async (req, res, next) => {
  try {
    const { doctorName, patientName, appointmentDate, timeSlot, reason, repeatFrequency } = req.body;
    const isDoctor = req.user.role === "doctor";
    const enteredName = isDoctor ? (patientName || doctorName) : doctorName;

    if (!enteredName || !appointmentDate || !timeSlot || !reason) {
      return next(new ApiError(400, "All appointment fields are required"));
    }

    const frequency = repeatFrequency ? String(repeatFrequency).toLowerCase() : "none";
    if (!ALLOWED_FREQUENCIES.has(frequency)) {
      return next(new ApiError(400, "Invalid repeat frequency"));
    }

    const nameLabel = isDoctor ? "Patient name" : "Doctor name";
    const nameCheck = validatePersonName(enteredName, nameLabel);
    if (!nameCheck.valid) return next(new ApiError(400, nameCheck.message));

    const timeCheck = validateTimeSlot(timeSlot, { required: true });
    if (!timeCheck.valid) return next(new ApiError(400, timeCheck.message));

    const reasonCheck = validateAppointmentReason(reason);
    if (!reasonCheck.valid) return next(new ApiError(400, reasonCheck.message));

    const parsedDate = new Date(appointmentDate);
    if (isNaN(parsedDate.getTime())) {
      return next(new ApiError(400, "Invalid appointment date"));
    }

    let payload;
    if (isDoctor) {
      const matchedPatient = await User.findOne({
        role: "patient",
        name: { $regex: `^${escapeRegex(nameCheck.value)}$`, $options: "i" },
      }).select("_id name");

      payload = {
        doctorId: req.user._id,
        doctorName: req.user.name,
        patientId: matchedPatient?._id,
        patientName: matchedPatient?.name || nameCheck.value,
        createdBy: req.user._id,
        appointmentDate,
        timeSlot: timeCheck.value,
        reason: reasonCheck.value,
        repeatFrequency: frequency,
      };
    } else {
      const docCore = stripDoctorTitle(nameCheck.value);
      const matchedDoctor = docCore
        ? await User.findOne({
            role: "doctor",
            name: { $regex: `^(?:dr\\.?\\s+)?${escapeRegex(docCore)}$`, $options: "i" },
          }).select("_id name")
        : null;

      payload = {
        patientId: req.user._id,
        patientName: req.user.name,
        doctorId: matchedDoctor?._id,
        doctorName: nameCheck.value,
        createdBy: req.user._id,
        appointmentDate,
        timeSlot: timeCheck.value,
        reason: reasonCheck.value,
        repeatFrequency: frequency,
      };
    }

    const appointment = await Appointment.create(payload);

    res.status(201).json({ success: true, appointment });
  } catch (error) {
    next(error);
  }
};

// GET /api/appointments
export const getAppointments = async (req, res, next) => {
  try {
    let filter;
    if (req.user.role === "doctor") {
      const docCore = escapeRegex(stripDoctorTitle(req.user.name) || req.user.name);
      filter = {
        $or: [
          { doctorId: req.user._id },
          { createdBy: req.user._id },
          { doctorName: { $regex: docCore, $options: "i" } },
        ],
      };
    } else {
      filter = {
        $or: [
          { patientId: req.user._id },
          { createdBy: req.user._id },
        ],
      };
    }

    const appointments = await Appointment.find(filter)
      .populate("patientId", "name email age gender")
      .sort({ appointmentDate: 1 });

    res.status(200).json({ success: true, appointments });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/appointments/:id/status
export const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ["pending", "confirmed", "completed", "cancelled"];
    if (!allowedStatuses.includes(status)) {
      return next(new ApiError(400, "Invalid appointment status"));
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return next(new ApiError(404, "Appointment not found"));

    if (!isAppointmentOwner(appointment, req.user)) {
      return next(new ApiError(403, "Not authorized to update this appointment"));
    }

    const wasCompleted = appointment.status === "completed";
    appointment.status = status;
    await appointment.save();

    let nextAppointment = null;
    if (
      !wasCompleted &&
      status === "completed" &&
      appointment.repeatFrequency &&
      appointment.repeatFrequency !== "none"
    ) {
      const nextDate = getNextRecurringDate(appointment.appointmentDate, appointment.repeatFrequency);
      if (nextDate) {
        nextAppointment = await Appointment.create({
          patientId: appointment.patientId,
          patientName: appointment.patientName,
          doctorId: appointment.doctorId,
          doctorName: appointment.doctorName,
          createdBy: appointment.createdBy || req.user._id,
          appointmentDate: nextDate,
          timeSlot: appointment.timeSlot,
          reason: appointment.reason,
          repeatFrequency: appointment.repeatFrequency,
        });
      }
    }

    res.status(200).json({ success: true, appointment, nextAppointment });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/appointments/:id
export const deleteAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return next(new ApiError(404, "Appointment not found"));

    if (!isAppointmentOwner(appointment, req.user)) {
      return next(new ApiError(403, "Not authorized"));
    }

    await appointment.deleteOne();
    res.status(200).json({ success: true, message: "Appointment deleted" });
  } catch (error) {
    next(error);
  }
};
