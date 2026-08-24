const Database = require('better-sqlite3');
const path = require('path');
const env = require('./env');

const dbPath = env.DB_PATH || path.join(__dirname, '../../database.sqlite');
const db = new Database(dbPath);

// Enable WAL mode for concurrency
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('patient','doctor','admin')),
      google_refresh_token TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS doctor_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      specialisation TEXT NOT NULL,
      working_hours_start TEXT NOT NULL DEFAULT '09:00',
      working_hours_end TEXT NOT NULL DEFAULT '17:00',
      slot_duration_mins INTEGER NOT NULL DEFAULT 30,
      bio TEXT,
      experience_years INTEGER DEFAULT 0,
      consultation_fee INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS leave_days (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      doctor_id INTEGER NOT NULL REFERENCES doctor_profiles(id) ON DELETE CASCADE,
      leave_date TEXT NOT NULL,
      reason TEXT,
      UNIQUE(doctor_id, leave_date)
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER NOT NULL REFERENCES users(id),
      doctor_id INTEGER NOT NULL REFERENCES doctor_profiles(id),
      appointment_date TEXT NOT NULL,
      slot_time TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed','cancelled','completed','no_show')),
      symptoms TEXT,
      pre_visit_summary TEXT,
      post_visit_notes TEXT,
      post_visit_summary TEXT,
      prescription TEXT,
      patient_cal_event_id TEXT,
      doctor_cal_event_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(doctor_id, appointment_date, slot_time)
    );

    CREATE TABLE IF NOT EXISTS slot_holds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      doctor_id INTEGER NOT NULL REFERENCES doctor_profiles(id),
      appointment_date TEXT NOT NULL,
      slot_time TEXT NOT NULL,
      held_by INTEGER NOT NULL REFERENCES users(id),
      expires_at DATETIME NOT NULL,
      UNIQUE(doctor_id, appointment_date, slot_time)
    );

    CREATE TABLE IF NOT EXISTS medication_reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_id INTEGER NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
      patient_id INTEGER NOT NULL REFERENCES users(id),
      medication_name TEXT NOT NULL,
      frequency TEXT NOT NULL,
      next_reminder_at DATETIME,
      sent_count INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS notifications_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      recipient_id INTEGER REFERENCES users(id),
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('sent','failed','retrying','pending')),
      subject TEXT,
      payload TEXT,
      retries INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_attempted_at DATETIME
    );
  `);
}

module.exports = {
  db,
  initSchema
};
