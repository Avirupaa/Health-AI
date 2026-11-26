import { explainMedicalTerm } from "../services/ai/gemini.service.js";
import { askPatientRagAssistant } from "../services/rag/rag.service.js";
import { ApiError } from "../utils/ApiError.js";

// POST /api/ai/chat (Patient-specific RAG chatbot & historical report comparison)
export const chatWithReports = async (req, res, next) => {
  try {
    const { question } = req.body;
    if (!question || !question.trim()) {
      return next(new ApiError(400, "Please provide a question"));
    }

    const result = await askPatientRagAssistant(req.user._id, question.trim());

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/ai/explain-term (On-demand medical terminology explanation)
export const explainTerm = async (req, res, next) => {
  try {
    const { term, context } = req.body;
    if (!term || !term.trim()) {
      return next(new ApiError(400, "Medical term is required"));
    }

    const explanation = await explainMedicalTerm(term.trim(), context || "");

    res.status(200).json({
      success: true,
      term: term.trim(),
      explanation,
    });
  } catch (error) {
    next(error);
  }
};