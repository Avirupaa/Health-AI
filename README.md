# Health AI — Medical Report Intelligence Platform

A backend REST API that lets patients upload medical PDF reports, get AI-generated summaries, and chat with their reports using a RAG (Retrieval-Augmented Generation) pipeline powered by Google Gemini.

---

## Features

- **JWT Authentication** — Role-based access for patients and doctors
- **PDF Report Upload** — Extracts text from digital PDFs, rejects scanned/image-only files
- **AI Summary Generation** — Gemini analyzes reports and returns structured Markdown summaries with key findings, flagged values, and plain-English explanations
- **RAG Chatbot** — Patients can ask natural language questions grounded strictly in their own uploaded reports, with source citations
- **Medical Term Explainer** — On-demand plain-English explanation of any medical term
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
| LangChain | `@langchain/textsplitters`, `@langchain/google-genai`, `@langchain/community` |
| PDF Parsing | LangChain PDFLoader |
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
│   ├── report.controller.js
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

**Login response:**
```json
{
  "success": true,
  "token": "<jwt_token>",
  "user": { "id": "...", "name": "...", "role": "patient" }
}
```

> All protected routes require: `Authorization: Bearer <token>`

---

### Reports

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/reports/upload` | patient | Upload PDF, generate AI summary + RAG index |
| POST | `/api/reports/:id/summarize` | patient | Retry AI summary + RAG indexing for a report |
| GET | `/api/reports` | patient | Get all reports for logged-in patient |
| GET | `/api/reports/:id` | patient/doctor | Get single report with full AI summary |

**Upload** — `multipart/form-data`:
- `reportPdf` — PDF file (required)
- `title` — Report title (optional, defaults to filename)

**Upload response:**
```json
{
  "success": true,
  "summaryStatus": "completed",
  "ragStatus": "completed",
  "indexedChunks": 12,
  "report": { ... }
}
```

> If Gemini is busy, `summaryStatus` and `ragStatus` return `"pending"`. Use the `/summarize` endpoint to retry.

---

### AI

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/ai/chat` | patient | Ask a question about your uploaded reports |
| POST | `/api/ai/explain-term` | patient | Get a plain-English explanation of a medical term |

**Chat body:**
```json
{ "question": "What were my cholesterol levels and are they normal?" }
```

**Chat response:**
```json
{
  "success": true,
  "answer": "Based on your CBC & Lipid Profile report (Nov 25, 2026)...",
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

**Explain term body:**
```json
{ "term": "Microcytic hypochromic", "context": "blood picture suggestive of mild iron-deficiency anemia" }
```

---

### Appointments

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/appointments` | patient | Book an appointment |
| GET | `/api/appointments` | patient/doctor | Get appointments (filtered by role) |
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

**Status values:** `pending` → `confirmed` → `completed` / `cancelled`

---

## How the RAG Pipeline Works

1. **Ingest** — On PDF upload, extracted text is split into overlapping chunks (800 chars, 150 overlap)
2. **Embed** — Each chunk is embedded using `gemini-embedding-001` and stored in MongoDB (`ReportChunk` collection)
3. **Retrieve** — On a chat question, the question is embedded and cosine similarity is computed against all of the patient's stored chunks
4. **Generate** — Top 5 most relevant chunks are injected into a Gemini prompt as grounded context
5. **Cite** — The response includes source report titles, dates, and similarity scores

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
