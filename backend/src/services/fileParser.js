const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");
const XLSX = require("xlsx");

/**
 * Parse uploaded CSV or XLSX file into a structured array of objects.
 * Also computes summary statistics for the AI prompt.
 */
class FileParser {
  /**
   * Parse a file based on its extension
   * @param {string} filePath - Absolute path to the uploaded file
   * @returns {Promise<{rows: Array, stats: Object}>}
   */
  static async parse(filePath) {
    const ext = path.extname(filePath).toLowerCase();

    let rows;
    if (ext === ".csv") {
      rows = await FileParser._parseCsv(filePath);
    } else if (ext === ".xlsx" || ext === ".xls") {
      rows = FileParser._parseExcel(filePath);
    } else {
      throw new Error(`Unsupported file format: ${ext}`);
    }

    if (!rows || rows.length === 0) {
      throw new Error("The uploaded file contains no data rows.");
    }

    const stats = FileParser._computeStats(rows);
    return { rows, stats };
  }

  /**
   * Parse CSV file
   */
  static _parseCsv(filePath) {
    return new Promise((resolve, reject) => {
      const results = [];
      fs.createReadStream(filePath)
        .pipe(csv())
        .on("data", (row) => results.push(row))
        .on("end", () => resolve(results))
        .on("error", (err) => reject(err));
    });
  }

  /**
   * Parse Excel file (xlsx/xls)
   */
  static _parseExcel(filePath) {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    return XLSX.utils.sheet_to_json(sheet);
  }

  /**
   * Compute basic statistics from parsed rows
   */
  static _computeStats(rows) {
    const stats = {
      totalRows: rows.length,
      columns: Object.keys(rows[0]),
      numericSummary: {},
    };

    // Identify numeric columns and compute aggregates
    for (const col of stats.columns) {
      const numericValues = rows
        .map((r) => parseFloat(r[col]))
        .filter((v) => !isNaN(v));

      if (numericValues.length > rows.length * 0.5) {
        const sum = numericValues.reduce((a, b) => a + b, 0);
        stats.numericSummary[col] = {
          sum: Math.round(sum * 100) / 100,
          avg: Math.round((sum / numericValues.length) * 100) / 100,
          min: Math.min(...numericValues),
          max: Math.max(...numericValues),
          count: numericValues.length,
        };
      }
    }

    return stats;
  }

  /**
   * Clean up uploaded file after processing
   */
  static cleanup(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (err) {
      console.error(`[Cleanup] Failed to delete ${filePath}: ${err.message}`);
    }
  }
}

module.exports = FileParser;
