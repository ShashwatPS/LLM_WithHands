import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/authRoutes";
import integrationRoutes from "./routes/integrationRoutes";
import stripeRoutes from "./routes/stripeRoutes";
import stripeWebhookRoutes from "./routes/stripeWebhook";
import chatRoutes from "./routes/chat";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());

app.use("/api/stripe/webhook", stripeWebhookRoutes);

app.use(express.json());

app.use("/backend/auth", authRoutes);
app.use("/backend/user", integrationRoutes);
app.use("/api/stripe", stripeRoutes);
app.use("/chat", chatRoutes)

app.get("/health", (req, res) => {
  res.status(200).json({ status: "healthy" });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
