# 📊 Sales Insight Automator

> **AI-powered sales data analysis tool** — Upload a CSV/XLSX file, get an executive brief delivered to your inbox instantly.

Built for **Rabbitt AI** as a containerized, production-grade application with full CI/CD pipeline.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Docker Compose                          │
│                                                             │
│  ┌──────────────┐        ┌──────────────────────────────┐  │
│  │   Frontend    │        │         Backend API           │  │
│  │  React + Vite │  HTTP  │    Express.js + Node.js      │  │
│  │  (Nginx:80)   │───────▶│         (Port 4000)          │  │
│  │               │        │                              │  │
│  └──────────────┘        │  ┌─────────┐  ┌───────────┐  │  │
│                          │  │ Gemini  │  │ Nodemailer│  │  │
│                          │  │   API   │  │   SMTP    │  │  │
│                          │  └─────────┘  └───────────┘  │  │
│                          └──────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Flow
1. **User** uploads `.csv`/`.xlsx` + enters email on the SPA
2. **Frontend** sends `POST /api/analyze` with file + email (authenticated via `x-api-key`)
3. **Backend** parses file → sends data to **Google Gemini** for AI summary
4. **Backend** emails the HTML summary via SMTP (Nodemailer)
5. **User** sees the summary preview on screen + receives it in their inbox

---

## 🚀 Quick Start with Docker Compose

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) & [Docker Compose](https://docs.docker.com/compose/install/)
- Google Gemini API key ([get one here](https://makersuite.google.com/app/apikey))
- SMTP credentials (Gmail App Password or any SMTP provider)

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/your-username/sales-insight-automator.git
cd sales-insight-automator

# 2. Create environment file
cp .env.example .env
# Edit .env with your actual credentials

# 3. Build and start the stack
docker-compose up --build -d

# 4. Verify services are running
docker-compose ps

# 5. Access the application
#    Frontend:  http://localhost:3000
#    Backend:   http://localhost:4000
#    Swagger:   http://localhost:4000/api-docs
```

### Stop the stack
```bash
docker-compose down
# To also remove volumes:
docker-compose down -v
```

---

## 🔧 Local Development (Without Docker)

### Backend
```bash
cd backend
npm install
cp ../.env.example ../.env  # Edit with your keys
npm run dev                  # Starts on :4000
```

### Frontend
```bash
cd frontend
npm install
# Create frontend .env
echo "VITE_API_URL=http://localhost:4000" > .env
echo "VITE_API_KEY=your-api-key" >> .env
npm run dev                  # Starts on :5173
```

---

## 🔒 Security Implementation

This application implements multiple layers of security:

### 1. API Key Authentication
- All `/api/*` endpoints (except `/api/health`) require an `x-api-key` header
- Keys are validated server-side against the `API_KEY` environment variable
- Unauthorized requests receive `401`/`403` responses

### 2. Rate Limiting
- Global rate limiter on all API routes: **50 requests per 15-minute window** (configurable)
- Returns `429 Too Many Requests` when exceeded
- Prevents brute-force and DDoS attacks

### 3. Security Headers (Helmet.js)
- `X-Content-Type-Options: nosniff` — Prevents MIME sniffing
- `Strict-Transport-Security` — Enforces HTTPS
- `X-Frame-Options: SAMEORIGIN` — Prevents clickjacking
- `X-XSS-Protection` — XSS filter
- `Content-Security-Policy` — Controls resource loading (set in Nginx)

### 4. CORS Policy
- Restricted to the configured frontend origin only
- Only `GET` and `POST` methods allowed
- Only `Content-Type` and `x-api-key` headers permitted

### 5. HTTP Parameter Pollution Protection (HPP)
- Sanitizes query parameters to prevent HPP attacks

### 6. Input Validation
- File type validation: Only `.csv`, `.xlsx`, `.xls` accepted
- File size limit: 10MB maximum (configurable)
- Email format validation: Regex-based + Nodemailer validation
- MIME type verification for uploaded files

### 7. Container Security
- **Non-root users** in all Docker containers
- **dumb-init** as PID 1 for proper signal handling (backend)
- **Multi-stage builds** to exclude dev dependencies and build tools
- **Resource limits** in docker-compose (CPU + memory)
- **Read-only approach**: Uploaded files are deleted after processing

### 8. Nginx Hardening
- Security headers injection
- Hidden file access denied
- Gzip compression enabled
- Static asset caching with immutable directive

---

## 🏭 DevOps & Infrastructure

### Docker Image Optimization

| Image | Base | Strategy | Estimated Size |
|-------|------|----------|----------------|
| Backend | `node:20-alpine` | Multi-stage (deps → build → runtime) | ~180MB |
| Frontend | `nginx:1.27-alpine` | Multi-stage (deps → build → nginx) | ~25MB |

**Optimization techniques:**
- Alpine-based images for minimal footprint
- Multi-stage builds to exclude devDependencies
- `npm ci` for deterministic installs + `npm cache clean`
- Layer ordering optimized for Docker cache hits
- `.dockerignore` to reduce build context size

### CI/CD Pipeline

**CI (`ci.yml`)** — Triggers on PRs to `main`:
1. **Backend Lint & Test** — ESLint + Jest
2. **Frontend Lint & Build** — ESLint + Vite production build + output verification
3. **Docker Build Validation** — Builds both images with Buildx + GHA cache
4. **Security Scan** — `npm audit` for dependency vulnerabilities

**CD (`cd.yml`)** — Triggers on push to `main`:
1. Auto-deploy backend to Render (via Render's GitHub integration)
2. Auto-deploy frontend to Vercel (via Vercel's GitHub integration)

### Health Checks
- Backend: `GET /api/health` — Returns service status + timestamp
- Docker: Built-in `HEALTHCHECK` in both Dockerfiles
- Compose: `depends_on` with `condition: service_healthy`

### Logging
- JSON file driver with rotation (10MB, 3 files max)
- Morgan HTTP request logging (combined format in production)

---

## 📝 API Documentation

### Live Swagger UI
Access the interactive API docs at: `http://localhost:4000/api-docs`

### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/health` | None | Health check |
| `POST` | `/api/analyze` | `x-api-key` | Upload file + generate AI summary |
| `GET` | `/api-docs` | None | Swagger UI documentation |
| `GET` | `/swagger.json` | None | OpenAPI spec (JSON) |

### Example cURL
```bash
curl -X POST http://localhost:4000/api/analyze \
  -H "x-api-key: your-api-key" \
  -F "file=@data/sales_q1_2026.csv" \
  -F "email=recipient@example.com"
```

---

## 📁 Project Structure

```
sales-insight-automator/
├── .github/
│   └── workflows/
│       ├── ci.yml                 # CI pipeline (PR validation)
│       └── cd.yml                 # CD pipeline (deploy on merge)
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── index.js           # Environment configuration
│   │   │   └── swagger.js         # OpenAPI/Swagger config
│   │   ├── middleware/
│   │   │   ├── auth.js            # API key authentication
│   │   │   ├── errorHandler.js    # Global error handler
│   │   │   └── upload.js          # Multer file upload config
│   │   ├── routes/
│   │   │   └── analyze.js         # Main analysis route
│   │   ├── services/
│   │   │   ├── aiEngine.js        # Google Gemini integration
│   │   │   ├── emailService.js    # Nodemailer SMTP service
│   │   │   └── fileParser.js      # CSV/XLSX parser
│   │   └── index.js               # Express app entry point
│   ├── .dockerignore
│   ├── .eslintrc.js
│   ├── Dockerfile                 # Multi-stage production image
│   └── package.json
├── frontend/
│   ├── public/
│   │   └── vite.svg
│   ├── src/
│   │   ├── App.jsx                # Main SPA component
│   │   ├── index.css              # Styles
│   │   └── main.jsx               # React entry point
│   ├── .dockerignore
│   ├── .eslintrc.cjs
│   ├── Dockerfile                 # Multi-stage nginx image
│   ├── index.html
│   ├── nginx.conf                 # Production nginx config
│   ├── package.json
│   └── vite.config.js
├── data/
│   └── sales_q1_2026.csv          # Sample test data
├── .env.example                   # Environment template
├── .gitignore
├── docker-compose.yml             # Full stack orchestration
└── README.md                      # This file
```

---

## ⚙️ Environment Variables

See [`.env.example`](.env.example) for all configuration keys:

| Variable | Required | Description |
|----------|----------|-------------|
| `API_KEY` | Yes | Shared API key for frontend-backend auth |
| `GEMINI_API_KEY` | Yes | Google Gemini API key |
| `SMTP_HOST` | Yes | SMTP server hostname |
| `SMTP_PORT` | No | SMTP port (default: 587) |
| `SMTP_USER` | Yes | SMTP username/email |
| `SMTP_PASS` | Yes | SMTP password/app password |
| `EMAIL_FROM` | No | Sender display name |
| `CORS_ORIGIN` | No | Allowed frontend origin |
| `PORT` | No | Backend port (default: 4000) |
| `RATE_LIMIT_MAX_REQUESTS` | No | Max requests per window (default: 50) |
| `MAX_FILE_SIZE_MB` | No | Max upload size (default: 10) |

---

## 🧪 Testing

```bash
# Backend tests
cd backend && npm test

# Lint checks
cd backend && npm run lint
cd frontend && npm run lint
```

---

## 🌐 Deployment

### Backend → Render
1. Create a new **Web Service** on [Render](https://render.com)
2. Connect your GitHub repo, set root directory to `backend`
3. Set build command: `npm ci`
4. Set start command: `node src/index.js`
5. Add all environment variables from `.env.example`

### Frontend → Vercel
1. Import project on [Vercel](https://vercel.com)
2. Set root directory to `frontend`
3. Set framework preset: **Vite**
4. Add environment variables:
   - `VITE_API_URL` = your Render backend URL
   - `VITE_API_KEY` = your API key

---

## 📄 License

Built for Rabbitt AI — Internal tooling prototype.
