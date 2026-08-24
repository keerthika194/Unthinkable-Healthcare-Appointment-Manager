# System Design Write-up

## Healthcare Appointment & Follow-up Manager

---

## Overview

HealthBook is a three-portal healthcare appointment system serving patients, doctors, and administrators. It handles real-time slot management, AI-powered clinical summaries, email and calendar notifications, and medication reminders — all while maintaining correctness under concurrent access. This document explains the four critical design decisions that make the system reliable in production.

---

## 1. Double-Booking Prevention

The most sensitive constraint in any appointment system is ensuring that two patients cannot book the same doctor at the same time, even when they submit requests simultaneously.

**The Problem**  
A naive approach — check if a slot is free, then insert — has a classic race condition. Between the check and the insert, another request can pass the same check and also proceed to insert, resulting in two confirmed appointments at the same slot.

**The Solution: Slot Hold + Database Unique Constraint**

The system uses a two-layer defence:

**Layer 1 — Slot Hold (Soft Lock)**  
When a patient selects a time slot, the frontend immediately calls `POST /api/appointments/hold`. The backend attempts to `INSERT` a row into the `slot_holds` table, which has a `UNIQUE(doctor_id, appointment_date, slot_time)` constraint. SQLite processes this atomically.

- If the insert succeeds, the slot is held for that patient for 5 minutes (a TTL stored as `expires_at`).
- If the insert fails with a UNIQUE conflict, another patient already holds that slot — the API returns `409 Conflict`.

This hold is visible to other users: when fetching available slots, the backend filters out both confirmed appointments *and* active (non-expired) slot holds. The patient sees the slot as unavailable.

**Layer 2 — Atomic Commit on Confirmation**  
When the patient confirms the booking (submitting symptoms), the backend:
1. Validates the hold exists, belongs to the current user, and has not expired.
2. Runs a SQLite transaction: `INSERT INTO appointments` + `DELETE FROM slot_holds`.
3. The `appointments` table also has `UNIQUE(doctor_id, appointment_date, slot_time)`, so even if two requests somehow pass hold validation simultaneously, only one INSERT will succeed — the other receives an SQLite UNIQUE constraint error, which the API translates to a 409.

SQLite's Write-Ahead Logging (WAL) mode is enabled to allow concurrent reads without blocking writers, giving the system better throughput while maintaining full ACID guarantees.

**Hold Cleanup**  
A `node-cron` job runs every minute to `DELETE FROM slot_holds WHERE expires_at < datetime('now')`. This releases abandoned slots (e.g., user closed the browser during booking) without requiring any manual intervention.

---

## 2. Doctor Leave Conflict Handling

When an administrator marks a doctor as unavailable on a specific date, the system must proactively handle any patients who already have confirmed bookings on that day.

**The Workflow**

When `POST /api/admin/doctors/:id/leave` is called:

1. The system queries `appointments` for all rows where `doctor_id = :id AND appointment_date = :leave_date AND status = 'confirmed'`.
2. For each affected appointment:
   - Status is updated to `'cancelled'` in a single batched transaction.
   - A `sendLeaveNotification` email is queued for the patient, informing them of the cancellation and the doctor's name, so they can rebook.
   - The associated Google Calendar events (both patient and doctor copies) are deleted via the Calendar API.
3. The leave day is then inserted into `leave_days`. Future slot queries for that date will return `{ available: false, reason: 'Doctor on leave' }`, preventing any new bookings.

**Why Batch First, Notify Second**  
The cancellation happens synchronously in the database before emails are sent. This ensures the system state is always consistent — even if email delivery fails, the appointment is already cancelled. Notifications are fire-and-forget (async) and retried separately via the notification retry mechanism.

---

## 3. Slot Hold Mechanism

The slot hold system is designed to balance user experience against slot availability fairness.

**Hold Lifecycle**
```
Patient selects slot
      │
      ▼
POST /appointments/hold
      │
      ├─ Slot free? ──► INSERT slot_holds (expires +5 min) ──► Return hold_id ──► Patient fills symptom form
      │
      └─ Slot taken? ──► 409 Conflict ──► Patient sees "Slot no longer available"
```

**Hold Duration**  
5 minutes was chosen as a balance: long enough for a patient to fill out the symptom form (which involves typing and possibly thinking), but short enough that a slot isn't locked for too long by an abandoned session.

**Visibility**  
The `GET /api/doctors/:id/slots` endpoint filters out both confirmed appointments AND active slot_holds. This gives real-time slot availability — no polling needed; each time the patient loads the date picker, they see a fresh view.

**Expired Hold Handling**  
If a patient's hold expires (they took too long), the confirmation step (`POST /api/appointments`) will fail validation when checking `expires_at`. The system returns a clear error: "Your slot hold has expired. Please select the slot again." The slot is simultaneously freed for other patients.

---

## 4. Notification Failure Handling

Email and calendar operations are inherently unreliable — SMTP servers go down, OAuth tokens expire, and network timeouts happen. The system handles this without affecting the core appointment booking flow.

**Decoupled Notification Architecture**  
All notifications (email, calendar) are triggered *after* the appointment is committed to the database. They run asynchronously — the API response is sent to the patient immediately after the appointment is saved, without waiting for emails to go out. This keeps booking response times fast and prevents notification failures from blocking the user.

**Persistent Notification Log**  
Every notification attempt is logged to the `notifications_log` table before being sent, with status `'pending'`. On success, status becomes `'sent'`. On failure, status becomes `'failed'` with an incremented retry counter and the error payload stored for debugging.

**Retry Mechanism**  
A `node-cron` job runs every 5 minutes:
```
SELECT * FROM notifications_log WHERE status = 'failed' AND retries < 3
```
For each failed notification, it re-attempts delivery using the stored payload. After 3 failed attempts, the status is set to `'failed_permanent'` and no more retries occur — preventing infinite retry loops.

**LLM Failure Handling**  
AI summary generation (Gemini API calls) is wrapped in try/catch with a 15-second timeout. If the LLM call fails:
- A structured fallback object is stored in the database (indicating "summary unavailable").
- The appointment proceeds normally — no user-facing error.
- The failure is logged to the notifications log for monitoring.
- Doctors can still see the patient's raw symptoms even if the AI summary failed.

**Google Calendar Failures**  
Calendar event creation requires a valid OAuth token. If the user hasn't connected their Google account, or if token refresh fails, the calendar operation is skipped entirely and the failure is logged. The appointment booking is never blocked by calendar errors.

---

## Summary

| Concern | Mechanism | Guarantee |
|---|---|---|
| Double booking | `slot_holds` UNIQUE + `appointments` UNIQUE + WAL | At-most-one booking per slot |
| Leave conflicts | Sync cancel + async notify | DB always consistent |
| Slot fairness | 5-min TTL + cron cleanup | Abandoned holds freed automatically |
| Notification failures | Async queue + 3-retry cron | Eventual delivery, no booking blockage |
| LLM failures | try/catch + fallback object | System never breaks on AI failure |
