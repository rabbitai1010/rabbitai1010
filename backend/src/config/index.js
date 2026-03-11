const dotenv = require("dotenv");
const path = require("path");

// Load .env file in local development (silently skipped in Docker/production)
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

const config = {
  port: parseInt(process.env.PORT, 10) || 4000,
  nodeEnv: process.env.NODE_ENV || "development",

  // API Security
  apiKey: process.env.API_KEY || "",

  // Gemini
  geminiApiKey: process.env.GEMINI_API_KEY || "",

  // SMTP
  smtp: {
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.EMAIL_FROM || "Sales Insight Automator <noreply@example.com>",
  },

  // CORS
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",

  // Rate Limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 50,
  },

  // File Upload
  maxFileSizeMB: parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 10,
};

module.exports = config;
