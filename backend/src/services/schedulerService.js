const cron = require('node-cron');
const { db } = require('../config/database');
const { sendMedicationReminder } = require('./emailService');
const nodemailer = require('nodemailer');
const env = require('../config/env');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: env.GMAIL_USER,
    pass: env.GMAIL_APP_PASSWORD,
  },
});

function startScheduler() {
  console.log('Starting background jobs...');

  // 1. Clean expired holds - every minute
  cron.schedule('* * * * *', () => {
    try {
      const stmt = db.prepare("DELETE FROM slot_holds WHERE expires_at < datetime('now')");
      const info = stmt.run();
      if (info.changes > 0) {
        console.log(\`Cleaned up \${info.changes} expired slot holds\`);
      }
    } catch (error) {
      console.error('Error cleaning expired holds:', error);
    }
  });

  // 2. Retry failed emails - every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    try {
      if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD) return;

      const logs = db.prepare("SELECT * FROM notifications_log WHERE status = 'failed' AND retries < 3").all();
      
      for (const log of logs) {
        try {
          const recipient = db.prepare("SELECT email FROM users WHERE id = ?").get(log.recipient_id);
          if (recipient) {
            await transporter.sendMail({
              from: \`"\${env.APP_NAME}" <\${env.GMAIL_USER}>\`,
              to: recipient.email,
              subject: log.subject,
              html: log.payload,
            });
            db.prepare("UPDATE notifications_log SET status = 'sent', last_attempted_at = CURRENT_TIMESTAMP WHERE id = ?").run(log.id);
          }
        } catch (err) {
          db.prepare("UPDATE notifications_log SET retries = retries + 1, last_attempted_at = CURRENT_TIMESTAMP WHERE id = ?").run(log.id);
        }
      }
    } catch (error) {
      console.error('Error retrying emails:', error);
    }
  });

  // 3. Medication reminders - every hour
  cron.schedule('0 * * * *', async () => {
    try {
      const reminders = db.prepare("SELECT * FROM medication_reminders WHERE active = 1 AND (next_reminder_at IS NULL OR next_reminder_at <= datetime('now'))").all();
      
      for (const rem of reminders) {
        const patient = db.prepare("SELECT * FROM users WHERE id = ?").get(rem.patient_id);
        if (patient) {
          await sendMedicationReminder(patient, rem.medication_name, rem.frequency);
          
          db.prepare("UPDATE medication_reminders SET sent_count = sent_count + 1, next_reminder_at = datetime('now', '+1 day') WHERE id = ?").run(rem.id);
        }
      }
    } catch (error) {
      console.error('Error sending medication reminders:', error);
    }
  });

  // 4. Appointment reminders - run daily at 8 AM
  cron.schedule('0 8 * * *', async () => {
    try {
      const appointments = db.prepare(\`
        SELECT a.*, p.name as patient_name, p.email as patient_email, d.name as doctor_name, d.email as doctor_email
        FROM appointments a
        JOIN users p ON a.patient_id = p.id
        JOIN doctor_profiles dp ON a.doctor_id = dp.id
        JOIN users d ON dp.user_id = d.id
        WHERE a.appointment_date = date('now', '+1 day') AND a.status = 'confirmed'
      \`).all();

      for (const appt of appointments) {
        const htmlP = \`<p>Reminder: You have an appointment tomorrow at \${appt.slot_time} with Dr. \${appt.doctor_name}.</p>\`;
        db.prepare('INSERT INTO notifications_log (type, recipient_id, status, subject, payload) VALUES (?, ?, ?, ?, ?)')
          .run('reminder_patient', appt.patient_id, 'pending', 'Appointment Reminder', htmlP);

        const htmlD = \`<p>Reminder: You have an appointment tomorrow at \${appt.slot_time} with \${appt.patient_name}.</p>\`;
        db.prepare('INSERT INTO notifications_log (type, recipient_id, status, subject, payload) VALUES (?, ?, ?, ?, ?)')
          .run('reminder_doctor', appt.doctor_id, 'pending', 'Appointment Reminder', htmlD);
      }
      console.log(\`Queued reminders for \${appointments.length} appointments\`);
    } catch (error) {
      console.error('Error scheduling appointment reminders:', error);
    }
  });
}

module.exports = startScheduler;
