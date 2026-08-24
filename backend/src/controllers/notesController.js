const { db } = require('../config/database');
const llmService = require('../services/llmService');
const emailService = require('../services/emailService');

exports.submitNotes = async (req, res) => {
  const { id } = req.params;
  const { notes, prescription } = req.body;
  const doctor_user_id = req.user.id;

  try {
    const docProfile = db.prepare('SELECT id FROM doctor_profiles WHERE user_id = ?').get(doctor_user_id);
    if (!docProfile) return res.status(404).json({ success: false, message: 'Doctor profile not found' });

    const appt = db.prepare('SELECT * FROM appointments WHERE id = ? AND doctor_id = ?').get(id, docProfile.id);
    if (!appt) return res.status(404).json({ success: false, message: 'Appointment not found' });

    db.prepare("UPDATE appointments SET post_visit_notes = ?, prescription = ?, status = 'completed' WHERE id = ?")
      .run(notes, JSON.stringify(prescription), id);

    // Respond immediately — LLM + email run in background
    res.json({ success: true, message: 'Notes submitted successfully' });

    // Run async background tasks after response is sent
    llmService.generatePostVisitSummary(notes)
      .then(summaryData => {
        db.prepare('UPDATE appointments SET post_visit_summary = ? WHERE id = ?').run(JSON.stringify(summaryData), id);

        const pUser = db.prepare('SELECT * FROM users WHERE id = ?').get(appt.patient_id);
        if (pUser) {
          emailService.sendPostVisitSummary(pUser, summaryData, appt).catch(console.error);
        }
      })
      .catch(err => console.error('Post-visit LLM/email error:', err));

    // Create medication reminders for each prescribed drug
    if (Array.isArray(prescription) && prescription.length > 0) {
      const stmt = db.prepare('INSERT INTO medication_reminders (appointment_id, patient_id, medication_name, frequency) VALUES (?, ?, ?, ?)');
      const tx = db.transaction((meds) => {
        for (const m of meds) {
          if (m.name && m.frequency) {
            stmt.run(id, appt.patient_id, m.name, m.frequency);
          }
        }
      });
      tx(prescription);
    }
  } catch (error) {
    console.error('Error submitting notes:', error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Internal Server Error' });
    }
  }
};

exports.getNotes = async (req, res) => {
  const { id } = req.params;
  const doctor_user_id = req.user.id;
  try {
    const docProfile = db.prepare('SELECT id FROM doctor_profiles WHERE user_id = ?').get(doctor_user_id);
    if (!docProfile) return res.status(404).json({ success: false, message: 'Doctor profile not found' });

    const appt = db.prepare(`
      SELECT a.*, p.name as patient_name
      FROM appointments a
      JOIN users p ON a.patient_id = p.id
      WHERE a.id = ? AND a.doctor_id = ?
    `).get(id, docProfile.id);
    if (!appt) return res.status(404).json({ success: false, message: 'Appointment not found' });

    // Safely parse JSON fields stored as strings
    const parse = (field) => { try { return field ? JSON.parse(field) : null; } catch { return null; } };

    res.json({
      success: true,
      data: {
        ...appt,
        pre_visit_summary: parse(appt.pre_visit_summary),
        post_visit_summary: parse(appt.post_visit_summary),
        prescription: parse(appt.prescription),
      }
    });
  } catch (error) {
    console.error('Error getting notes:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};
