# Health AI — Medical Report Intelligence Platform

A backend REST API that lets patients and doctors upload medical PDF reports, get AI-generated summaries, chat with their reports using a RAG pipeline, and download formatted PDF summaries — all powered by Google Gemini.

---

## Features

- **JWT Authentication** — Role-based access for patients and doctors
- **PDF Report Upload** — Extracts text from digital PDFs, rejects scanned/image-only files
- **AI Summary Generation** — Gemini analyzes reports and returns structured Markdown summaries with key findings, flagged values, and plain-English explanations
- **RAG Chatbot** — Patients can ask natural language questions grounded strictly in their own uploaded reports, with source citations
- **Medical Term Explainer** — On-demand plain-English explanation of any medical term
- **PDF Summary Export** — Streams a clean, formatted PDF of the AI summary (or raw extracted text if summary is pending) directly to the client
- **Appointment Booking** — Patients book appointments with doctors; doctors confirm/cancel
- **Email Reminders** — Automated hourly cron job sends email reminders for appointments within 24 hours
- **Cloudinary Storage** — Raw PDFs stored on Cloudinary

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js v22 (ESM) |
| Framework | Express.js v5 |
| Database | MongoDB + Mongoose |
| AI | Google Gemini (`gemini-2.0-flash`, `gemini-embedding-001`) |
| LangChain | `langchain`, `@langchain/core`, `@langchain/textsplitters`, `@langchain/google-genai`, `@langchain/community` |
| PDF Parsing | LangChain PDFLoader (`@langchain/community`) |
| PDF Generation | PDFKit |
| File Storage | Cloudinary |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Email | Nodemailer |
| Scheduler | node-cron |

---

## Project Structure

```
backend/
├── config/
│   ├── db.js                  # MongoDB connection
│   └── cloudinary.js          # Cloudinary config
├── controllers/
│   ├── auth.controller.js
│   ├── report.controller.js   # Upload, summarize, list, get, PDF export
│   ├── ai.controller.js
│   └── appointment.controller.js
├── middleware/
│   ├── auth.middleware.js      # JWT protect + role guard
│   ├── error.middleware.js     # Global error handler
│   └── upload.middleware.js    # Multer PDF upload
├── models/
│   ├── User.model.js
│   ├── Report.model.js
│   ├── ReportChunk.model.js    # Embedded vector chunks for RAG
│   └── Appointment.model.js
├── routes/
│   ├── auth.routes.js
│   ├── report.routes.js
│   ├── ai.routes.js
│   └── appointment.routes.js
├── services/
│   ├── ai/gemini.service.js    # Summary + term explanation
│   ├── pdf/pdf.service.js      # Text extraction + Cloudinary upload
│   ├── rag/rag.service.js      # Chunking, embedding, semantic search, RAG Q&A
│   └── notifications/reminder.cron.js
├── utils/
│   └── ApiError.js
├── .npmrc                      # legacy-peer-deps=true (required for LangChain)
├── app.js
├── server.js
└── package.json
```

---

## Getting Started

### Prerequisites

- Node.js v18+
- MongoDB (local or Atlas)
- Google Gemini API key — [Get one here](https://aistudio.google.com/app/apikey)
- Cloudinary account — [Sign up here](https://cloudinary.com)
- SMTP credentials (Gmail, Mailtrap, etc.)

### Installation

```bash
git clone <repo-url>
cd health-ai/backend
npm install
```

> The `.npmrc` file in the backend directory sets `legacy-peer-deps=true` automatically to resolve LangChain peer dependency conflicts.

### Environment Variables

Create a `.env` file inside the `backend/` directory:

```env
PORT=5000
CLIENT_URL=http://localhost:3000

MONGO_URI=mongodb://localhost:27017/health-ai

JWT_SECRET=<your_jwt_secret>
JWT_EXPIRES_IN=7d

GEMINI_API_KEY=<your_gemini_api_key>

CLOUDINARY_CLOUD_NAME=<your_cloud_name>
CLOUDINARY_API_KEY=<your_cloudinary_api_key>
CLOUDINARY_API_SECRET=<your_cloudinary_api_secret>

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=<your_email>
SMTP_PASS=<your_email_password_or_app_password>
```

### Run

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

Server starts at `http://localhost:5000`

---

## API Reference

### Health Check

```
GET /api/health
```

Response:
```json
{ "success": true, "message": "Healthcare AI Backend is running!" }
```

---

### Auth

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Register a new user |
| POST | `/api/auth/login` | — | Login and receive JWT |
| GET | `/api/auth/me` | ✅ | Get logged-in user profile |
| GET | `/api/auth/doctors` | ✅ | List all doctors |

**Register body:**
```json
{
  "name": "Riya Sharma",
  "email": "riya@example.com",
  "password": "password123",
  "role": "patient",
  "age": 28,
  "gender": "female"
}
```

For doctors, include `"specialization"`:
```json
{
  "name": "Dr. Arjun Mehta",
  "email": "arjun@example.com",
  "password": "password123",
  "role": "doctor",
  "specialization": "Hematology"
}
```

**Login / Register response:**
```json
{
  "success": true,
  "token": "<jwt_token>",
  "user": {
    "id": "...",
    "name": "Riya Sharma",
    "email": "riya@example.com",
    "role": "patient",
    "specialization": ""
  }
}
```

> All protected routes require: `Authorization: Bearer <token>`

---

### Reports

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/reports/upload` | patient, doctor | Upload PDF, generate AI summary + RAG index |
| POST | `/api/reports/:id/summarize` | patient, doctor | Retry AI summary + RAG indexing for a report |
| GET | `/api/reports` | patient, doctor | Get all reports for the logged-in user |
| GET | `/api/reports/:id` | patient, doctor | Get single report with full AI summary |
| GET | `/api/reports/:id/pdf-url` | patient, doctor | Stream a formatted PDF of the AI summary |

#### Upload — `multipart/form-data`

Fields:
- `reportPdf` — PDF file (required, must be text-based — scanned/image PDFs are rejected)
- `title` — Report title (optional, defaults to the filename)

**Upload response:**
```json
{
  "success": true,
  "summaryStatus": "completed",
  "ragStatus": "completed",
  "indexedChunks": 12,
  "report": {
    "_id": "...",
    "patientId": "...",
    "title": "CBC & Lipid Profile Nov 2026",
    "fileUrl": "https://res.cloudinary.com/...",
    "cloudinaryPublicId": "healthcare_reports/...",
    "extractedText": "...",
    "aiSummary": "### 1. Executive Summary\n...",
    "reportDate": "2026-11-26T...",
    "createdAt": "...",
    "updatedAt": "..."
  }
}
```

> If Gemini is temporarily busy, `summaryStatus` and/or `ragStatus` will return `"pending"` with `indexedChunks: 0`. Use `POST /api/reports/:id/summarize` to retry.

#### PDF Export — `GET /api/reports/:id/pdf-url`

Streams a formatted A4 PDF directly to the client. The PDF contains:
- Report title and date as a header
- The AI summary (or raw extracted text if the summary is still pending), with markdown symbols stripped for clean rendering

Set `Accept: application/pdf` or open directly in a browser to view inline. The `Content-Disposition` header is set to `inline`.

---

### AI

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/ai/chat` | patient | Ask a question about your uploaded reports |
| POST | `/api/ai/explain-term` | patient | Get a plain-English explanation of a medical term |

#### Chat — `POST /api/ai/chat`

Uses a RAG pipeline to answer questions grounded strictly in the patient's own uploaded reports. Includes automatic model fallback (`gemini-2.0-flash` → `gemini-1.5-flash` → `gemini-1.5-pro`) on 503/429 errors.

**Body:**
```json
{ "question": "What were my cholesterol levels and are they normal?" }
```

**Response:**
```json
{
  "success": true,
  "answer": "Based on your CBC & Lipid Profile report (Nov 25, 2026), your LDL cholesterol was 142 mg/dL which is HIGH...",
  "sources": [
    {
      "reportId": "...",
      "reportTitle": "CBC & Lipid Profile Nov 2026",
      "reportDate": "2026-11-26T...",
      "similarityScore": 0.921
    }
  ]
}
```

#### Explain Term — `POST /api/ai/explain-term`

**Body:**
```json
{
  "term": "Microcytic hypochromic",
  "context": "blood picture suggestive of mild iron-deficiency anemia"
}
```

**Response:**
```json
{
  "success": true,
  "term": "Microcytic hypochromic",
  "explanation": "This means your red blood cells are smaller than normal (microcytic) and paler than usual (hypochromic)..."
}
```

---

### Appointments

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/appointments` | patient | Book an appointment |
| GET | `/api/appointments` | patient, doctor | Get appointments (filtered by role) |
| PATCH | `/api/appointments/:id/status` | doctor | Update appointment status |

**Book appointment body:**
```json
{
  "doctorId": "<doctor_user_id>",
  "appointmentDate": "2026-12-10",
  "timeSlot": "10:30 AM",
  "reason": "Follow-up for anemia treatment"
}
```

**Status flow:** `pending` → `confirmed` → `completed` / `cancelled`

Patients see only their own appointments. Doctors see all appointments assigned to them.

---

## How the RAG Pipeline Works

1. **Ingest** — On PDF upload, extracted text is split into overlapping chunks (800 chars, 150 overlap) using `RecursiveCharacterTextSplitter`
2. **Embed** — Each chunk is embedded using `gemini-embedding-001` via `GoogleGenerativeAIEmbeddings` and stored in MongoDB (`ReportChunk` collection)
3. **Retrieve** — On a chat question, the question is embedded and cosine similarity is computed in-memory against all of the patient's stored chunks
4. **Generate** — Top 5 most relevant chunks are injected into a Gemini prompt as grounded context, with strict instructions not to invent values
5. **Cite** — The response includes source report titles, dates, and similarity scores
6. **Fallback** — If the primary model (`gemini-2.0-flash`) is busy, the pipeline automatically retries with `gemini-1.5-flash` then `gemini-1.5-pro`

---

## Email Reminders

A `node-cron` job runs every hour (`0 * * * *`) and queries for confirmed appointments within the next 24 hours where `reminderSent: false`. For each match, it sends an HTML email to the patient via Nodemailer and marks `reminderSent: true` to prevent duplicate emails.

> Missed execution warnings in the logs (`[NODE-CRON] [WARN] missed execution`) are harmless — they appear when the server was paused or sleeping during a scheduled run.

---

## Error Handling

All errors follow a consistent format:

```json
{
  "success": false,
  "message": "Error description",
  "stack": "..."
}
```

> `stack` is only included in development (`NODE_ENV=development`)

Common error codes:

| Status | Meaning |
|---|---|
| 400 | Bad request / validation error |
| 401 | Missing or invalid JWT token |
| 403 | Authenticated but insufficient role |
| 404 | Resource not found |
| 500 | Internal server error |
