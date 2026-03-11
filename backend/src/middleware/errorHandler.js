/**
 * Global error handler middleware
 */
const errorHandler = (err, _req, res, _next) => {
  console.error(`[ERROR] ${err.message}`);

  // Multer file size error
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      success: false,
      error: "File too large. Maximum allowed size is 10MB.",
    });
  }

  // Multer general errors
  if (err.name === "MulterError") {
    return res.status(400).json({
      success: false,
      error: err.message,
    });
  }

  // Validation errors from multer fileFilter
  if (err.message && err.message.includes("Invalid file type")) {
    return res.status(400).json({
      success: false,
      error: err.message,
    });
  }

  // Default
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    error: statusCode === 500 ? "Internal server error" : err.message,
  });
};

module.exports = errorHandler;
