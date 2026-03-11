const config = require("../config");

/**
 * API Key Authentication Middleware
 * Validates the x-api-key header against the configured API_KEY.
 * This protects all API routes from unauthorized access.
 */
const authenticateApiKey = (req, res, next) => {
  // Skip auth for health check and swagger docs
  const openPaths = ["/", "/api/health", "/api-docs", "/swagger.json"];
  if (openPaths.some((p) => req.path.startsWith(p))) {
    return next();
  }

  const apiKey = req.headers["x-api-key"];

  if (!apiKey) {
    return res.status(401).json({
      success: false,
      error: "Missing API key. Provide x-api-key header.",
    });
  }

  if (apiKey !== config.apiKey) {
    return res.status(403).json({
      success: false,
      error: "Invalid API key.",
    });
  }

  next();
};

module.exports = authenticateApiKey;
