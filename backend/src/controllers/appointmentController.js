const { db } = require('../config/database');
const llmService = require('../services/llmService');
const emailService = require('../services/emailService');
const calendarService = require('../services/calendarService');

exports.holdSlot = async (req, res) => {
  const { doctor_id, date, slot_time } = req.body;
  const user_id = req.user.id;

  try {
    db.prepare("DELETE FROM slot_holds WHERE expires_at < datetime('now')").run();

    const info = db.prepare(`
      INSERT INTO slot_holds (doctor_id, appointment_date, slot_time, held_by, expires_at)
      VALUES (?, ?, ?, ?, datetime('now', '+5 minutes'))
    `).run(doctor_id, date, slot_time, user_id);

    const expires_at = db.prepare('SELECT expires_at FROM slot_holds WHERE id = ?').get(info.lastInsertRowid).expires_at;

    res.json({ success: true, data: { hold_id: info.lastInsertRowid, expires_at } });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ success: false, message: 'Slot already held by another user' });
    }
    console.error('Error holding slot:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.confirmBooking = async (req, res) => {
  const { hold_id, symptoms } = req.body;
  const patient_id = req.user.id;

  try {
    const hold = db.prepare("SELECT * FROM slot_holds WHERE id = ? AND held_by = ? AND expires_at > datetime('now')").get(hold_id, patient_id);
    if (!hold) return res.status(400).json({ success: false, message: 'Hold expired or invalid' });

    let appointment_id;

    const transaction = db.transaction(() => {
      const info = db.prepare(`
        INSERT INTO appointments (patient_id, doctor_id, appointment_date, slot_time, symptoms)
        VALUES (?, ?, ?, ?, ?)
      `).run(patient_id, hold.doctor_id, hold.appointment_date, hold.slot_time, symptoms);
      
      db.prepare('DELETE FROM slot_holds WHERE id = ?').run(hold_id);
      return info.lastInsertRowid;
    });

    try {
      appointment_id = transaction();
    } catch (e) {
      if (e.code === 'SQLITE_CONSTRAINT_UNIQUE') {
         return res.status(409).json({ success: false, message: 'Slot already booked' });
      }
      throw e;
    }

    const appt = db.prepare('SELECT * FROM appointments WHERE id = ?').get(appointment_id);

    res.status(201).json({ success: true, message: 'Appointment booked', data: appt });

    llmService.generatePreVisitSummary(symptoms).then(summary => {
      db.prepare('UPDATE appointments SET pre_visit_summary = ? WHERE id = ?').run(JSON.stringify(summary), appointment_id);
    }).catch(console.error);

    const pUser = db.prepare('SELECT * FROM users WHERE id = ?').get(patient_id);
    const dUser = db.prepare('SELECT u.* FROM users u JOIN doctor_profiles dp ON u.id = dp.user_id WHERE dp.id = ?').get(hold.doctor_id);

    emailService.sendBookingConfirmation(pUser, dUser, appt).catch(console.error);

    if (pUser.google_refresh_token) {
       calendarService.createCalendarEvent(pUser.google_refresh_token, {
          summary: \`Appointment with Dr. \${dUser.name}\`,
          description: symptoms,
          startDateTime: \`\${appt.appointment_date}T\${appt.slot_time}:00Z\`,
          endDateTime: \`\${appt.appointment_date}T\${appt.slot_time}:00Z\`,
       }).then(id => {
         if (id) db.prepare('UPDATE appointments SET patient_cal_event_id = ? WHERE id = ?').run(id, appointment_id);
       }).catch(console.error);
    }
    
    if (dUser.google_refresh_token) {
       calendarService.createCalendarEvent(dUser.google_refresh_token, {
          summary: \`Appointment with \${pUser.name}\`,
          description: symptoms,
          startDateTime: \`\${appt.appointment_date}T\${appt.slot_time}:00Z\`,
          endDateTime: \`\${appt.appointment_date}T\${appt.slot_time}:00Z\`,
       }).then(id => {
         if (id) db.prepare('UPDATE appointments SET doctor_cal_event_id = ? WHERE id = ?').run(id, appointment_id);
       }).catch(console.error);
    }
    
  } catch (error) {
    console.error('Error confirming booking:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.cancelAppointment = async (req, res) => {
  const { id } = req.params;
  const user_id = req.user.id;
  try {
    const appt = db.prepare('SELECT * FROM appointments WHERE id = ? AND patient_id = ?').get(id, user_id);
    if (!appt) return res.status(404).json({ success: false, message: 'Appointment not found' });
    if (appt.status !== 'confirmed') return res.status(400).json({ success: false, message: \`Cannot cancel appointment in status: \${appt.status}\` });

    db.prepare("UPDATE appointments SET status = 'cancelled' WHERE id = ?").run(id);

    const pUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user_id);
    const dUser = db.prepare('SELECT u.* FROM users u JOIN doctor_profiles dp ON u.id = dp.user_id WHERE dp.id = ?').get(appt.doctor_id);

    emailService.sendCancellationEmail(pUser, dUser, appt, 'Cancelled by patient').catch(console.error);

    if (pUser.google_refresh_token && appt.patient_cal_event_id) {
       calendarService.deleteCalendarEvent(pUser.google_refresh_token, appt.patient_cal_event_id).catch(console.error);
    }
    if (dUser.google_refresh_token && appt.doctor_cal_event_id) {
       calendarService.deleteCalendarEvent(dUser.google_refresh_token, appt.doctor_cal_event_id).catch(console.error);
    }

    res.json({ success: true, message: 'Appointment cancelled' });
  } catch (error) {
    console.error('Error cancelling appointment:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.getMyAppointments = async (req, res) => {
  try {
    const appointments = db.prepare(\`
      SELECT a.*, d.name as doctor_name 
      FROM appointments a
      JOIN doctor_profiles dp ON a.doctor_id = dp.id
      JOIN users d ON dp.user_id = d.id
      WHERE a.patient_id = ?
      ORDER BY a.appointment_date DESC, a.slot_time DESC
    \`).all(req.user.id);
    res.json({ success: true, data: appointments });
  } catch (error) {
    console.error('Error getting patient appointments:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.getAppointmentDetail = async (req, res) => {
  try {
    const appt = db.prepare('SELECT * FROM appointments WHERE id = ? AND patient_id = ?').get(req.params.id, req.user.id);
    if (!appt) return res.status(404).json({ success: false, message: 'Appointment not found' });
    res.json({ success: true, data: appt });
  } catch (error) {
    console.error('Error getting appointment detail:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};
