import React, { useState, useEffect } from 'react';
import { getMyAppointments, cancelAppointment } from '../../services/api';
import { formatDate, formatTime } from '../../utils/dateUtils';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';

const MyAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming'); // upcoming, past, cancelled
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const res = await getMyAppointments();
      setAppointments(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    try {
      await cancelAppointment(id);
      fetchAppointments();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel');
    }
  };

  if (loading) return <LoadingSpinner />;

  const filteredAppts = appointments.filter(a => {
    if (activeTab === 'upcoming') return a.status === 'confirmed';
    if (activeTab === 'past') return a.status === 'completed';
    if (activeTab === 'cancelled') return a.status === 'cancelled' || a.status === 'no_show';
    return true;
  });

  return (
    <div className="animate-fade-in">
      <h1 style={{ marginBottom: '24px', fontSize: '28px' }}>My Appointments</h1>
      
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '1px solid var(--border-color)' }}>
        {['upcoming', 'past', 'cancelled'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '12px 24px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === tab ? '2px solid var(--primary-color)' : '2px solid transparent',
              color: activeTab === tab ? 'var(--primary-color)' : 'var(--text-secondary)',
              fontWeight: activeTab === tab ? '600' : '400',
              cursor: 'pointer',
              textTransform: 'capitalize',
              fontSize: '16px'
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {filteredAppts.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📅</div>
          <p>No {activeTab} appointments found.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {filteredAppts.map(appt => {
            const isExpanded = expandedId === appt.id;
            // Safely parse JSON summary fields
            const preVisitSummary = (() => { try { return appt.pre_visit_summary ? JSON.parse(appt.pre_visit_summary) : null; } catch { return null; } })();
            const postVisitSummary = (() => { try { return appt.post_visit_summary ? JSON.parse(appt.post_visit_summary) : null; } catch { return null; } })();
            const prescription = (() => { try { return appt.prescription ? JSON.parse(appt.prescription) : null; } catch { return null; } })();
            return (
              <div key={appt.id} className="card" style={{ padding: '0', overflow: 'hidden' }}>
                {/* Header / Summary */}
                <div style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3 style={{ fontSize: '18px', marginBottom: '4px' }}>Dr. {appt.doctor_name}</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>{appt.specialisation || 'Specialist'}</p>
                    <div style={{ display: 'flex', gap: '16px', fontSize: '14px' }}>
                      <span>📅 {formatDate(appt.appointment_date)}</span>
                      <span>⏰ {formatTime(appt.slot_time)}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '12px' }}>
                    <StatusBadge status={appt.status} />
                    <button 
                      className="btn btn-sm btn-secondary" 
                      onClick={() => setExpandedId(isExpanded ? null : appt.id)}
                    >
                      {isExpanded ? 'Hide Details' : 'View Details'}
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div style={{ padding: '20px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--surface2-color)' }}>
                    {appt.status === 'confirmed' && (
                      <div style={{ marginBottom: '20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
                          <button className="btn btn-danger btn-sm" onClick={() => handleCancel(appt.id)}>Cancel Appointment</button>
                        </div>
                      </div>
                    )}

                    <div style={{ marginBottom: '20px' }}>
                      <h4 style={{ fontSize: '14px', color: 'var(--primary-color)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '1px' }}>Your Symptoms</h4>
                      <p style={{ fontSize: '14px', color: 'var(--text-secondary)', background: 'var(--bg-color)', padding: '12px', borderRadius: '8px' }}>
                        {appt.symptoms || 'No symptoms provided.'}
                      </p>
                    </div>

                    {preVisitSummary && (
                      <div style={{ marginBottom: '20px' }}>
                        <h4 style={{ fontSize: '14px', color: 'var(--accent-color)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '1px' }}>🤖 AI Pre-Visit Summary</h4>
                        <div style={{ background: 'var(--bg-color)', padding: '16px', borderRadius: '8px' }}>
                          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Urgency:</span>
                            <span className={`badge ${preVisitSummary.urgency === 'High' ? 'badge-danger' : preVisitSummary.urgency === 'Medium' ? 'badge-warning' : 'badge-success'}`}>{preVisitSummary.urgency}</span>
                          </div>
                          <p style={{ fontSize: '14px', marginBottom: '8px' }}><strong>Chief Complaint:</strong> {preVisitSummary.chief_complaint}</p>
                          {preVisitSummary.suggested_questions?.length > 0 && (
                            <div style={{ fontSize: '14px' }}>
                              <strong>Suggested Questions for Doctor:</strong>
                              <ul style={{ paddingLeft: '20px', marginTop: '4px', color: 'var(--text-secondary)' }}>
                                {preVisitSummary.suggested_questions.map((q, i) => <li key={i}>{q}</li>)}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {postVisitSummary && appt.status === 'completed' && (
                      <div>
                        <h4 style={{ fontSize: '14px', color: 'var(--warning-color)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '1px' }}>📋 Post-Visit Summary</h4>
                        <div style={{ background: 'var(--bg-color)', padding: '16px', borderRadius: '8px' }}>
                          <p style={{ fontSize: '14px', marginBottom: '12px' }}>{postVisitSummary.summary}</p>
                          {prescription && prescription.length > 0 && (
                            <div style={{ marginBottom: '12px' }}>
                              <strong style={{ fontSize: '14px' }}>💊 Medications:</strong>
                              <ul style={{ paddingLeft: '20px', marginTop: '4px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                                {prescription.map((med, i) => (
                                  <li key={i}>{med.name} — {med.dose} ({med.frequency}){med.instructions ? `: ${med.instructions}` : ''}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {postVisitSummary.follow_up_steps?.length > 0 && (
                            <div>
                              <strong style={{ fontSize: '14px' }}>🔄 Follow-up Steps:</strong>
                              <ul style={{ paddingLeft: '20px', marginTop: '4px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                                {postVisitSummary.follow_up_steps.map((s, i) => <li key={i}>{s}</li>)}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyAppointments;
