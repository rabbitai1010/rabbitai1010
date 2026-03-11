const { GoogleGenerativeAI } = require("@google/generative-ai");
const config = require("../config");

/**
 * AI Engine Service - Uses Google Gemini to generate executive sales summaries.
 */
class AIEngine {
  constructor() {
    if (!config.geminiApiKey) {
      throw new Error("GEMINI_API_KEY is not configured.");
    }
    this.genAI = new GoogleGenerativeAI(config.geminiApiKey);
    this.model = this.genAI.getGenerativeModel({ model: "gemini-2.5-flash-preview-04-17" });
  }

  /**
   * Generate a professional narrative summary from sales data.
   * @param {Array} rows - Parsed data rows
   * @param {Object} stats - Computed statistics
   * @returns {Promise<string>} - The generated summary
   */
  async generateSummary(rows, stats) {
    const prompt = this._buildPrompt(rows, stats);

    try {
      const result = await this.model.generateContent(prompt);
      const response = result.response;
      let text = response.text();

      if (!text || text.trim().length === 0) {
        throw new Error("AI returned an empty response.");
      }

      // Strip markdown code fences Gemini sometimes adds (```html ... ```)
      text = text.trim();
      text = text.replace(/^```(?:html)?\s*/i, "").replace(/\s*```$/i, "").trim();

      return text;
    } catch (err) {
      console.error(`[AIEngine] Gemini API error: ${err.message}`);
      throw new Error(`Failed to generate AI summary: ${err.message}`);
    }
  }

  /**
   * Build the prompt for the LLM
   */
  _buildPrompt(rows, stats) {
    // Limit rows sent to the LLM to avoid token overflow
    const sampleRows = rows.slice(0, 100);
    const dataPreview = JSON.stringify(sampleRows, null, 2);
    const statsJson = JSON.stringify(stats, null, 2);

    return `You are a senior business analyst at a Fortune 500 company. Analyze the following quarterly sales data and produce a professional executive brief.

## DATA STATISTICS
${statsJson}

## DATA SAMPLE (first ${sampleRows.length} of ${rows.length} rows)
${dataPreview}

## INSTRUCTIONS
Generate a professional executive summary in the following structure:

1. **Executive Overview** - A 2-3 sentence high-level summary of the quarter's performance.
2. **Key Metrics** - Total revenue, total units sold, average deal size, top-performing category/region.
3. **Trends & Insights** - Notable patterns, growth areas, and areas of concern (e.g., cancellations).
4. **Recommendations** - 2-3 actionable recommendations for the next quarter.

Format the output in clean HTML suitable for an email body. Use proper headings (<h2>), paragraphs (<p>), bold (<strong>), and bullet points (<ul><li>). Keep it concise but insightful. Do NOT include any markdown — only HTML. Do not wrap the output in code blocks.`;
  }
}

module.exports = AIEngine;
