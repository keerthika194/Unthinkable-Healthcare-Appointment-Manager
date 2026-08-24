const bcrypt = require('bcryptjs');
const { db } = require('../config/database');
const { sendLeaveNotification, sendCancellationEmail } = require('../services/emailService');

exports.createDoctor = async (req, res) => {
  const { name, email, password, specialisation, working_hours_start, working_hours_end, slot_duration_mins, bio, experience_years, consultation_fee } = req.body;
  try {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) return res.status(409).json({ success: false, message: 'Email already exists' });

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const transaction = db.transaction(() => {
      const userResult = db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'doctor')").run(name, email, password_hash);
      const userId = userResult.lastInsertRowid;
      
      const docResult = db.prepare(`
        INSERT INTO doctor_profiles (user_id, specialisation, working_hours_start, working_hours_end, slot_duration_mins, bio, experience_years, consultation_fee)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(userId, specialisation, working_hours_start || '09:00', working_hours_end || '17:00', slot_duration_mins || 30, bio, experience_years || 0, consultation_fee || 0);
      
      return { userId, doctorId: docResult.lastInsertRowid };
    });

    const ids = transaction();
    res.status(201).json({ success: true, message: 'Doctor created', data: ids });
  } catch (error) {
    console.error('Error creating doctor:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.updateDoctor = async (req, res) => {
  const { id } = req.params; // doctor_profile id
  const { specialisation, working_hours_start, working_hours_end, slot_duration_mins, bio, experience_years, consultation_fee } = req.body;
  try {
    db.prepare(`
      UPDATE doctor_profiles 
      SET specialisation=?, working_hours_start=?, working_hours_end=?, slot_duration_mins=?, bio=?, experience_years=?, consultation_fee=?
      WHERE id = ?
    `).run(specialisation, working_hours_start, working_hours_end, slot_duration_mins, bio, experience_years, consultation_fee, id);
    
    res.json({ success: true, message: 'Doctor updated' });
  } catch (error) {
    console.error('Error updating doctor:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.listDoctors = async (req, res) => {
  try {
    const doctors = db.prepare(`
      SELECT dp.*, u.name, u.email 
      FROM doctor_profiles dp
      JOIN users u ON dp.user_id = u.id
    `).all();
    res.json({ success: true, data: doctors });
  } catch (error) {
    console.error('Error listing doctors:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.addLeave = async (req, res) => {
  const { id } = req.params; // doctor profile id
  const { leave_date, reason } = req.body;
  try {
    db.prepare('INSERT INTO leave_days (doctor_id, leave_date, reason) VALUES (?, ?, ?)').run(id, leave_date, reason);

    const appointments = db.prepare(`
      SELECT a.*, p.name as patient_name, p.email as patient_email, d.name as doctor_name, d.email as doctor_email
      FROM appointments a
      JOIN users p ON a.patient_id = p.id
      JOIN doctor_profiles dp ON a.doctor_id = dp.id
      JOIN users d ON dp.user_id = d.id
      WHERE a.doctor_id = ? AND a.appointment_date = ? AND a.status = 'confirmed'
    `).all(id, leave_date);

    for (const appt of appointments) {
      db.prepare("UPDATE appointments SET status = 'cancelled' WHERE id = ?").run(appt.id);
      
      const pUser = { id: appt.patient_id, name: appt.patient_name, email: appt.patient_email };
      
      // Async
      sendLeaveNotification(pUser, appt.doctor_name, leave_date, appt.slot_time).catch(console.error);
    }

    res.status(201).json({
      success: true,
      message: `Leave added. ${appointments.length} patient(s) have been notified.`,
      data: { affected_appointments: appointments.length }
    });
  } catch (error) {
    console.error('Error adding leave:', error);
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ success: false, message: 'Leave already exists for this date' });
    }
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.deleteLeave = async (req, res) => {
  const { leaveId } = req.params;
  try {
    db.prepare('DELETE FROM leave_days WHERE id = ?').run(leaveId);
    res.json({ success: true, message: 'Leave removed' });
  } catch (error) {
    console.error('Error removing leave:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.getStats = async (req, res) => {
  try {
    const totalPatients = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'patient'").get().count;
    const totalDoctors = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'doctor'").get().count;
    const today = new Date().toISOString().split('T')[0];
    const aptsToday = db.prepare("SELECT COUNT(*) as count FROM appointments WHERE appointment_date = ?").get(today).count;
    
    const thisMonth = today.substring(0, 7) + '%';
    const aptsMonth = db.prepare("SELECT COUNT(*) as count FROM appointments WHERE appointment_date LIKE ?").get(thisMonth).count;
    
    res.json({ success: true, data: { totalPatients, totalDoctors, aptsToday, aptsMonth } });
  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.getAllAppointments = async (req, res) => {
  try {
    const appointments = db.prepare(`
      SELECT a.*, p.name as patient_name, d.name as doctor_name
      FROM appointments a
      JOIN users p ON a.patient_id = p.id
      JOIN doctor_profiles dp ON a.doctor_id = dp.id
      JOIN users d ON dp.user_id = d.id
      ORDER BY a.appointment_date DESC, a.slot_time DESC
    `).all();
    res.json({ success: true, data: appointments });
  } catch (error) {
    console.error('Error getting all appointments:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};
