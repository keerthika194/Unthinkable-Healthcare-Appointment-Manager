import React, { useState, useEffect } from 'react';
import { getAdminDoctors, addLeave, deleteLeave } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';

const ManageLeaves = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [leaveDate, setLeaveDate] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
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

  const handleAddLeave = async (e) => {
    e.preventDefault();
    if (!selectedDoctor || !leaveDate) return;
    
    if(!window.confirm("Warning: Marking leave will cancel all appointments for this doctor on this date. Continue?")) return;

    setSubmitting(true);
    try {
      await addLeave(selectedDoctor, { date: leaveDate, reason });
      setLeaveDate('');
      setReason('');
      fetchData(); // refresh to show new leave
      alert("Leave added and appointments cancelled successfully.");
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add leave');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLeave = async (leaveId) => {
    if(!window.confirm("Remove this leave?")) return;
    try {
      await deleteLeave(leaveId);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete leave');
    }
  }

  if (loading) return <LoadingSpinner />;

  // Flatten leaves for display
  const allLeaves = [];
  doctors.forEach(doc => {
    if (doc.leaves) {
      doc.leaves.forEach(l => {
        allLeaves.push({ ...l, doctor: doc });
      });
    }
  });
  
  allLeaves.sort((a,b) => new Date(a.date) - new Date(b.date));

  return (
    <div className="animate-fade-in">
      <h1 style={{ marginBottom: '24px', fontSize: '28px' }}>Manage Leaves</h1>
      
      <div className="grid-2">
        <div className="card">
          <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Mark Leave</h2>
          <div style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', borderLeft: '4px solid var(--warning-color)', padding: '12px', marginBottom: '20px', fontSize: '14px', color: 'var(--warning-color)' }}>
            <strong>Warning:</strong> Adding a leave will automatically cancel any existing appointments for that doctor on the specified date.
          </div>
          <form onSubmit={handleAddLeave}>
            <div className="form-group">
              <label className="form-label">Select Doctor</label>
              <select className="form-input" value={selectedDoctor} onChange={e => setSelectedDoctor(e.target.value)} required>
                <option value="">-- Choose Doctor --</option>
                {doctors.map(d => (
                  <option key={d._id} value={d._id}>Dr. {d.user?.name} ({d.specialisation})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Date</label>
              <input type="date" className="form-input" value={leaveDate} onChange={e => setLeaveDate(e.target.value)} required min={new Date().toISOString().split('T')[0]} />
            </div>
            <div className="form-group">
              <label className="form-label">Reason (Optional)</label>
              <input type="text" className="form-input" value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Vacation" />
            </div>
            <button type="submit" className="btn btn-warning" style={{ width: '100%', backgroundColor: 'var(--warning-color)', color: '#000' }} disabled={submitting}>
              {submitting ? 'Processing...' : 'Mark Leave & Cancel Appointments'}
            </button>
          </form>
        </div>

        <div className="card">
          <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Upcoming Leaves</h2>
          {allLeaves.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No leaves recorded.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {allLeaves.map(leave => (
                <div key={leave._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', backgroundColor: 'var(--surface2-color)', borderRadius: '8px' }}>
                  <div>
                    <h4 style={{ fontSize: '14px', marginBottom: '4px' }}>Dr. {leave.doctor.user?.name}</h4>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {new Date(leave.date).toLocaleDateString()} • {leave.reason || 'No reason provided'}
                    </p>
                  </div>
                  <button onClick={() => handleDeleteLeave(leave._id)} className="btn btn-sm btn-danger">Delete</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageLeaves;
