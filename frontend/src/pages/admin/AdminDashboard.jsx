import React, { useState, useEffect } from 'react';
import { getAdminStats } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Link } from 'react-router-dom';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await getAdminStats();
        setStats(res.data.stats);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!stats) return <div>Error loading stats</div>;

  return (
    <div className="animate-fade-in">
      <h1 style={{ marginBottom: '24px', fontSize: '28px' }}>Admin Dashboard</h1>
      
      <div className="grid-4" style={{ marginBottom: '32px' }}>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>Total Doctors</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{stats.totalDoctors || 0}</p>
        </div>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>Total Patients</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{stats.totalPatients || 0}</p>
        </div>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>Appointments Today</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{stats.appointmentsToday || 0}</p>
        </div>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>Total Appointments</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{stats.totalAppointments || 0}</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px', gap: '16px' }}>
          <h2 style={{ fontSize: '20px' }}>Doctor Management</h2>
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>Add new doctors or update existing profiles and schedules.</p>
          <Link to="/admin/doctors" className="btn btn-primary">Manage Doctors</Link>
        </div>
        
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px', gap: '16px' }}>
          <h2 style={{ fontSize: '20px' }}>Leave Management</h2>
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>Mark leaves for doctors to block booking slots automatically.</p>
          <Link to="/admin/leaves" className="btn btn-secondary">Manage Leaves</Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
