import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getMyAppointments } from '../../services/api';
import { formatDate, formatTime } from '../../utils/dateUtils';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';

const PatientDashboard = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await getMyAppointments();
        setAppointments(res.data.appointments || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingSpinner />;

  const upcoming = appointments.filter(a => a.status === 'confirmed');
  const past = appointments.filter(a => ['completed', 'cancelled'].includes(a.status));
  const nextAppt = upcoming.length > 0 ? upcoming[0] : null;

  return (
    <div className="animate-fade-in">
      <h1 style={{ marginBottom: '24px', fontSize: '28px' }}>Welcome, {user.name}</h1>
      
      <div className="grid-3" style={{ marginBottom: '32px' }}>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>Upcoming Appointments</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{upcoming.length}</p>
        </div>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>Past Visits</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{past.length}</p>
        </div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '12px' }}>
          <Link to="/patient/doctors" className="btn btn-primary" style={{ width: '100%' }}>Find a Doctor</Link>
          <Link to="/patient/appointments" className="btn btn-secondary" style={{ width: '100%' }}>My Appointments</Link>
        </div>
      </div>

      <div className="grid-2">
        <div>
          <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Next Appointment</h2>
          {nextAppt ? (
            <div className="card" style={{ borderLeft: '4px solid var(--primary-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '18px', marginBottom: '4px' }}>Dr. {nextAppt.doctor?.user?.name}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{nextAppt.doctor?.specialisation}</p>
                </div>
                <StatusBadge status={nextAppt.status} />
              </div>
              <div style={{ display: 'flex', gap: '16px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>📅 {formatDate(nextAppt.date)}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>⏰ {formatTime(nextAppt.time)}</span>
              </div>
            </div>
          ) : (
            <div className="card" style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
              No upcoming appointments. <br/>
              <Link to="/patient/doctors" style={{ color: 'var(--primary-color)', textDecoration: 'none', marginTop: '8px', display: 'inline-block' }}>Book one now</Link>
            </div>
          )}
        </div>
        
        <div>
          <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Recent Activity</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {past.slice(0, 3).map(appt => (
              <div key={appt._id} className="card" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ fontSize: '16px', marginBottom: '4px' }}>Dr. {appt.doctor?.user?.name}</h4>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{formatDate(appt.date)} • {formatTime(appt.time)}</p>
                </div>
                <StatusBadge status={appt.status} />
              </div>
            ))}
            {past.length === 0 && <p style={{ color: 'var(--text-secondary)' }}>No past appointments.</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientDashboard;
