import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import cloudinary from "../../config/cloudinary.js";
import { ApiError } from "../../utils/ApiError.js";

// Extract text from PDF buffer using LangChain PDFLoader and block scanned/image-only PDFs
export const extractTextFromPdfBuffer = async (buffer) => {
  const blob = new Blob([buffer], { type: "application/pdf" });
  const loader = new PDFLoader(blob, { splitPages: false });
  const docs = await loader.load();

  const rawText = docs.map((doc) => doc.pageContent).join("\n").trim();
  const normalizedText = rawText.replace(/\s+/g, " ").trim();

  if (normalizedText.length < 50) {
    throw new ApiError(
      400,
      "Scanned or image-only PDFs are not supported in this version. Please upload a text-based digital medical report."
    );
  }

  return rawText;
};

// Upload raw PDF file to Cloudinary
export const uploadPdfToCloudinary = (buffer, originalName) => {
  return new Promise((resolve, reject) => {
    const cleanName = originalName.replace(/\.pdf$/i, "").replace(/[^a-zA-Z0-9_-]/g, "_");

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "healthcare_reports",
        resource_type: "raw",
        type: "upload",
        access_mode: "public",
        public_id: `${Date.now()}_${cleanName}.pdf`,
      },
      (error, result) => {
        if (error) {
          return reject(new ApiError(500, `Cloudinary upload failed: ${error.message}`));
        }
        resolve({
          fileUrl: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    uploadStream.end(buffer);
  });
};