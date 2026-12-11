import { Router } from "express";
import { rateLimit } from "express-rate-limit";
// CHANGE THIS to the auth middleware you already use. It must set req.user.id.
import { requireAuth } from "../middleware/auth.js";
import * as chat from "../controllers/chatController.js";

const router = Router();

// AI answers cost money, so each user may ask at most 15 questions a minute.
const chatLimiter = rateLimit({
  windowMs: 60_000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `user-${req.user?.id ?? "anonymous"}`,
  message: { message: "You are asking questions very quickly. Please wait a moment and try again." },
});

// requireAuth is added to each route (not router.use) so this router never
// affects other /api routes such as login.
router.post("/papers/:id/chat", requireAuth, chatLimiter, chat.chatWithPaper);
router.get("/papers/:id/conversations", requireAuth, chat.listPaperConversations);
router.post("/conversations", requireAuth, chat.createConversation);
router.get("/conversations/:id", requireAuth, chat.getConversation);
router.get("/conversations/:id/messages", requireAuth, chat.getConversationMessages);
router.delete("/conversations/:id", requireAuth, chat.deleteConversation);

export default router;
