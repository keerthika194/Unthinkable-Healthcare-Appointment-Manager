import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchDoctors } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';

const FindDoctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [specialisation, setSpecialisation] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchDoctors();
  }, [search, specialisation]);

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const res = await searchDoctors({ name: search, specialisation });
      setDoctors(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name) => {
    return name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'DR';
  };

  return (
    <div className="animate-fade-in">
      <h1 style={{ marginBottom: '24px', fontSize: '28px' }}>Find a Doctor</h1>
      
      <div className="card" style={{ marginBottom: '24px', display: 'flex', gap: '16px', alignItems: 'flex-end' }}>
        <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
          <label className="form-label">Search by Name</label>
          <input 
            type="text" className="form-input" placeholder="e.g. John Doe"
            value={search} onChange={e => setSearch(e.target.value)} 
          />
        </div>
        <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
          <label className="form-label">Specialisation</label>
          <select className="form-input" value={specialisation} onChange={e => setSpecialisation(e.target.value)}>
            <option value="">All Specialisations</option>
            <option value="Cardiologist">Cardiologist</option>
            <option value="Dermatologist">Dermatologist</option>
            <option value="General Physician">General Physician</option>
            <option value="Neurologist">Neurologist</option>
            <option value="Pediatrician">Pediatrician</option>
          </select>
        </div>
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          {doctors.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
              <p>No doctors found matching your criteria.</p>
            </div>
          ) : (
            <div className="grid-3">
              {doctors.map(doc => (
                <div key={doc.id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
                    <div style={{
                      width: '60px', height: '60px', borderRadius: '50%',
                      background: 'linear-gradient(135deg, var(--primary-color), var(--accent2-color))',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '24px', fontWeight: 'bold', color: 'white'
                    }}>
                      {getInitials(doc.name)}
                    </div>
                    <div>
                      <h3 style={{ fontSize: '18px', marginBottom: '4px' }}>Dr. {doc.name}</h3>
                      <p style={{ color: 'var(--primary-color)', fontSize: '14px', fontWeight: '500' }}>{doc.specialisation}</p>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '16px' }}>
                    <span>Exp: {doc.experience_years} yrs</span>
                    <span>Fee: ₹{doc.consultation_fee}</span>
                  </div>
                  
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
                    {doc.bio || 'No bio provided.'}
                  </p>
                  
                  <button 
                    onClick={() => navigate(`/patient/book/${doc.id}`)} 
                    className="btn btn-primary" style={{ width: '100%' }}
                  >
                    Book Appointment
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default FindDoctors;
