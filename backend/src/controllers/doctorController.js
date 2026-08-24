const { db } = require('../config/database');

exports.searchDoctors = async (req, res) => {
  const { specialisation, name } = req.query;
  try {
    let query = `
      SELECT dp.*, u.name, u.email 
      FROM doctor_profiles dp
      JOIN users u ON dp.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    
    if (specialisation) {
      query += ` AND dp.specialisation LIKE ?`;
      params.push(`%${specialisation}%`);
    }
    if (name) {
      query += ` AND u.name LIKE ?`;
      params.push(`%${name}%`);
    }
    
    const doctors = db.prepare(query).all(...params);
    res.json({ success: true, data: doctors });
  } catch (error) {
    console.error('Error searching doctors:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

function generateTimeSlots(start, end, duration) {
  const slots = [];
  let [h, m] = start.split(':').map(Number);
  let [endH, endM] = end.split(':').map(Number);
  
  let currentMins = h * 60 + m;
  const endMins = endH * 60 + endM;
  
  while (currentMins + duration <= endMins) {
    const sh = Math.floor(currentMins / 60).toString().padStart(2, '0');
    const sm = (currentMins % 60).toString().padStart(2, '0');
    slots.push(`${sh}:${sm}`);
    currentMins += duration;
  }
  return slots;
}

exports.getDoctorSlots = async (req, res) => {
  const { id } = req.params; // doctor_profile id
  const { date } = req.query; // YYYY-MM-DD
  
  if (!date) return res.status(400).json({ success: false, message: 'Date is required' });

  try {
    const doctor = db.prepare('SELECT * FROM doctor_profiles WHERE id = ?').get(id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const leave = db.prepare('SELECT reason FROM leave_days WHERE doctor_id = ? AND leave_date = ?').get(id, date);
    if (leave) {
      return res.json({ success: true, data: { available: false, reason: leave.reason || 'Doctor on leave' } });
    }

    const allSlots = generateTimeSlots(doctor.working_hours_start, doctor.working_hours_end, doctor.slot_duration_mins);
    
    const bookedSlots = db.prepare(`SELECT slot_time FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND status = 'confirmed'`).all(id, date).map(row => row.slot_time);
    const heldSlots = db.prepare(`SELECT slot_time FROM slot_holds WHERE doctor_id = ? AND appointment_date = ? AND expires_at > datetime('now')`).all(id, date).map(row => row.slot_time);

    const unavailable = new Set([...bookedSlots, ...heldSlots]);
    const availableSlots = allSlots.filter(slot => !unavailable.has(slot));

    res.json({ success: true, data: { available: true, slots: availableSlots } });
  } catch (error) {
    console.error('Error getting slots:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.getDoctorProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const doctor = db.prepare(`
      SELECT dp.*, u.name, u.email 
      FROM doctor_profiles dp
      JOIN users u ON dp.user_id = u.id
      WHERE dp.id = ?
    `).get(id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });
    res.json({ success: true, data: doctor });
  } catch (error) {
    console.error('Error getting doctor profile:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.getMyAppointments = async (req, res) => {
  try {
    const doctor = db.prepare('SELECT id FROM doctor_profiles WHERE user_id = ?').get(req.user.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor profile not found' });

    const appointments = db.prepare(`
      SELECT a.*, p.name as patient_name 
      FROM appointments a
      JOIN users p ON a.patient_id = p.id
      WHERE a.doctor_id = ?
      ORDER BY a.appointment_date DESC, a.slot_time DESC
    `).all(doctor.id);

    res.json({ success: true, data: appointments });
  } catch (error) {
    console.error('Error getting my appointments:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.updateMyProfile = async (req, res) => {
  const { specialisation, working_hours_start, working_hours_end, slot_duration_mins, bio, consultation_fee } = req.body;
  try {
    db.prepare(`
      UPDATE doctor_profiles 
      SET specialisation=COALESCE(?, specialisation), 
          working_hours_start=COALESCE(?, working_hours_start), 
          working_hours_end=COALESCE(?, working_hours_end), 
          slot_duration_mins=COALESCE(?, slot_duration_mins), 
          bio=COALESCE(?, bio), 
          consultation_fee=COALESCE(?, consultation_fee)
      WHERE user_id = ?
    `).run(specialisation, working_hours_start, working_hours_end, slot_duration_mins, bio, consultation_fee, req.user.id);
    
    res.json({ success: true, message: 'Profile updated' });
  } catch (error) {
    console.error('Error updating my profile:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};
