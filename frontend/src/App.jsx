import { useState, useRef } from "react";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
const API_KEY = import.meta.env.VITE_API_KEY || "";

function App() {
  const [file, setFile] = useState(null);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [message, setMessage] = useState("");
  const [summary, setSummary] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) validateAndSetFile(droppedFile);
  };

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) validateAndSetFile(selectedFile);
  };

  const validateAndSetFile = (f) => {
    const ext = f.name.split(".").pop().toLowerCase();
    if (!["csv", "xlsx", "xls"].includes(ext)) {
      setStatus("error");
      setMessage("Invalid file type. Please upload a .csv or .xlsx file.");
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setStatus("error");
      setMessage("File too large. Maximum size is 10MB.");
      return;
    }
    setFile(f);
    setStatus("idle");
    setMessage("");
    setSummary("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      setStatus("error");
      setMessage("Please select a file to upload.");
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("error");
      setMessage("Please enter a valid email address.");
      return;
    }

    setStatus("loading");
    setMessage("Uploading file and generating AI summary... This may take a moment.");
    setSummary("");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("email", email);

    try {
      const response = await axios.post(`${API_URL}/api/analyze`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          "x-api-key": API_KEY,
        },
        timeout: 120000, // 2 min timeout for AI processing
      });

      if (response.data.success) {
        setStatus("success");
        setMessage(response.data.message);
        setSummary(response.data.data?.summary || "");
      } else {
        setStatus("error");
        setMessage(response.data.error || "Something went wrong.");
      }
    } catch (err) {
      setStatus("error");
      if (err.response) {
        setMessage(err.response.data?.error || `Server error: ${err.response.status}`);
      } else if (err.code === "ECONNABORTED") {
        setMessage("Request timed out. Please try again with a smaller file.");
      } else {
        setMessage("Network error. Please check that the backend is running.");
      }
    }
  };

  const resetForm = () => {
    setFile(null);
    setEmail("");
    setStatus("idle");
    setMessage("");
    setSummary("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>📊 Sales Insight Automator</h1>
        <p className="subtitle">
          Upload your sales data and receive an AI-powered executive brief instantly.
        </p>
        <span className="badge">Powered by Rabbitt AI</span>
      </header>

      <div className="card">
        <form onSubmit={handleSubmit}>
          {/* Email Input */}
          <div className="form-group">
            <label htmlFor="email">Recipient Email</label>
            <input
              id="email"
              type="email"
              className="email-input"
              placeholder="executive@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={status === "loading"}
              required
            />
          </div>

          {/* File Upload */}
          <div className="form-group">
            <label>Sales Data File</label>
            <div
              className={`dropzone ${dragOver ? "drag-over" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="dropzone-icon">📁</div>
              <p className="dropzone-text">
                <strong>Click to browse</strong> or drag & drop your file here
              </p>
              <p className="dropzone-hint">Supports .csv, .xlsx — Max 10MB</p>
            </div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept=".csv,.xlsx,.xls"
              hidden
            />

            {file && (
              <div className="file-selected">
                <div className="file-info">
                  <span>📄</span>
                  <span>
                    {file.name} ({formatFileSize(file.size)})
                  </span>
                </div>
                <button
                  type="button"
                  className="remove-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  title="Remove file"
                >
                  ✕
                </button>
              </div>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="submit-btn"
            disabled={status === "loading" || !file || !email}
          >
            {status === "loading" ? (
              <>
                <div className="spinner"></div>
                Generating Insight...
              </>
            ) : (
              <>🚀 Generate & Send Report</>
            )}
          </button>
        </form>

        {/* Status Messages */}
        {status === "loading" && (
          <div className="status-message loading">
            <div className="spinner"></div>
            {message}
          </div>
        )}

        {status === "success" && (
          <div className="status-message success">✅ {message}</div>
        )}

        {status === "error" && (
          <div className="status-message error">❌ {message}</div>
        )}

        {/* Summary Preview */}
        {summary && (
          <div className="summary-preview">
            <h3>📋 Generated Summary Preview</h3>
            <div
              className="summary-content"
              dangerouslySetInnerHTML={{ __html: summary }}
            />
          </div>
        )}

        {/* Reset */}
        {(status === "success" || status === "error") && (
          <button
            type="button"
            className="submit-btn"
            style={{ marginTop: "12px", background: "var(--bg-card)" }}
            onClick={resetForm}
          >
            🔄 Start Over
          </button>
        )}
      </div>

      <footer className="app-footer">
        Sales Insight Automator &copy; 2026 Rabbitt AI — All rights reserved.
      </footer>
    </div>
  );
}

export default App;
