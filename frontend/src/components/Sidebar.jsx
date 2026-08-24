import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const { user } = useAuth();
  if (!user) return null;

  const links = {
    patient: [
      { to: '/patient/dashboard', icon: '📊', label: 'Dashboard' },
      { to: '/patient/doctors', icon: '👨‍⚕️', label: 'Find Doctors' },
      { to: '/patient/appointments', icon: '📅', label: 'My Appointments' }
    ],
    doctor: [
      { to: '/doctor/dashboard', icon: '📊', label: 'Dashboard' },
      { to: '/doctor/appointments', icon: '📅', label: 'Appointments' }
    ],
    admin: [
      { to: '/admin/dashboard', icon: '📊', label: 'Dashboard' },
      { to: '/admin/doctors', icon: '👨‍⚕️', label: 'Manage Doctors' },
      { to: '/admin/leaves', icon: '🏖️', label: 'Manage Leaves' },
      { to: '/admin/appointments', icon: '📅', label: 'All Appointments' }
    ]
  };

  const roleLinks = links[user.role] || [];

  return (
    <aside style={{
      width: '250px',
      backgroundColor: 'rgba(17, 24, 39, 0.5)',
      borderRight: '1px solid var(--border-color)',
      padding: '24px 0',
      display: 'flex', flexDirection: 'column', gap: '8px'
    }}>
      {roleLinks.map(link => (
        <NavLink
          key={link.to}
          to={link.to}
          style={({ isActive }) => ({
            display: 'flex', alignItems: 'center', gap: '12px',
            padding: '12px 24px',
            color: isActive ? 'var(--primary-color)' : 'var(--text-secondary)',
            textDecoration: 'none',
            backgroundColor: isActive ? 'rgba(14, 165, 233, 0.1)' : 'transparent',
            borderRight: isActive ? '3px solid var(--primary-color)' : '3px solid transparent',
            fontWeight: isActive ? '600' : '400',
            transition: 'all 0.2s'
          })}
        >
          <span style={{ fontSize: '20px' }}>{link.icon}</span>
          {link.label}
        </NavLink>
      ))}
    </aside>
  );
};

export default Sidebar;
