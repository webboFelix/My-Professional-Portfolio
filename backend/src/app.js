import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import postRoutes from "./routes/postRoutes.js";
import labRoutes from "./routes/labRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import videoRoutes from "./routes/videoRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import statsRoutes from "./routes/statsRoutes.js";
import portfolioRoutes from "./routes/portfolioRoutes.js";
import certificateRoutes from "./routes/certificateRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import cheatsheetRoutes from "./routes/cheatsheetRoutes.js";
import { getDatabaseClient } from "./db/client.js";

const app = express();
const publicReadRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Public portfolio request limit reached. Try again later." },
});
const configuredOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
if (configuredOrigins.length === 0 && process.env.NODE_ENV === "production") {
  throw new Error("CORS_ORIGIN must list trusted frontend origins in production.");
}
const allowedOrigins = new Set(configuredOrigins);
if (process.env.NODE_ENV !== "production") {
  for (const origin of [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3100",
    "http://localhost:5173",
  ]) {
    allowedOrigins.add(origin);
  }
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) return callback(null, true);
      return callback(new Error("Origin is not allowed by CORS."));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use((req, res, next) => {
  const isDocumentRequest = req.path.startsWith("/api/upload/documents");
  const isCertificateUpload =
    req.method === "POST" && req.path === "/api/certificates/admin";
  const isMarkdownSync =
    req.method === "POST" && req.path === "/api/cheatsheets/admin/sync";
  const timeout = setTimeout(() => {
    console.warn(`Request timed out: ${req.method} ${req.path}`);
    if (!res.headersSent) {
      res.status(504).json({ error: "The request timed out." });
    }
  }, isDocumentRequest || isCertificateUpload || isMarkdownSync ? 120000 : 35000);

  res.on("finish", () => clearTimeout(timeout));
  res.on("close", () => clearTimeout(timeout));
  next();
});

app.use(express.json({ limit: "1mb" }));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/cheatsheets", cheatsheetRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/labs", labRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/portfolio", publicReadRateLimit, portfolioRoutes);
app.use("/api/certificates", publicReadRateLimit, certificateRoutes);
app.get("/api/health", publicReadRateLimit, async (_req, res) => {
  try {
    await getDatabaseClient().execute("SELECT 1");
    return res.status(200).json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error(`Health check failed (${error?.code || error?.name || "unknown error"}).`);
    return res.status(503).json({ status: "unavailable", database: "unavailable" });
  }
});

// Health check
app.get("/health", (req, res) => res.send("OK"));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error?.message === "Origin is not allowed by CORS.") {
    return res.status(403).json({ error: "Origin is not allowed." });
  }
  console.error(`Unhandled API error (${error?.code || error?.name || "unknown error"}).`);
  return res.status(500).json({ error: "Internal server error." });
});

export default app;
