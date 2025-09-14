import { Router } from "express";
import { InsertSession, deleteSession, updateTitle, getAllSessions, chatEndpoint, getChatsBySession } from "../controllers/chatControllers";
import { authMiddleware } from "../middleware/authMiddleware";

const router = Router();

router.post("/session", authMiddleware, InsertSession);
router.delete("/session", authMiddleware, deleteSession);
router.put("/session/title", authMiddleware, updateTitle);
router.get("/sessions", authMiddleware, getAllSessions);
router.post("/message", authMiddleware, chatEndpoint);
router.get("/messages", authMiddleware, getChatsBySession);

export default router;
