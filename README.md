# HealthBook — Healthcare Appointment & Follow-up Manager

A full-stack healthcare appointment platform with separate portals for **patients**, **doctors**, and **admins**. Features AI-powered pre- and post-visit summaries, real-time slot management with double-booking prevention, email notifications, Google Calendar integration, and medication reminders.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, Vanilla CSS |
| Backend | Node.js + Express |
| Database | SQLite (via better-sqlite3) |
| Auth | JWT (role-based: patient / doctor / admin) |
| AI/LLM | Google Gemini 1.5 Flash |
| Email | Nodemailer + Gmail SMTP |
| Calendar | Google Calendar API v3 + OAuth 2.0 |
| Background Jobs | node-cron |

---

## Project Structure

```
healthcare-appointment-manager/
├── backend/
│   ├── src/
│   │   ├── config/         # DB init + schema
│   │   ├── controllers/    # Request handlers
│   │   ├── middleware/     # Auth, error handling
│   │   ├── routes/         # Express route definitions
│   │   └── services/       # LLM, email, calendar, scheduler
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # Shared UI components
│   │   ├── context/        # Auth context
│   │   ├── pages/          # Patient, Doctor, Admin pages
│   │   ├── services/       # Axios API client
│   │   └── utils/          # Date helpers
│   ├── index.html
│   └── package.json
├── README.md
└── SYSTEM_DESIGN.md
```

---

## Setup Guide

### Prerequisites

- Node.js 18+
- npm 9+
- A Gmail account (for email notifications)
- Google Cloud project (for Gemini AI + Calendar API)

---

### 1. Clone & Install

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

---

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in the `backend/` directory and fill in your values:

```bash
cd backend
copy .env.example .env
```

Edit `backend/.env`:

```env
PORT=5000
FRONTEND_URL=http://localhost:5173

JWT_SECRET=your_super_secret_jwt_key_at_least_32_chars
JWT_EXPIRES_IN=7d

DB_PATH=./database.sqlite

# Google Gemini AI — https://aistudio.google.com/app/apikey
GEMINI_API_KEY=your_gemini_api_key_here

# Gmail SMTP — see Gmail App Password section below
GMAIL_USER=your_gmail@gmail.com
GMAIL_APP_PASSWORD=xxxx_xxxx_xxxx_xxxx

# Google OAuth — see Google Calendar section below
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/calendar/callback

APP_NAME=HealthBook
APP_URL=http://localhost:5173
```

---

### 3. Gmail App Password Setup

To send emails via Gmail SMTP:

1. Go to your [Google Account](https://myaccount.google.com/)
2. Navigate to **Security → 2-Step Verification** (must be enabled)
3. Navigate to **Security → App passwords**
4. Select app: **Mail**, device: **Other (custom name)** → "HealthBook"
5. Copy the 16-character app password → paste as `GMAIL_APP_PASSWORD`

---

### 4. Google Gemini API Key

1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Click **Create API Key**
3. Copy the key → paste as `GEMINI_API_KEY`

---

### 5. Google Calendar API Setup (OAuth 2.0)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or select existing)
3. Navigate to **APIs & Services → Library**
4. Search and enable **Google Calendar API**
5. Navigate to **APIs & Services → Credentials**
6. Click **Create Credentials → OAuth 2.0 Client ID**
7. Application type: **Web application**
8. Add Authorized redirect URI: `http://localhost:5000/api/auth/calendar/callback`
9. Copy **Client ID** and **Client Secret** → paste into `.env`

**To connect a user's Google Calendar:**  
After logging in, visit: `http://localhost:5000/api/auth/calendar/connect`  
Complete the OAuth consent flow. The refresh token is stored in the database.

---

### 6. Run the Application

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# Server runs on http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# App opens at http://localhost:5173
```

---

### 7. Default Admin Account

On first startup, a default admin account is seeded:

| Field | Value |
|---|---|
| Email | admin@healthcare.com |
| Password | Admin@123 |
| Role | admin |

**Change this password immediately in production!**

---

## API Documentation

### Base URL
```
http://localhost:5000/api
```

### Authentication

All protected endpoints require a JWT in the `Authorization` header:
```
Authorization: Bearer <token>
```

---

### Auth Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | No | Register a patient |
| POST | `/auth/login` | No | Login (all roles) |
| GET | `/auth/profile` | Yes | Get current user profile |
| GET | `/auth/calendar/connect` | Yes | Start Google Calendar OAuth |
| GET | `/auth/calendar/callback` | No | OAuth callback (handled by Google) |

**POST /auth/register**
```json
Request:
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "SecurePass123",
  "role": "patient"
}

Response 201:
{
  "success": true,
  "data": { "token": "eyJ...", "user": { "id": 1, "name": "Jane Doe", "email": "...", "role": "patient" } },
  "message": "Registration successful"
}
```

**POST /auth/login**
```json
Request:
{
  "email": "jane@example.com",
  "password": "SecurePass123"
}

Response 200:
{
  "success": true,
  "data": { "token": "eyJ...", "user": { ... } }
}
```

---

### Doctor Endpoints (Public)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/doctors` | No | Search doctors |
| GET | `/doctors/:id` | No | Get doctor profile |
| GET | `/doctors/:id/slots` | No | Get available slots for a date |

**GET /doctors?specialisation=Cardiology&name=John**
```json
Response 200:
{
  "success": true,
  "data": [
    {
      "id": 1,
      "user_id": 2,
      "name": "Dr. John Smith",
      "email": "john@clinic.com",
      "specialisation": "Cardiology",
      "working_hours_start": "09:00",
      "working_hours_end": "17:00",
      "slot_duration_mins": 30,
      "experience_years": 10,
      "consultation_fee": 500,
      "bio": "..."
    }
  ]
}
```

**GET /doctors/:id/slots?date=2024-03-15**
```json
Response 200:
{
  "success": true,
  "data": {
    "available": true,
    "slots": ["09:00", "09:30", "10:00", "11:00"],
    "bookedSlots": ["10:30"],
    "heldSlots": ["11:30"]
  }
}
```

---

### Appointment Endpoints (Patient)

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| POST | `/appointments/hold` | Yes | patient | Hold a slot (5 min) |
| POST | `/appointments` | Yes | patient | Confirm booking |
| GET | `/appointments` | Yes | patient | My appointments |
| GET | `/appointments/:id` | Yes | patient | Appointment detail |
| PUT | `/appointments/:id/cancel` | Yes | patient | Cancel appointment |

**POST /appointments/hold**
```json
Request:
{
  "doctor_id": 1,
  "date": "2024-03-15",
  "slot_time": "09:00"
}

Response 200:
{
  "success": true,
  "data": {
    "hold_id": 42,
    "expires_at": "2024-03-10T14:35:00Z"
  },
  "message": "Slot held for 5 minutes"
}

Response 409 (slot taken):
{
  "success": false,
  "message": "Slot already held by another user"
}
```

**POST /appointments (confirm booking)**
```json
Request:
{
  "hold_id": 42,
  "symptoms": "I have been experiencing chest pain and shortness of breath for the past 3 days..."
}

Response 201:
{
  "success": true,
  "data": {
    "id": 5,
    "appointment_date": "2024-03-15",
    "slot_time": "09:00",
    "status": "confirmed",
    "pre_visit_summary": {
      "urgency": "High",
      "chief_complaint": "Chest pain and shortness of breath",
      "suggested_questions": [
        "When exactly does the chest pain occur?",
        "Do you have a history of heart conditions?",
        "Are you currently on any medications?"
      ]
    }
  }
}
```

---

### Doctor Portal Endpoints

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| GET | `/doctor/appointments` | Yes | doctor | My appointments |
| PUT | `/doctor/profile` | Yes | doctor | Update my profile |
| POST | `/appointments/:id/notes` | Yes | doctor | Submit post-visit notes |
| GET | `/appointments/:id/notes` | Yes | doctor | Get appointment notes |

**POST /appointments/:id/notes**
```json
Request:
{
  "notes": "Patient presents with chest pain. ECG shows normal sinus rhythm. Likely musculoskeletal. Prescribed Ibuprofen.",
  "prescription": [
    {
      "name": "Ibuprofen",
      "dose": "400mg",
      "frequency": "twice daily",
      "instructions": "Take with food"
    }
  ]
}

Response 200:
{
  "success": true,
  "data": {
    "post_visit_summary": {
      "summary": "Your doctor examined you for chest pain. The ECG results were normal...",
      "medication_schedule": [
        { "name": "Ibuprofen", "dose": "400mg", "frequency": "twice daily", "instructions": "Take with food" }
      ],
      "follow_up_steps": [
        "Return if chest pain worsens",
        "Avoid strenuous activity for 3 days"
      ]
    }
  }
}
```

---

### Admin Endpoints

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| POST | `/admin/doctors` | Yes | admin | Create a doctor account |
| PUT | `/admin/doctors/:id` | Yes | admin | Update doctor profile |
| GET | `/admin/doctors` | Yes | admin | List all doctors |
| GET | `/admin/stats` | Yes | admin | Dashboard statistics |
| GET | `/admin/appointments` | Yes | admin | All appointments |
| POST | `/admin/doctors/:id/leave` | Yes | admin | Mark doctor on leave |
| DELETE | `/admin/leave/:leaveId` | Yes | admin | Remove leave day |

**POST /admin/doctors**
```json
Request:
{
  "name": "Dr. Sarah Johnson",
  "email": "sarah@clinic.com",
  "password": "DoctorPass123",
  "specialisation": "Neurology",
  "working_hours_start": "09:00",
  "working_hours_end": "17:00",
  "slot_duration_mins": 30,
  "bio": "15 years experience in neurology...",
  "experience_years": 15,
  "consultation_fee": 800
}
```

**POST /admin/doctors/:id/leave**
```json
Request:
{
  "leave_date": "2024-03-20",
  "reason": "Medical conference"
}

Response 200:
{
  "success": true,
  "data": {
    "affected_appointments": 3,
    "leave_id": 5
  },
  "message": "Leave added. 3 patients have been notified."
}
```

---

## Database Schema

### Entity Relationship Diagram

```
users (id, name, email, password_hash, role, google_refresh_token)
  │
  ├─ doctor_profiles (user_id → users.id, specialisation, working_hours, slot_duration)
  │     │
  │     └─ leave_days (doctor_id → doctor_profiles.id, leave_date)
  │
  └─ appointments (patient_id → users.id, doctor_id → doctor_profiles.id,
                   date, slot_time, status, symptoms, summaries, prescription)
        │
        ├─ slot_holds (doctor_id, date, slot_time, held_by, expires_at)
        │
        └─ medication_reminders (appointment_id, patient_id, medication, frequency)
              
notifications_log (type, recipient_id, status, retries, payload)
```

---

## LLM Prompts

### Pre-visit Summary (sent to Gemini before appointment)

```
You are a medical assistant AI. Analyse the following patient symptoms and respond 
ONLY with a valid JSON object (no markdown, no explanation).

Return this exact JSON structure:
{
  "urgency": "Low" | "Medium" | "High",
  "chief_complaint": "brief description of main complaint",
  "suggested_questions": ["question 1", "question 2", "question 3"]
}

Patient symptoms: <SYMPTOMS>
```

**Urgency levels:**
- `Low` — non-urgent, routine (e.g., mild cold, routine checkup)
- `Medium` — should be seen within 24–48 hours (e.g., fever, persistent pain)
- `High` — urgent, requires immediate attention (e.g., chest pain, difficulty breathing)

**Fallback (if LLM fails):**
```json
{
  "urgency": "Medium",
  "chief_complaint": "Unable to process symptoms at this time",
  "suggested_questions": [
    "What are your main symptoms?",
    "When did the symptoms start?",
    "Do you have any existing medical conditions?"
  ]
}
```

---

### Post-visit Summary (sent to Gemini after doctor submits notes)

```
You are a medical communication specialist. Convert the following clinical notes 
into a patient-friendly summary. Respond ONLY with a valid JSON object 
(no markdown, no explanation).

Return this exact JSON structure:
{
  "summary": "plain language explanation of visit and diagnosis",
  "medication_schedule": [
    {"name": "...", "dose": "...", "frequency": "...", "instructions": "..."}
  ],
  "follow_up_steps": ["step 1", "step 2", "step 3"]
}

Clinical notes: <NOTES>
```

**Fallback (if LLM fails):**
```json
{
  "summary": "Please contact your doctor for your visit summary.",
  "medication_schedule": [],
  "follow_up_steps": ["Contact your doctor for post-visit instructions"]
}
```

---

## Google Calendar Setup

1. Create a Google Cloud project at [console.cloud.google.com](https://console.cloud.google.com/)
2. Enable the **Google Calendar API**
3. Create **OAuth 2.0 Credentials** (Web Application type)
4. Set redirect URI: `http://localhost:5000/api/auth/calendar/callback`
5. For production, also add your production URL as an authorized redirect URI
6. Add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` to `.env`

**Connecting a user's calendar:**
- After login, the user visits `/api/auth/calendar/connect`
- Completes Google OAuth consent (allows read/write access to Calendar)
- Refresh token is stored in the `users` table
- Future bookings automatically create calendar events for that user

**OAuth Scopes used:**
```
https://www.googleapis.com/auth/calendar.events
```

---

## Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `PORT` | No (default: 5000) | Backend server port |
| `FRONTEND_URL` | Yes | Frontend URL for CORS |
| `JWT_SECRET` | Yes | JWT signing secret (min 32 chars) |
| `JWT_EXPIRES_IN` | No (default: 7d) | JWT expiry duration |
| `DB_PATH` | No (default: ./database.sqlite) | SQLite file path |
| `GEMINI_API_KEY` | Yes | Google Gemini API key |
| `GMAIL_USER` | Yes | Gmail address for sending emails |
| `GMAIL_APP_PASSWORD` | Yes | Gmail app-specific password |
| `GOOGLE_CLIENT_ID` | Yes | OAuth 2.0 Client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | OAuth 2.0 Client Secret |
| `GOOGLE_REDIRECT_URI` | Yes | OAuth callback URL |
| `APP_NAME` | No (default: HealthBook) | Application display name |
| `APP_URL` | No | Frontend URL for email links |

---

## Deployment

### Deploy Backend on Render

1. Push code to GitHub (exclude `.env`, `database.sqlite`, `node_modules`)
2. Create a new **Web Service** on [render.com](https://render.com)
3. Build command: `npm install`
4. Start command: `node src/index.js`
5. Add all environment variables in Render's dashboard
6. Set `FRONTEND_URL` to your Vercel frontend URL

### Deploy Frontend on Vercel

1. Create a new project on [vercel.com](https://vercel.com)
2. Root directory: `frontend`
3. Framework preset: Vite
4. Add environment variable: `VITE_API_URL=https://your-render-backend.onrender.com`
5. Update `frontend/src/services/api.js` to use `import.meta.env.VITE_API_URL` as base URL

---

## Running Tests

```bash
# Backend health check
curl http://localhost:5000/api/health

# Test double-booking (run two simultaneous holds)
curl -X POST http://localhost:5000/api/appointments/hold \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"doctor_id": 1, "date": "2024-03-20", "slot_time": "09:00"}'
```

---

## Contributing

This project follows standard Git workflow:
- `main` branch — production-ready code
- All features developed and tested before merge
- No `node_modules`, `.env`, or build artifacts committed

---

## License

MIT
