import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import prisma from "./lib/prisma.js";
import authRoutes from "./modules/auth/auth.routes.js";
import profileRoutes from "./modules/auth/profile.routes.js";
import paperRoutes from "./routes/paperRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true,
}));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/api/health", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: "ok", database: "connected" });
});

app.use("/api/auth", authRoutes);
app.use("/api/auth", profileRoutes);
app.use("/api/papers", paperRoutes);
app.use("/api", chatRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: "Not found" });
});
app.use(errorHandler);

export default app;
