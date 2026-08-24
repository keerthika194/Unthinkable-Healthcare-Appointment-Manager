import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getDoctorAppointments, submitPostVisitNotes } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';

const PostVisitForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [clinicalNotes, setClinicalNotes] = useState('');
  const [prescriptions, setPrescriptions] = useState([{ name: '', dose: '', frequency: '', instructions: '' }]);

  useEffect(() => {
    const fetchAppt = async () => {
      try {
      const res = await getDoctorAppointments();
        const all = res.data.data || [];
        const found = all.find(a => String(a.id) === String(id));
        if (found) {
          setAppointment(found);
        } else {
          setError('Appointment not found or not accessible.');
        }
      } catch (err) {
        console.error(err);
        setError('Failed to load appointment details.');
      } finally {
        setLoading(false);
      }
    };
    fetchAppt();
  }, [id]);

  const handleAddPrescription = () => {
    setPrescriptions([...prescriptions, { name: '', dose: '', frequency: '', instructions: '' }]);
  };

  const handleRemovePrescription = (index) => {
    const newP = [...prescriptions];
    newP.splice(index, 1);
    setPrescriptions(newP);
  };

  const handlePrescriptionChange = (index, field, value) => {
    const newP = [...prescriptions];
    newP[index][field] = value;
    setPrescriptions(newP);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!clinicalNotes) {
      setError('Clinical notes are required.');
      return;
    }
    
    // Filter out empty prescriptions
    const validPrescriptions = prescriptions.filter(p => p.name.trim());

    setSubmitting(true);
    setError('');
    try {
      await submitPostVisitNotes(id, { notes: clinicalNotes, prescription: validPrescriptions });
      navigate('/doctor/appointments');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit notes.');
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!appointment) return <div>{error || 'Not found'}</div>;

  return (
    <div className="animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '24px', marginBottom: '24px' }}>Post-Visit Notes</h1>

      <div className="card" style={{ marginBottom: '24px', borderLeft: '4px solid var(--accent2-color)' }}>
        <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>Patient: {appointment.patient_name}</h3>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
          Date: {appointment.appointment_date} | Time: {appointment.slot_time}
        </p>
        
        {appointment.pre_visit_summary && (() => {
          const preVisit = (() => { try { return JSON.parse(appointment.pre_visit_summary); } catch { return null; } })();
          return preVisit ? (
          <div style={{ background: 'var(--bg-color)', padding: '16px', borderRadius: '8px' }}>
            <h4 style={{ fontSize: '14px', color: 'var(--primary-color)', marginBottom: '8px' }}>🤖 AI Pre-visit Summary</h4>
            <p style={{ fontSize: '14px', marginBottom: '8px' }}><strong>Chief Complaint:</strong> {preVisit.chief_complaint}</p>
            <div style={{ fontSize: '14px' }}>
              <strong>Suggested Questions:</strong>
              <ul style={{ paddingLeft: '20px', marginTop: '4px', color: 'var(--text-secondary)' }}>
                {preVisit.suggested_questions?.map((q, i) => <li key={i}>{q}</li>)}
              </ul>
            </div>
          </div>
          ) : null;
        })()
        }
      </div>

      <form className="card" onSubmit={handleSubmit}>
        {error && <div className="form-error" style={{ marginBottom: '16px', padding: '12px', background: 'rgba(239, 68, 68, 0.1)' }}>{error}</div>}
        
        <div className="form-group">
          <label className="form-label">Clinical Notes</label>
          <textarea 
            className="form-input" rows="5" required
            placeholder="Diagnosis, observations, treatment plan..."
            value={clinicalNotes} onChange={e => setClinicalNotes(e.target.value)}
          />
        </div>

        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <label className="form-label" style={{ marginBottom: 0 }}>Prescriptions</label>
            <button type="button" onClick={handleAddPrescription} className="btn btn-secondary btn-sm">+ Add Medication</button>
          </div>
          
          {prescriptions.map((p, index) => (
            <div key={index} style={{ display: 'flex', gap: '12px', marginBottom: '12px', alignItems: 'flex-start' }}>
              <input 
                type="text" className="form-input" placeholder="Medication name (e.g. Amoxicillin)" style={{ flex: 2 }}
                value={p.name} onChange={e => handlePrescriptionChange(index, 'name', e.target.value)}
              />
              <input 
                type="text" className="form-input" placeholder="Dose (e.g. 500mg)" style={{ flex: 1 }}
                value={p.dose} onChange={e => handlePrescriptionChange(index, 'dose', e.target.value)}
              />
              <input 
                type="text" className="form-input" placeholder="Frequency (e.g. twice daily)" style={{ flex: 1 }}
                value={p.frequency} onChange={e => handlePrescriptionChange(index, 'frequency', e.target.value)}
              />
              <input 
                type="text" className="form-input" placeholder="Instructions (e.g. with food)" style={{ flex: 1 }}
                value={p.instructions} onChange={e => handlePrescriptionChange(index, 'instructions', e.target.value)}
              />
              <button 
                type="button" onClick={() => handleRemovePrescription(index)}
                style={{ padding: '10px', background: 'transparent', border: 'none', color: 'var(--danger-color)', cursor: 'pointer', fontSize: '18px' }}
              >
                &times;
              </button>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '32px' }}>
          <button type="button" className="btn btn-secondary" style={{ marginRight: '16px' }} onClick={() => navigate(-1)}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Complete Visit'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PostVisitForm;
