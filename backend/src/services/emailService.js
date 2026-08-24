const nodemailer = require('nodemailer');
const env = require('../config/env');
const { db } = require('../config/database');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: env.GMAIL_USER,
    pass: env.GMAIL_APP_PASSWORD,
  },
});

/**
 * Helper to log email intent and execute sending
 */
async function sendAndLogEmail(type, recipientId, to, subject, html) {
  let logId;
  try {
    const stmt = db.prepare('INSERT INTO notifications_log (type, recipient_id, status, subject, payload) VALUES (?, ?, ?, ?, ?)');
    const info = stmt.run(type, recipientId, 'pending', subject, html);
    logId = info.lastInsertRowid;

    if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD || env.GMAIL_USER === 'your_gmail@gmail.com') {
      console.warn('Email credentials not configured. Skipping send.');
      db.prepare("UPDATE notifications_log SET status = 'failed' WHERE id = ?").run(logId);
      return;
    }

    await transporter.sendMail({
      from: `"${env.APP_NAME}" <${env.GMAIL_USER}>`,
      to,
      subject,
      html,
    });

    db.prepare("UPDATE notifications_log SET status = 'sent', last_attempted_at = CURRENT_TIMESTAMP WHERE id = ?").run(logId);
  } catch (error) {
    console.error(`Email sending failed for type: ${type}`, error);
    if (logId) {
      db.prepare("UPDATE notifications_log SET status = 'failed', last_attempted_at = CURRENT_TIMESTAMP, retries = retries + 1 WHERE id = ?").run(logId);
    }
  }
}

async function sendBookingConfirmation(patientUser, doctorUser, appointmentDetails) {
  const subject = 'Appointment Confirmation';
  
  const patientHtml = `
    <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; background-color: #f0f7f7; padding: 20px; border-radius: 8px;">
      <h2 style="color: #00796b;">Appointment Confirmed!</h2>
      <p>Hello ${patientUser.name},</p>
      <p>Your appointment with Dr. ${doctorUser.name} has been confirmed.</p>
      <ul>
        <li><strong>Date:</strong> ${appointmentDetails.appointment_date}</li>
        <li><strong>Time:</strong> ${appointmentDetails.slot_time}</li>
      </ul>
      <p>Thank you for using ${env.APP_NAME}.</p>
    </div>
  `;
  
  const doctorHtml = `
    <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; background-color: #f0f7f7; padding: 20px; border-radius: 8px;">
      <h2 style="color: #00796b;">New Appointment Booking</h2>
      <p>Hello Dr. ${doctorUser.name},</p>
      <p>A new appointment has been scheduled with patient ${patientUser.name}.</p>
      <ul>
        <li><strong>Date:</strong> ${appointmentDetails.appointment_date}</li>
        <li><strong>Time:</strong> ${appointmentDetails.slot_time}</li>
      </ul>
    </div>
  `;

  await sendAndLogEmail('booking_confirmation_patient', patientUser.id, patientUser.email, subject, patientHtml);
  await sendAndLogEmail('booking_confirmation_doctor', doctorUser.id, doctorUser.email, subject, doctorHtml);
}

async function sendCancellationEmail(patientUser, doctorUser, appointmentDetails, reason) {
  const subject = 'Appointment Cancelled';
  
  const html = `
    <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; background-color: #ffeaea; padding: 20px; border-radius: 8px;">
      <h2 style="color: #c62828;">Appointment Cancelled</h2>
      <p>The appointment scheduled for <strong>${appointmentDetails.appointment_date}</strong> at <strong>${appointmentDetails.slot_time}</strong> has been cancelled.</p>
      <p><strong>Reason:</strong> ${reason || 'Not provided'}</p>
    </div>
  `;

  await sendAndLogEmail('cancellation_patient', patientUser.id, patientUser.email, subject, html);
  await sendAndLogEmail('cancellation_doctor', doctorUser.id, doctorUser.email, subject, html);
}

async function sendPostVisitSummary(patientUser, summaryData, appointmentDetails) {
  const subject = 'Your Visit Summary';
  
  const medicationList = summaryData.medication_schedule && summaryData.medication_schedule.length 
    ? \`<ul>\${summaryData.medication_schedule.map(m => \`<li><strong>\${m.name}</strong> - \${m.dose} (\${m.frequency}): \${m.instructions}</li>\`).join('')}</ul>\`
    : '<p>No medications prescribed.</p>';
    
  const followUpList = summaryData.follow_up_steps && summaryData.follow_up_steps.length
    ? \`<ul>\${summaryData.follow_up_steps.map(s => \`<li>\${s}</li>\`).join('')}</ul>\`
    : '<p>No specific follow-up steps.</p>';

  const html = `
    <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; background-color: #f0f7f7; padding: 20px; border-radius: 8px;">
      <h2 style="color: #00796b;">Visit Summary</h2>
      <p>Hello ${patientUser.name},</p>
      <p>Here is a summary of your visit on ${appointmentDetails.appointment_date}.</p>
      
      <div style="background: white; padding: 15px; border-radius: 5px; margin-bottom: 15px;">
        <h3 style="color: #004d40; margin-top: 0;">Summary</h3>
        <p>${summaryData.summary}</p>
      </div>

      <div style="background: white; padding: 15px; border-radius: 5px; margin-bottom: 15px;">
        <h3 style="color: #004d40; margin-top: 0;">Medication</h3>
        ${medicationList}
      </div>

      <div style="background: white; padding: 15px; border-radius: 5px;">
        <h3 style="color: #004d40; margin-top: 0;">Follow-up Steps</h3>
        ${followUpList}
      </div>
    </div>
  `;

  await sendAndLogEmail('post_visit_summary', patientUser.id, patientUser.email, subject, html);
}

async function sendMedicationReminder(patientUser, medicationName, frequency) {
  const subject = \`Time for your medication: \${medicationName}\`;
  
  const html = `
    <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; background-color: #e0f2f1; padding: 20px; border-radius: 8px;">
      <h2 style="color: #00695c;">Medication Reminder</h2>
      <p>Hello ${patientUser.name},</p>
      <p>This is a reminder to take your medication:</p>
      <div style="font-size: 18px; font-weight: bold; padding: 15px; background: white; text-align: center; border-radius: 5px;">
        ${medicationName}
      </div>
      <p>Frequency: ${frequency}</p>
      <p>Stay healthy!</p>
    </div>
  `;

  await sendAndLogEmail('medication_reminder', patientUser.id, patientUser.email, subject, html);
}

async function sendLeaveNotification(patientUser, doctorName, appointmentDate, appointmentTime) {
  const subject = \`Important: Appointment Cancelled due to Doctor's Leave\`;
  
  const html = `
    <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; background-color: #fff3e0; padding: 20px; border-radius: 8px;">
      <h2 style="color: #e65100;">Appointment Cancelled</h2>
      <p>Hello ${patientUser.name},</p>
      <p>We regret to inform you that your appointment with Dr. ${doctorName} on <strong>${appointmentDate}</strong> at <strong>${appointmentTime}</strong> has been cancelled because the doctor is on leave.</p>
      <p>Please log in to reschedule your appointment at your earliest convenience.</p>
    </div>
  `;

  await sendAndLogEmail('doctor_leave_cancellation', patientUser.id, patientUser.email, subject, html);
}

module.exports = {
  sendBookingConfirmation,
  sendCancellationEmail,
  sendPostVisitSummary,
  sendMedicationReminder,
  sendLeaveNotification
};
