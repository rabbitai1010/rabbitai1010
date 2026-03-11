const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const hpp = require("hpp");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const swaggerUi = require("swagger-ui-express");
const fs = require("fs");
const path = require("path");

const config = require("./config");
const swaggerSpec = require("./config/swagger");
const analyzeRoutes = require("./routes/analyze");
const authenticateApiKey = require("./middleware/auth");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// ─── Security Middleware ───────────────────────────────────────
// Helmet: Sets various HTTP security headers (X-Content-Type-Options,
// Strict-Transport-Security, X-Frame-Options, etc.)
app.use(helmet());

// HPP: Protects against HTTP Parameter Pollution attacks
app.use(hpp());

// CORS: Restricts cross-origin requests to allowed origin only
app.use(
  cors({
    origin: config.corsOrigin,
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "x-api-key"],
    maxAge: 86400,
  })
);

// Rate Limiting: Prevents brute force and DDoS attacks
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many requests. Please try again later.",
  },
});
app.use("/api/", limiter);

// Body parsing with size limits
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));

// Request logging
app.use(morgan(config.nodeEnv === "production" ? "combined" : "dev"));

// ─── Ensure uploads directory exists ──────────────────────────
const uploadsDir = path.resolve(__dirname, "../uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// ─── Public Root Route ────────────────────────────────────────
app.get("/", (_req, res) => {
  res.json({
    name: "Sales Insight Automator API",
    version: "1.0.0",
    status: "running",
    description: "AI-powered sales data analysis tool by Rabbitt AI",
    endpoints: {
      health: "/api/health",
      docs: "/api-docs",
      analyze: "POST /api/analyze (requires x-api-key header)",
    },
    note: "Visit /api-docs for interactive Swagger documentation",
  });
});

// ─── Swagger Documentation ────────────────────────────────────
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: ".swagger-ui .topbar { display: none }",
  customSiteTitle: "Sales Insight Automator - API Docs",
}));
app.get("/swagger.json", (_req, res) => res.json(swaggerSpec));

// ─── API Key Authentication ───────────────────────────────────
app.use(authenticateApiKey);

// ─── Routes ───────────────────────────────────────────────────
app.use("/api", analyzeRoutes);

// ─── 404 Handler ──────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

// ─── Global Error Handler ─────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────
if (process.env.NODE_ENV !== "test") {
  app.listen(config.port, () => {
    console.log(`
╔════════════════════════════════════════════════╗
║   Sales Insight Automator API                  ║
║   Running on: http://localhost:${config.port}          ║
║   Swagger:    http://localhost:${config.port}/api-docs  ║
║   Environment: ${config.nodeEnv.padEnd(30)}  ║
╚════════════════════════════════════════════════╝
    `);
  });
}

module.exports = app;
