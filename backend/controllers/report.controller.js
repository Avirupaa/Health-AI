import Report from "../models/Report.model.js";
import ReportChunk from "../models/ReportChunk.model.js";
import { extractTextFromPdfBuffer, uploadPdfToCloudinary } from "../services/pdf/pdf.service.js";
import { generateReportSummary } from "../services/ai/gemini.service.js";
import { indexReportForRag } from "../services/rag/rag.service.js";
import { ApiError } from "../utils/ApiError.js";
import PDFDocument from "pdfkit";

// @desc    Upload PDF report, store on Cloudinary, save to DB, and run AI summary + RAG indexing
// @route   POST /api/reports/upload
export const uploadMedicalReport = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, "Please upload a PDF file using the 'reportPdf' field.");
    }

    const title = req.body.title?.trim() || req.file.originalname.replace(/\.pdf$/i, "");

    // 1. Extract text & reject scanned/image-only PDFs
    const extractedText = await extractTextFromPdfBuffer(req.file.buffer);

    // 2. Upload raw PDF to Cloudinary
    const { fileUrl, publicId } = await uploadPdfToCloudinary(req.file.buffer, req.file.originalname);

    // 3. Save report immediately so upload never fails even if AI is busy
    const report = await Report.create({
      patientId: req.user._id,
      title,
      originalFileName: req.file.originalname,
      fileUrl,
      cloudinaryPublicId: publicId,
      extractedText,
      aiSummary: "Summary pending...",
    });

    // 4. Generate AI summary safely (non-blocking failure)
    let summaryStatus = "completed";
    try {
      const aiSummary = await generateReportSummary(extractedText);
      report.aiSummary = aiSummary;
      await report.save();
    } catch (aiErr) {
      summaryStatus = "pending";
      report.aiSummary = "AI summary is pending due to high server demand. Click 'Generate Summary' to retry.";
      await report.save();
    }

    // 5. Chunk & embed report for RAG chatbot safely
    let indexedChunks = 0;
    let ragStatus = "indexed";
    try {
      indexedChunks = await indexReportForRag(report);
    } catch (ragErr) {
      ragStatus = "pending";
    }

    res.status(201).json({
      success: true,
      summaryStatus,
      ragStatus,
      indexedChunks,
      report,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate or retry AI summary & RAG indexing for an existing report
// @route   POST /api/reports/:id/summarize
export const summarizeExistingReport = async (req, res, next) => {
  try {
    const report = await Report.findOne({ _id: req.params.id, patientId: req.user._id });
    if (!report) {
      throw new ApiError(404, "Report not found.");
    }

    const aiSummary = await generateReportSummary(report.extractedText);
    report.aiSummary = aiSummary;
    await report.save();

    // Also ensure RAG chunks exist if indexing previously failed
    const existingChunks = await ReportChunk.countDocuments({ reportId: report._id });
    let indexedChunks = existingChunks;
    if (existingChunks === 0) {
      indexedChunks = await indexReportForRag(report);
    }

    res.status(200).json({
      success: true,
      summaryStatus: "completed",
      indexedChunks,
      report,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all reports for logged-in patient
// @route   GET /api/reports
export const getMyReports = async (req, res, next) => {
  try {
    const reports = await Report.find({ patientId: req.user._id })
      .select("-extractedText")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: reports.length,
      reports,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate and stream a PDF of the AI summary
// @route   GET /api/reports/:id/pdf-url
export const getSignedPdfUrl = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id).select("patientId title extractedText aiSummary createdAt");
    if (!report) throw new ApiError(404, "Report not found.");
    if (req.user.role === "patient" && report.patientId.toString() !== req.user._id.toString())
      throw new ApiError(403, "Access denied.");

    const isPending = !report.aiSummary || report.aiSummary.startsWith("Summary pending") || report.aiSummary.startsWith("AI summary is pending");
    const content = (isPending ? report.extractedText : report.aiSummary) || "No report content available.";
    const date = new Date(report.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

    const doc = new PDFDocument({ margin: 50, size: "A4" });
    const safeTitle = (report.title || "Medical_Report").replace(/[^a-zA-Z0-9]/g, "_");
    const filename = `${safeTitle}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
    doc.on("error", next);
    doc.pipe(res);

    // Header
    doc.fontSize(20).fillColor("#4a5240").text(report.title || "Medical Report", { align: "left" });
    doc.fontSize(10).fillColor("#888").text(date, { align: "left" });
    doc.moveDown(1);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor("#c8b89a").stroke();
    doc.moveDown(1);

    // Body — strip markdown symbols for clean PDF text
    const plain = content
      .replace(/#{1,6}\s*/g, "")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/`{1,3}(.*?)`{1,3}/g, "$1")
      .replace(/^[-*]\s+/gm, "• ");

    doc.fontSize(11).fillColor("#2c2c2c").text(plain, { align: "left", lineGap: 4 });
    doc.end();
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a report and its chunks
// @route   DELETE /api/reports/:id
export const deleteReport = async (req, res, next) => {
  try {
    const report = await Report.findOne({ _id: req.params.id, patientId: req.user._id });
    if (!report) throw new ApiError(404, "Report not found.");
    await ReportChunk.deleteMany({ reportId: report._id });
    await report.deleteOne();
    res.status(200).json({ success: true, message: "Report deleted." });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single report details (including AI summary)
// @route   GET /api/reports/:id
export const getReportById = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      throw new ApiError(404, "Report not found.");
    }

    if (req.user.role === "patient" && report.patientId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, "Access denied.");
    }

    res.status(200).json({
      success: true,
      report,
    });
  } catch (error) {
    next(error);
  }
};