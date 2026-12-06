# Health AI — Medical Report Intelligence Platform

A full-stack healthcare intelligence platform where patients and doctors can upload digital medical PDFs, read structured AI summaries, chat with reports via a RAG pipeline, track daily medicines, manage appointments, and view personal health profiles — powered by Google Gemini.

---

## Features

- **Authentication & Email Verification** — Role-based accounts (`patient`, `doctor`) with JWT auth, email normalization on login, 24-hour Nodemailer email verification after registration, resend verification flow, and forgot/reset password links (dev mode returns `resetUrl` in response)
- **Profile Management** — View name, role, DOB, gender, age, email; inline edit form; logout with confirmation; full account deletion (removes all reports, RAG chunks, and appointments)
- **PDF Report Upload & Management** — Drag-and-drop uploader (text-based PDFs only, scanned/image PDFs rejected, max 10 MB); raw PDF stored on Cloudinary; dashboard shows Total / Completed / Pending stats; completed reports can be deleted
- **AI Summary & PDF Export** — Gemini generates structured Markdown summaries (Executive Summary, Key Findings, Medical Terms Explained, Questions to Ask Your Doctor); retryable if pending; "View Report PDF" streams a clean A4 PDF built server-side via PDFKit from the AI summary
- **RAG AI Chatbot** — Patients ask natural-language questions grounded strictly in their own uploaded reports; answers include source citations (report title, date, similarity score); automatic Gemini model fallback on 429/503 errors
- **Medical Term Explainer** — On-demand plain-English explanation of any medical term with optional report context
- **Appointments** — Both patients and doctors can create, view, update status, and delete appointments; free-text doctor/patient name (no User lookup); flexible time-slot formats; sticky-note grid UI with color-coded status badges; recurring appointment scheduling (daily/weekly/monthly)
- **Medicine Tracker** — Per-user localStorage medicine list with name, dosage, schedule time, notes; daily/weekly/monthly/one-time frequency; daily adherence progress bar; Taken / Skip / Undo tracking per day; Add / Edit / Delete
- **Women's Health Widget** — Floating 🌸 widget on every page with Period Tracker (next period, ovulation, fertile window) and Pregnancy Tracker (weeks pregnant, trimester, due date)
- **Anti-Garbage Validation** — Shared frontend + backend validation rejecting keyboard mash, gibberish consonant runs, and garbage words across names, medicine names, dosages, time slots, and appointment reasons
- **Hourly Email Reminders** — `node-cron` sends HTML reminder emails for confirmed appointments within the next 24 hours; `reminderSent` flag prevents duplicates

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS v4, React Router v7, Axios, `react-markdown` |
| Backend Runtime | Node.js v22 (ESM), Express.js v5 |
| Database | MongoDB + Mongoose v9 |
| AI & RAG | Google Gemini (`@google/generative-ai`), LangChain (`langchain`, `@langchain/core`, `@langchain/textsplitters`, `@langchain/google-genai`, `@langchain/community`) |
| PDF Handling | LangChain PDFLoader (`pdf-parse`) for extraction, PDFKit for generation |
| File Storage | Cloudinary + Multer |
| Auth & Security | JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS |
| Email & Cron | Nodemailer, `node-cron` |

---

## Project Structure

```text
Health-AI/
├── backend/
│   ├── config/
│   │   ├── db.js                       # MongoDB connection
│   │   └── cloudinary.js               # Cloudinary configuration
│   ├── controllers/
│   │   ├── auth.controller.js          # Register, login, email verification, password reset, profile CRUD & deletion
│   │   ├── report.controller.js        # Upload, summarize, list, get, delete, PDF export
│   │   ├── ai.controller.js            # RAG chat + medical term explainer
│   │   └── appointment.controller.js   # Create, list, update status, delete, recurring scheduling
│   ├── middleware/
│   │   ├── auth.middleware.js          # JWT protect + authorizeRoles guard
│   │   ├── error.middleware.js         # Global error handler
│   │   └── upload.middleware.js        # Multer PDF upload (10 MB limit)
│   ├── models/
│   │   ├── User.model.js               # name, email, password, role, dob, gender, specialization, isVerified, reset tokens
│   │   ├── Report.model.js
│   │   ├── ReportChunk.model.js        # Embedded vector chunks for RAG
│   │   └── Appointment.model.js        # doctorName: String (no ObjectId ref), repeatFrequency
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── report.routes.js
│   │   ├── ai.routes.js
│   │   └── appointment.routes.js
│   ├── services/
│   │   ├── ai/gemini.service.js        # Summary + term explanation with model fallback
│   │   ├── pdf/pdf.service.js          # Text extraction + Cloudinary upload
│   │   ├── rag/rag.service.js          # Chunking, embedding, cosine similarity, RAG Q&A
│   │   └── notifications/
│   │       ├── email.service.js        # Verification & password reset emails
│   │       └── reminder.cron.js        # Hourly appointment reminder scheduler
│   ├── utils/
│   │   ├── ApiError.js
│   │   └── validation.js               # Name, time slot, and reason validation
│   ├── .npmrc                          # legacy-peer-deps=true (required for LangChain)
│   ├── app.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── BrandMark.jsx
│   │   │   ├── Navbar.jsx              # Role-aware nav; patient gets Medicines + AI Chat, doctor does not
│   │   │   ├── PasswordInput.jsx       # Show/hide password toggle
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── WomensHealthWidget.jsx  # Floating period + pregnancy tracker
│   │   ├── context/
│   │   │   ├── AuthContext.jsx         # AuthProvider + AuthContext (named export)
│   │   │   └── useAuth.js              # useAuth hook (separate file for Vite HMR compatibility)
│   │   ├── lib/
│   │   │   └── api.js                  # Axios client with JWT interceptor
│   │   ├── pages/
│   │   │   ├── Login.jsx               # Login + forgot password flow
│   │   │   ├── Register.jsx            # Registration with email verification flow
│   │   │   ├── VerifyEmail.jsx         # Token verification + resend option
│   │   │   ├── ResetPassword.jsx       # Set new password via token
│   │   │   ├── Dashboard.jsx           # My Reports with stats + delete
│   │   │   ├── Upload.jsx              # Drag-and-drop PDF uploader
│   │   │   ├── ReportDetail.jsx        # AI summary view + View Report PDF button
│   │   │   ├── Chat.jsx                # RAG chatbot + term explainer
│   │   │   ├── Appointments.jsx        # Sticky-note grid + booking modal + recurring
│   │   │   ├── Medicines.jsx           # Medicine tracker (localStorage, patient only)
│   │   │   └── Profile.jsx             # Profile view/edit + logout + delete account
│   │   ├── utils/
│   │   │   └── validation.js           # Client-side name, medicine, dosage, time & reason validation
│   │   ├── App.jsx
│   │   ├── index.css                   # Tailwind + CSS variables (#FBEAD6 / #E5BCA9 / #6B7556 palette)
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js                  # Proxies /api → http://localhost:5000 (dev only)
│   └── package.json
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js v18+
- MongoDB (local or Atlas)
- Google Gemini API key — [Get one here](https://aistudio.google.com/app/apikey)
- Cloudinary account — [Sign up here](https://cloudinary.com)
- SMTP credentials (Gmail App Password, Mailtrap, etc.)

### Backend Setup

```bash
cd backend
npm install
```

> The `.npmrc` file sets `legacy-peer-deps=true` automatically to resolve LangChain peer dependency conflicts.

Create a `.env` file inside `backend/`:

```env
PORT=5000
CLIENT_URL=http://localhost:5173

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

```bash
npm run dev   # Development with auto-reload
npm start     # Production
```

Backend runs at `http://localhost:5000`.

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and proxies `/api/*` to `http://localhost:5000` in development.

```bash
npm run build   # Production bundle
npm run lint    # Run oxlint
```

---

## Deployment Notes

### Frontend (Vercel) + Backend (Render/Railway) — Separate Domains

The Vite `/api` proxy only works in development. In production the frontend and backend are on different domains, so direct `fetch` calls (like PDF streaming) must use the full backend URL.

**1. Add `VITE_API_URL` to your Vercel frontend environment variables:**

```env
VITE_API_URL=https://your-backend-url.onrender.com
```

This is used by `ReportDetail.jsx` for the PDF `fetch` call:
```js
const base = import.meta.env.VITE_API_URL || '';
fetch(`${base}/api/reports/${id}/pdf-url`, ...);
```

> `api.js` (Axios) continues to use `/api` as the baseURL — this works because Vercel rewrites/proxies `/api/*` to the backend. Only the raw `fetch` for PDF streaming needs the explicit URL.

**2. Set `CLIENT_URL` on your backend to your Vercel frontend URL:**

```env
CLIENT_URL=https://your-frontend.vercel.app
```

> ⚠️ If `CLIENT_URL` is left as `http://localhost:5173` on the deployed backend, all verification and password reset emails will contain `localhost` links. Clicking them shows a 404 page instead of the app. Always update this to your live frontend URL before deploying.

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
| POST | `/api/auth/register` | — | Register and send verification email |
| POST | `/api/auth/login` | — | Login (requires verified email); returns JWT |
| GET | `/api/auth/verify-email/:token` | — | Verify email address |
| POST | `/api/auth/resend-verification` | — | Resend verification email |
| POST | `/api/auth/forgot-password` | — | Send password reset email |
| POST | `/api/auth/reset-password/:token` | — | Reset password using token |
| GET | `/api/auth/me` | ✅ | Get logged-in user profile |
| PATCH | `/api/auth/profile` | ✅ | Update name, DOB, gender, specialization |
| DELETE | `/api/auth/profile` | ✅ | Delete account and all associated data |
| GET | `/api/auth/doctors` | ✅ | List all doctors |

> All protected routes require: `Authorization: Bearer <token>`

**Register body:**
```json
{
  "name": "Riya Sharma",
  "email": "riya@example.com",
  "password": "password123",
  "role": "patient",
  "dob": "1998-05-14",
  "gender": "female"
}
```

For doctors, add `"specialization"`:
```json
{
  "name": "Dr. Arjun Mehta",
  "email": "arjun@example.com",
  "password": "password123",
  "role": "doctor",
  "specialization": "Hematology",
  "gender": "male"
}
```

---

### Reports

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/reports/upload` | patient, doctor | Upload PDF, generate AI summary + RAG index |
| POST | `/api/reports/:id/summarize` | patient, doctor | Retry AI summary + RAG indexing |
| GET | `/api/reports` | patient, doctor | List all reports for the logged-in user |
| GET | `/api/reports/:id` | patient, doctor | Get single report with full AI summary |
| GET | `/api/reports/:id/pdf-url` | patient, doctor | Stream a formatted A4 PDF of the AI summary |
| DELETE | `/api/reports/:id` | patient, doctor | Delete report and its RAG chunks |

**Upload** — `multipart/form-data` fields:
- `reportPdf` — PDF file (required, text-based only)
- `title` — Report title (optional, defaults to filename)

> If Gemini is busy, `summaryStatus`/`ragStatus` return `"pending"`. Use `POST /api/reports/:id/summarize` to retry.

---

### AI (Patient Only)

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/ai/chat` | Ask a question grounded in your uploaded reports |
| POST | `/api/ai/explain-term` | Get a plain-English explanation of a medical term |

**Chat body:** `{ "question": "What were my cholesterol levels?" }`

**Explain term body:** `{ "term": "Microcytic hypochromic", "context": "..." }`

---

### Appointments

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/appointments` | patient, doctor | Create an appointment |
| GET | `/api/appointments` | patient, doctor | List appointments filtered by role |
| PATCH | `/api/appointments/:id/status` | patient, doctor | Update status |
| DELETE | `/api/appointments/:id` | patient, doctor | Delete an appointment |

**Patient booking body:**
```json
{
  "doctorName": "Dr. Arjun Mehta",
  "appointmentDate": "2026-12-10",
  "timeSlot": "10:30 AM",
  "reason": "Follow-up for anemia treatment",
  "repeatFrequency": "none"
}
```

**Doctor booking body:**
```json
{
  "patientName": "Riya Sharma",
  "doctorName": "Dr. Arjun Mehta",
  "appointmentDate": "2026-12-10",
  "timeSlot": "10:30 AM",
  "reason": "Post-op check-up",
  "repeatFrequency": "weekly"
}
```

`repeatFrequency` options: `none` | `daily` | `weekly` | `monthly` — automatically creates the next appointment when the current one is marked `completed`.

**Status flow:** `pending` → `confirmed` → `completed` / `cancelled`

---

## How the RAG Pipeline Works

1. **Ingest** — Extracted text split into overlapping chunks (800 chars, 150 overlap) via `RecursiveCharacterTextSplitter`
2. **Embed** — Each chunk embedded with `gemini-embedding-001` and stored in MongoDB (`ReportChunk`)
3. **Retrieve** — Question embedded; cosine similarity computed in-memory against all patient chunks
4. **Generate** — Top 5 chunks injected into Gemini prompt with strict grounding instructions
5. **Cite** — Response includes source report titles, dates, and similarity scores
6. **Fallback** — Automatically retries across Gemini models on 429/503 errors

---

## Role Differences

| Feature | Patient | Doctor |
|---|---|---|
| Upload & View Reports | ✅ | ✅ |
| AI Chat & Term Explainer | ✅ | ❌ |
| Appointments | ✅ | ✅ |
| Medicine Tracker | ✅ | ❌ |
| Profile & Account Deletion | ✅ | ✅ |

---

## Error Handling

All errors return:

```json
{
  "success": false,
  "message": "Error description",
  "stack": "..."
}
```

> `stack` only included when `NODE_ENV=development`

| Status | Meaning |
|---|---|
| 400 | Bad request / validation error |
| 401 | Missing or invalid JWT |
| 403 | Insufficient role or unverified email |
| 404 | Resource not found |
| 500 | Internal server error |
