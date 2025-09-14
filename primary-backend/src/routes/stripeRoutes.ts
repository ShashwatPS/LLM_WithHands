import express from "express";
import {
  createCheckoutSession,
  getSessionDetails,
} from "../controllers/stripeController";

const router = express.Router();

router.post("/create-checkout-session", createCheckoutSession);

router.get("/session/:sessionId", getSessionDetails);

export default router;
