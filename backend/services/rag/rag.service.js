import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import ReportChunk from "../../models/ReportChunk.model.js";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const embeddingsModel = new GoogleGenerativeAIEmbeddings({
  apiKey: process.env.GEMINI_API_KEY,
  modelName: "gemini-embedding-001",
});

// Cosine similarity calculation for in-memory vector search
const cosineSimilarity = (vecA, vecB) => {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB) || 1);
};

// Resilient Gemini chat call with automatic model fallback
const generateRagAnswer = async (prompt) => {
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
        if (err.status === 404) break;
        await new Promise((res) => setTimeout(res, attempt * 1200));
      }
    }
  }
  throw lastError || new Error("Gemini AI models are temporarily busy.");
};

// 1. Chunk report text, generate embeddings, and store in local MongoDB
export const indexReportForRag = async (report) => {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 800,
    chunkOverlap: 150,
  });

  const chunks = await splitter.splitText(report.extractedText);
  if (!chunks.length) return 0;

  const vectors = await embeddingsModel.embedDocuments(chunks);

  const chunkDocs = chunks.map((text, idx) => ({
    patientId: report.patientId,
    reportId: report._id,
    reportTitle: report.title,
    reportDate: report.createdAt,
    chunkIndex: idx,
    chunkText: text,
    embedding: vectors[idx],
  }));

  await ReportChunk.insertMany(chunkDocs);
  return chunkDocs.length;
};

// 2. Semantic search across all reports belonging to a patient
export const semanticSearchReports = async (patientId, query, topK = 5) => {
  const allChunks = await ReportChunk.find({ patientId }).lean();
  if (!allChunks.length) return [];

  const queryVector = await embeddingsModel.embedQuery(query);

  const scored = allChunks.map((chunk) => ({
    reportId: chunk.reportId,
    reportTitle: chunk.reportTitle,
    reportDate: chunk.reportDate,
    chunkText: chunk.chunkText,
    score: cosineSimilarity(queryVector, chunk.embedding),
  }));

  return scored.sort((a, b) => b.score - a.score).slice(0, topK);
};

// 3. RAG Q&A Assistant grounded strictly in patient's medical reports
export const askPatientRagAssistant = async (patientId, question) => {
  const topChunks = await semanticSearchReports(patientId, question, 5);

  if (!topChunks.length) {
    return {
      answer:
        "I couldn't find any indexed medical reports on your account yet. Please upload a digital PDF report first so I can answer questions based on your records.",
      sources: [],
    };
  }

  const contextBlock = topChunks
    .map(
      (c, i) =>
        `[Source ${i + 1} - Report: "${c.reportTitle}" (${new Date(c.reportDate).toLocaleDateString()})]\n${c.chunkText}`
    )
    .join("\n\n---\n\n");

  const prompt = `
You are a patient-centered medical report assistant. Answer the patient's question using ONLY the retrieved medical report excerpts below.

Rules:
- Cite which report title and date the information came from.
- Explain any medical terms in simple, plain English.
- If the provided excerpts do not contain enough information to answer the question, clearly say so—never guess or invent values.
- Remind the patient to consult their doctor for medical advice or treatment decisions.

Retrieved Medical Report Context:
${contextBlock}

Patient's Question:
"${question}"
`;

  const answer = await generateRagAnswer(prompt);

  return {
    answer,
    sources: topChunks.map((c) => ({
      reportId: c.reportId,
      reportTitle: c.reportTitle,
      reportDate: c.reportDate,
      similarityScore: Number(c.score.toFixed(3)),
    })),
  };
};