import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDoctorAppointments } from '../../services/api';
import { formatDate, formatTime, isToday } from '../../utils/dateUtils';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';

const DoctorAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, today, upcoming

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const res = await getDoctorAppointments();
      setAppointments(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const filteredAppts = appointments.filter(a => {
    if (filter === 'today') return isToday(a.appointment_date);
    if (filter === 'upcoming') return new Date(a.appointment_date) >= new Date(new Date().toDateString()) && a.status === 'confirmed';
    return true;
  }).sort((a, b) => new Date(`${b.appointment_date}T${b.slot_time}`) - new Date(`${a.appointment_date}T${a.slot_time}`));

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px' }}>Appointments</h1>
        <select className="form-input" style={{ width: '200px' }} value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">All Appointments</option>
          <option value="today">Today</option>
          <option value="upcoming">Upcoming</option>
        </select>
      </div>

      <div className="grid-2">
        {filteredAppts.map(appt => {
          const preVisit = (() => { try { return appt.pre_visit_summary ? JSON.parse(appt.pre_visit_summary) : null; } catch { return null; } })();
          return (
          <div key={appt.id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '18px', marginBottom: '4px' }}>{appt.patient_name}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{formatDate(appt.appointment_date)} • {formatTime(appt.slot_time)}</p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                <StatusBadge status={appt.status} />
                {preVisit?.urgency && (
                   <span className={`badge ${preVisit.urgency === 'High' ? 'badge-danger' : preVisit.urgency === 'Medium' ? 'badge-warning' : 'badge-success'}`}>
                     🚨 {preVisit.urgency}
                   </span>
                )}
              </div>
            </div>

            <div style={{ background: 'var(--surface2-color)', padding: '12px', borderRadius: '8px', marginBottom: '16px', flex: 1 }}>
              <strong style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Symptoms</strong>
              <p style={{ fontSize: '14px', marginTop: '4px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {appt.symptoms || 'No symptoms provided'}
              </p>
              {preVisit?.chief_complaint && (
                <p style={{ fontSize: '13px', marginTop: '8px', color: 'var(--primary-color)' }}>
                  <strong>Chief Complaint:</strong> {preVisit.chief_complaint}
                </p>
              )}
            </div>

            {appt.status === 'confirmed' ? (
              <Link to={`/doctor/appointments/${appt.id}/notes`} className="btn btn-primary" style={{ textAlign: 'center' }}>
                Complete Visit & Add Notes
              </Link>
            ) : (
               <button className="btn btn-secondary" disabled style={{ textAlign: 'center' }}>
                 {appt.status === 'completed' ? '✅ Visit Completed' : 'Cannot modify'}
               </button>
            )}
          </div>
          );
        })}
      </div>
      
      {filteredAppts.length === 0 && (
         <div className="card" style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
           No appointments match your filter.
         </div>
      )}
    </div>
  );
};

export default DoctorAppointments;
