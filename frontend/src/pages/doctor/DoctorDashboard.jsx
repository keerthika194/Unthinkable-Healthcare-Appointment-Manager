import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDoctorAppointments } from '../../services/api';
import { formatDate, formatTime, isToday } from '../../utils/dateUtils';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';

const DoctorDashboard = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await getDoctorAppointments();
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

  const todayAppts = appointments.filter(a => isToday(a.date));
  const completedCount = appointments.filter(a => a.status === 'completed').length;
  const totalPatients = new Set(appointments.map(a => a.patient?._id)).size;

  return (
    <div className="animate-fade-in">
      <h1 style={{ marginBottom: '8px', fontSize: '28px' }}>Welcome, Dr. {user.name}</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Here is your overview for today.</p>
      
      <div className="grid-3" style={{ marginBottom: '32px' }}>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>Today's Appointments</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{todayAppts.length}</p>
        </div>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>Total Patients Seen</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{totalPatients}</p>
        </div>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>Completed Sessions</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{completedCount}</p>
        </div>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '20px' }}>Today's Schedule</h2>
          <Link to="/doctor/appointments" className="btn btn-secondary btn-sm">View All</Link>
        </div>
        
        {todayAppts.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
            No appointments scheduled for today.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {todayAppts.sort((a,b) => a.time.localeCompare(b.time)).map(appt => (
              <div key={appt._id} className="card" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: `4px solid ${appt.status === 'confirmed' ? 'var(--primary-color)' : 'var(--text-secondary)'}` }}>
                <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
                  <div style={{ fontWeight: '600', fontSize: '16px', minWidth: '80px' }}>{formatTime(appt.time)}</div>
                  <div>
                    <h4 style={{ fontSize: '16px', marginBottom: '4px' }}>{appt.patient?.user?.name}</h4>
                    {appt.ai_pre_visit_summary?.urgency && (
                      <StatusBadge status={appt.ai_pre_visit_summary.urgency.toLowerCase()} />
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <StatusBadge status={appt.status} />
                  {appt.status === 'confirmed' && (
                    <Link to={`/doctor/appointments/${appt._id}/notes`} className="btn btn-primary btn-sm">Start Visit</Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorDashboard;
