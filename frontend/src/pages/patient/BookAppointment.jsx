import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getDoctorProfile, getDoctorSlots, holdSlot, confirmBooking } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';

const BookAppointment = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1);

  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [slotsUnavailable, setSlotsUnavailable] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [holdId, setHoldId] = useState(null);
  const [holdExpiry, setHoldExpiry] = useState(null);
  const [countdown, setCountdown] = useState(null);
  const [error, setError] = useState('');

  const [symptoms, setSymptoms] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  useEffect(() => {
    const fetchDoctor = async () => {
      try {
        const res = await getDoctorProfile(doctorId);
        setDoctor(res.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDoctor();
  }, [doctorId]);

  const fetchSlots = useCallback(async () => {
    if (!date) return;
    setLoadingSlots(true);
    setSelectedSlot(null);
    setHoldId(null);
    setSlotsUnavailable(false);
    setError('');
    try {
      const res = await getDoctorSlots(doctorId, date);
      const data = res.data.data;
      if (!data.available) {
        setSlotsUnavailable(true);
        setSlots([]);
      } else {
        setSlots(data.slots || []);
      }
    } catch (err) {
      setError('Failed to load slots. Please try again.');
    } finally {
      setLoadingSlots(false);
    }
  }, [date, doctorId]);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  // Countdown timer for slot hold
  useEffect(() => {
    if (!holdExpiry) return;
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((new Date(holdExpiry) - new Date()) / 1000));
      setCountdown(remaining);
      if (remaining === 0) {
        setSelectedSlot(null);
        setHoldId(null);
        setHoldExpiry(null);
        setError('Your slot hold expired. Please select a slot again.');
        clearInterval(interval);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [holdExpiry]);

  const handleSelectSlot = async (time) => {
    try {
      setError('');
      setSelectedSlot(time);
      const res = await holdSlot({ doctor_id: Number(doctorId), date, slot_time: time });
      const { hold_id, expires_at } = res.data.data;
      setHoldId(hold_id);
      setHoldExpiry(expires_at);
    } catch (err) {
      setSelectedSlot(null);
      setError(err.response?.data?.message || 'Could not hold this slot. Try another.');
    }
  };

  const handleConfirm = async () => {
    if (!symptoms.trim()) {
      setError('Please describe your symptoms before confirming.');
      return;
    }
    if (!holdId) {
      setError('Slot hold expired. Please go back and select a slot again.');
      return;
    }
    try {
      setBookingLoading(true);
      setError('');
      await confirmBooking({ hold_id: holdId, symptoms });
      setBookingSuccess(true);
      setTimeout(() => navigate('/patient/appointments'), 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed. Please try again.');
      setBookingLoading(false);
    }
  };

  const formatTime = (t) => {
    const [h, m] = t.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 || 12;
    return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
  };

  if (loading) return <LoadingSpinner />;
  if (!doctor) return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Doctor not found.</div>;

  const today = new Date().toISOString().split('T')[0];

  if (bookingSuccess) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '20px' }}>
        <div style={{ fontSize: '64px' }}>✅</div>
        <h2 style={{ fontSize: '28px', fontWeight: '700' }}>Appointment Confirmed!</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Your AI symptom summary is being generated. Redirecting to your appointments...</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ maxWidth: '760px', margin: '0 auto' }}>
      {/* Doctor info header */}
      <div className="card" style={{ marginBottom: '24px', display: 'flex', gap: '20px', alignItems: 'center' }}>
        <div style={{
          width: '60px', height: '60px', borderRadius: '50%', flexShrink: 0,
          background: 'linear-gradient(135deg, var(--primary-color), var(--accent2-color))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '24px', fontWeight: '700', color: 'white'
        }}>
          {doctor.name?.charAt(0)}
        </div>
        <div>
          <h2 style={{ fontSize: '20px', margin: '0 0 4px 0' }}>Dr. {doctor.name}</h2>
          <p style={{ color: 'var(--primary-color)', margin: '0 0 2px 0', fontWeight: '500' }}>{doctor.specialisation}</p>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '13px' }}>
            ₹{doctor.consultation_fee} · {doctor.slot_duration_mins} min slots · {doctor.working_hours_start} – {doctor.working_hours_end}
          </p>
        </div>
      </div>

      {/* Step progress */}
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px', gap: '8px' }}>
        {[1, 2].map((s) => (
          <React.Fragment key={s}>
            <div style={{
              width: '32px', height: '32px', borderRadius: '50%', display: 'flex',
              alignItems: 'center', justifyContent: 'center', fontWeight: '600', fontSize: '14px',
              background: step >= s ? 'var(--primary-color)' : 'var(--surface2-color)',
              color: step >= s ? 'white' : 'var(--text-secondary)',
              transition: 'all 0.3s ease'
            }}>{s}</div>
            {s < 2 && <div style={{ flex: 1, height: '2px', background: step >= 2 ? 'var(--primary-color)' : 'var(--border-color)', transition: 'background 0.3s ease' }} />}
          </React.Fragment>
        ))}
        <span style={{ color: 'var(--text-secondary)', fontSize: '13px', marginLeft: '8px' }}>
          {step === 1 ? 'Select Date & Time' : 'Describe Symptoms'}
        </span>
      </div>

      {/* Step 1 */}
      {step === 1 && (
        <div className="card animate-slide-up">
          <h3 style={{ fontSize: '18px', marginBottom: '24px', fontWeight: '600' }}>📅 Select Date & Time</h3>

          <div className="form-group">
            <label className="form-label">Appointment Date</label>
            <input
              type="date" className="form-input" min={today}
              value={date} onChange={e => setDate(e.target.value)}
            />
          </div>

          {date && (
            <div style={{ marginTop: '24px' }}>
              <label className="form-label" style={{ marginBottom: '12px', display: 'block' }}>Available Slots</label>
              {loadingSlots ? <LoadingSpinner text="Fetching available slots..." /> : (
                <>
                  {slotsUnavailable && (
                    <div style={{ padding: '16px', background: 'rgba(239,68,68,0.1)', borderRadius: '10px', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171' }}>
                      🚫 Doctor is on leave on this date. Please select another date.
                    </div>
                  )}
                  {!slotsUnavailable && slots.length === 0 && (
                    <p style={{ color: 'var(--text-secondary)' }}>No available slots for this date.</p>
                  )}
                  {slots.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '10px' }}>
                      {slots.map((time) => (
                        <button
                          key={time}
                          onClick={() => handleSelectSlot(time)}
                          className="btn"
                          style={{
                            padding: '10px',
                            background: selectedSlot === time
                              ? 'linear-gradient(135deg, var(--primary-color), var(--accent2-color))'
                              : 'var(--surface2-color)',
                            color: selectedSlot === time ? 'white' : 'var(--text-primary)',
                            border: `1px solid ${selectedSlot === time ? 'var(--primary-color)' : 'var(--border-color)'}`,
                            fontWeight: selectedSlot === time ? '600' : '400',
                            transform: selectedSlot === time ? 'scale(1.05)' : 'none',
                          }}
                        >
                          {formatTime(time)}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {selectedSlot && holdExpiry && (
            <div style={{ marginTop: '16px', padding: '12px 16px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '10px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
              <p style={{ margin: 0, color: '#34d399', fontSize: '14px' }}>
                ⏱ Slot held for <strong>{Math.floor(countdown / 60)}:{String(countdown % 60).padStart(2, '0')}</strong> — Complete your booking before it expires
              </p>
            </div>
          )}

          {error && <div className="form-error" style={{ marginTop: '12px' }}>{error}</div>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '32px' }}>
            <button
              className="btn btn-primary"
              disabled={!selectedSlot || !holdId}
              onClick={() => setStep(2)}
            >
              Next: Describe Symptoms →
            </button>
          </div>
        </div>
      )}

      {/* Step 2 */}
      {step === 2 && (
        <div className="card animate-slide-up">
          <h3 style={{ fontSize: '18px', marginBottom: '24px', fontWeight: '600' }}>🩺 Describe Your Symptoms</h3>

          <div style={{
            marginBottom: '24px', padding: '16px 20px',
            background: 'rgba(14, 165, 233, 0.08)',
            borderRadius: '10px', border: '1px solid rgba(14, 165, 233, 0.2)'
          }}>
            <p style={{ margin: '0 0 4px 0', fontSize: '13px', color: 'var(--text-secondary)' }}>Appointment Confirmed For:</p>
            <p style={{ margin: 0, fontWeight: '600' }}>
              {new Date(date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} at {formatTime(selectedSlot)}
            </p>
          </div>

          {holdExpiry && (
            <div style={{ marginBottom: '16px', padding: '10px 16px', background: 'rgba(245, 158, 11, 0.1)', borderRadius: '8px', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
              <p style={{ margin: 0, color: '#fbbf24', fontSize: '13px' }}>
                ⏱ Slot hold expires in: <strong>{Math.floor(countdown / 60)}:{String(countdown % 60).padStart(2, '0')}</strong>
              </p>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">
              What brings you in today? <span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>(Our AI will generate a summary for your doctor)</span>
            </label>
            <textarea
              className="form-input" rows={7}
              placeholder="Be as detailed as possible. Include: how long symptoms have been present, severity (1-10), any triggers, previous treatments tried, current medications, etc."
              value={symptoms}
              onChange={e => setSymptoms(e.target.value)}
              style={{ resize: 'vertical' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Minimum 20 characters recommended</span>
              <span style={{ fontSize: '12px', color: symptoms.length > 20 ? 'var(--accent-color)' : 'var(--text-secondary)' }}>
                {symptoms.length} chars
              </span>
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '32px', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={() => setStep(1)} disabled={bookingLoading}>← Back</button>
            <button className="btn btn-primary" onClick={handleConfirm} disabled={bookingLoading || !symptoms.trim()}>
              {bookingLoading ? '🔄 Analyzing with AI & Booking...' : '✅ Confirm Appointment'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookAppointment;
