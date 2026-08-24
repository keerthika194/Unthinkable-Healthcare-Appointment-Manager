import React, { useState, useEffect } from 'react';
import { getAdminDoctors, createDoctor, updateDoctor } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';

const ManageDoctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  const initialForm = {
    name: '', email: '', password: '', specialisation: '', 
    working_hours_start: '09:00', working_hours_end: '17:00', 
    slot_duration_mins: 30, experience_years: 0, consultation_fee: 100, bio: ''
  };
  const [formData, setFormData] = useState(initialForm);
  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const res = await getAdminDoctors();
      setDoctors(res.data.doctors || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (doc = null) => {
    if (doc) {
      setEditingId(doc._id);
      setFormData({
        name: doc.user?.name,
        email: doc.user?.email,
        password: '', // blank for edit
        specialisation: doc.specialisation,
        working_hours_start: doc.working_hours_start,
        working_hours_end: doc.working_hours_end,
        slot_duration_mins: doc.slot_duration_mins,
        experience_years: doc.experience_years,
        consultation_fee: doc.consultation_fee,
        bio: doc.bio || ''
      });
    } else {
      setEditingId(null);
      setFormData(initialForm);
    }
    setModalOpen(true);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitLoading(true);
    try {
      if (editingId) {
        // Remove password if empty during edit
        const dataToUpdate = { ...formData };
        if (!dataToUpdate.password) delete dataToUpdate.password;
        await updateDoctor(editingId, dataToUpdate);
      } else {
        await createDoctor(formData);
      }
      setModalOpen(false);
      fetchDoctors();
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px' }}>Manage Doctors</h1>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>+ Add Doctor</button>
      </div>

      <div className="grid-3">
        {doctors.map(doc => (
          <div key={doc._id} className="card">
            <h3 style={{ fontSize: '18px', marginBottom: '4px' }}>Dr. {doc.user?.name}</h3>
            <p style={{ color: 'var(--primary-color)', fontSize: '14px', marginBottom: '16px' }}>{doc.specialisation}</p>
            
            <div style={{ fontSize: '14px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
              <div>📧 {doc.user?.email}</div>
              <div>⏰ {doc.working_hours_start} - {doc.working_hours_end}</div>
              <div>⏱️ {doc.slot_duration_mins} min slots</div>
              <div>💰 ${doc.consultation_fee}</div>
            </div>
            
            <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => handleOpenModal(doc)}>Edit Profile</button>
          </div>
        ))}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Doctor' : 'Add New Doctor'}>
        <form onSubmit={handleSubmit} style={{ maxHeight: '70vh', overflowY: 'auto', paddingRight: '8px' }}>
          <div className="form-group">
            <label className="form-label">Name</label>
            <input type="text" name="name" className="form-input" value={formData.name} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" name="email" className="form-input" value={formData.email} onChange={handleChange} required disabled={!!editingId} />
          </div>
          <div className="form-group">
            <label className="form-label">Password {editingId && '(leave blank to keep)'}</label>
            <input type="password" name="password" className="form-input" value={formData.password} onChange={handleChange} required={!editingId} />
          </div>
          <div className="form-group">
            <label className="form-label">Specialisation</label>
            <input type="text" name="specialisation" className="form-input" value={formData.specialisation} onChange={handleChange} required />
          </div>
          <div style={{ display: 'flex', gap: '16px' }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Start Time</label>
              <input type="time" name="working_hours_start" className="form-input" value={formData.working_hours_start} onChange={handleChange} required />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">End Time</label>
              <input type="time" name="working_hours_end" className="form-input" value={formData.working_hours_end} onChange={handleChange} required />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '16px' }}>
             <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Slot Duration (mins)</label>
              <input type="number" name="slot_duration_mins" className="form-input" value={formData.slot_duration_mins} onChange={handleChange} required />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Fee ($)</label>
              <input type="number" name="consultation_fee" className="form-input" value={formData.consultation_fee} onChange={handleChange} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Experience (Years)</label>
            <input type="number" name="experience_years" className="form-input" value={formData.experience_years} onChange={handleChange} required />
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
            <button type="submit" className="btn btn-primary" disabled={submitLoading}>
              {submitLoading ? 'Saving...' : 'Save Doctor'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ManageDoctors;
