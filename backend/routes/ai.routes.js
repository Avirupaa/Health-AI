import express from "express";
import { chatWithReports, explainTerm } from "../controllers/ai.controller.js";
import { protect, authorizeRoles } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("patient"));

router.post("/chat", chatWithReports);
router.post("/explain-term", explainTerm);

export default router;