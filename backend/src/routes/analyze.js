const express = require("express");
const upload = require("../middleware/upload");
const FileParser = require("../services/fileParser");
const AIEngine = require("../services/aiEngine");
const EmailService = require("../services/emailService");

const router = express.Router();

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Health check endpoint
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 timestamp:
 *                   type: string
 */
router.get("/health", (_req, res) => {
  res.json({
    success: true,
    message: "Sales Insight Automator API is running",
    timestamp: new Date().toISOString(),
  });
});

/**
 * @swagger
 * /api/analyze:
 *   post:
 *     summary: Upload a sales data file and receive an AI-generated summary via email
 *     tags: [Sales Insight]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *               - email
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: CSV or XLSX sales data file (max 10MB)
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Recipient email address for the summary
 *     responses:
 *       200:
 *         description: Summary generated and email sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Summary generated and sent to user@example.com
 *                 data:
 *                   type: object
 *                   properties:
 *                     summary:
 *                       type: string
 *                       description: The AI-generated HTML summary
 *                     rowsProcessed:
 *                       type: integer
 *                       example: 7
 *                     emailSent:
 *                       type: boolean
 *                       example: true
 *       400:
 *         description: Bad request - missing file or email
 *       401:
 *         description: Missing API key
 *       403:
 *         description: Invalid API key
 *       413:
 *         description: File too large
 *       429:
 *         description: Rate limit exceeded
 *       500:
 *         description: Internal server error
 */
router.post("/analyze", upload.single("file"), async (req, res, next) => {
  let filePath = null;

  try {
    // Validate file
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "No file uploaded. Please upload a .csv or .xlsx file.",
      });
    }

    filePath = req.file.path;

    // Validate email
    const email = req.body.email;
    if (!email) {
      return res.status(400).json({
        success: false,
        error: "Recipient email is required.",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: "Invalid email address format.",
      });
    }

    console.log(`[Analyze] Processing file: ${req.file.originalname} for ${email}`);

    // Step 1: Parse the file
    const { rows, stats } = await FileParser.parse(filePath);
    console.log(`[Analyze] Parsed ${rows.length} rows with ${stats.columns.length} columns`);

    // Step 2: Generate AI summary
    const aiEngine = new AIEngine();
    const summary = await aiEngine.generateSummary(rows, stats);
    console.log(`[Analyze] AI summary generated (${summary.length} chars)`);

    // Step 3: Send email
    let emailSent = false;
    let emailError = null;
    try {
      const emailService = new EmailService();
      await emailService.sendSummary(email, summary);
      emailSent = true;
      console.log(`[Analyze] Email sent to ${email}`);
    } catch (err) {
      emailError = err.message;
      console.error(`[Analyze] Email failed: ${err.message}`);
    }

    // Respond with success
    res.json({
      success: true,
      message: emailSent
        ? `Summary generated and sent to ${email}`
        : `Summary generated but email failed: ${emailError}`,
      data: {
        summary,
        rowsProcessed: rows.length,
        emailSent,
      },
    });
  } catch (err) {
    next(err);
  } finally {
    // Always clean up uploaded file
    if (filePath) {
      FileParser.cleanup(filePath);
    }
  }
});

module.exports = router;
