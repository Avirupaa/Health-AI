import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Tries low-congestion models first with short backoff
const generateWithFallback = async (prompt) => {
  const models = [
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash-lite",
    "gemini-4-hydrogen",
    "gemini-3.8-flash",
  ];
  let lastError;

  for (const modelName of models) {
    const model = genAI.getGenerativeModel({ model: modelName });

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const result = await model.generateContent(prompt);
        return result.response.text();
      } catch (err) {
        lastError = err;
        const shouldRetryOrFallback =
          err.status === 503 ||
          err.status === 429 ||
          err.status === 404 ||
          err.message?.includes("503") ||
          err.message?.includes("high demand");

        if (!shouldRetryOrFallback) throw err;
        if (err.status === 404) break; // Skip immediately to next model if model name isn't found
        await new Promise((res) => setTimeout(res, attempt * 1200));
      }
    }
  }

  throw lastError || new Error("Gemini AI models are currently busy.");
};

// Generate structured summary + plain-English medical terms
export const generateReportSummary = async (reportText) => {
  // Trim very long PDFs to prevent free-tier token throttling (full text is still indexed for RAG)
  const safeText = reportText.slice(0, 15000);

  const prompt = `
You are a helpful, accurate medical report assistant explaining lab and diagnostic results to a patient.
Analyze the medical report text below and produce a well-structured Markdown response with these exact sections:

### 1. Executive Summary
2–3 clear, plain-English sentences summarizing the overall results.

### 2. Key Findings & Flagged Values
Bullet points listing important metrics, their values/reference ranges if shown, and whether they appear normal, high, or low.

### 3. Medical Terminology Explained
Plain-English definitions of medical terms or abbreviations present in this report.

### 4. Questions to Ask Your Doctor
3 practical follow-up questions the patient can ask at their next appointment.

Rules:
- Base everything strictly on the provided report text. Do not diagnose or prescribe treatments.
- End with a brief reminder to review these findings with a qualified healthcare professional.

Medical Report Text:
"""
${safeText}
"""
`;

  return generateWithFallback(prompt);
};

// On-Demand: Explain a specific medical term
export const explainMedicalTerm = async (term, context = "") => {
  const prompt = `
Explain the medical term "${term}" in simple, reassuring, everyday language for a patient.
${context ? `Context from the patient's report: "${context}"` : ""}
Keep it concise (3–4 sentences) and easy to understand.
`;

  return generateWithFallback(prompt);
};