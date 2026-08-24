import React from 'react';
import { Link } from 'react-router-dom';

const LandingPage = () => {
  return (
    <div style={{ position: 'relative', overflow: 'hidden' }}>
      {/* Background blobs */}
      <div style={{
        position: 'absolute', top: '-10%', left: '-10%', width: '40%', height: '40%',
        background: 'radial-gradient(circle, rgba(14,165,233,0.15) 0%, rgba(10,15,26,0) 70%)',
        filter: 'blur(60px)', zIndex: -1
      }} />
      <div style={{
        position: 'absolute', bottom: '-10%', right: '-10%', width: '50%', height: '50%',
        background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, rgba(10,15,26,0) 70%)',
        filter: 'blur(60px)', zIndex: -1
      }} />

      {/* Hero Section */}
      <div className="container" style={{ padding: '100px 20px', textAlign: 'center', position: 'relative' }}>
        <h1 style={{
          fontSize: '48px', fontWeight: '700', marginBottom: '24px',
          background: 'linear-gradient(to right, #f1f5f9, #94a3b8)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          lineHeight: '1.2'
        }}>
          Smart Healthcare, <br/>
          <span style={{ background: 'linear-gradient(to right, #0ea5e9, #6366f1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Simplified.
          </span>
        </h1>
        <p style={{ fontSize: '20px', color: 'var(--text-secondary)', maxWidth: '600px', margin: '0 auto 40px', lineHeight: '1.6' }}>
          AI-powered appointment scheduling, pre-visit summaries, and smart reminders. Healthcare management designed for the future.
        </p>
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
          <Link to="/register" className="btn btn-primary" style={{ fontSize: '16px', padding: '14px 32px' }}>Get Started</Link>
          <Link to="/login" className="btn btn-secondary" style={{ fontSize: '16px', padding: '14px 32px' }}>Sign In</Link>
        </div>
      </div>

      {/* Features Section */}
      <div className="container" style={{ padding: '40px 20px 80px' }}>
        <div className="grid-3">
          <div className="card">
            <div style={{ fontSize: '40px', marginBottom: '16px' }}>🤖</div>
            <h3 style={{ fontSize: '20px', marginBottom: '12px' }}>AI Summaries</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.5' }}>
              Doctors receive smart pre-visit summaries highlighting chief complaints and suggested questions based on patient input.
            </p>
          </div>
          <div className="card">
            <div style={{ fontSize: '40px', marginBottom: '16px' }}>⚡</div>
            <h3 style={{ fontSize: '20px', marginBottom: '12px' }}>Instant Booking</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.5' }}>
              Real-time slot availability. Hold a slot securely and complete your booking in seconds.
            </p>
          </div>
          <div className="card">
            <div style={{ fontSize: '40px', marginBottom: '16px' }}>🔔</div>
            <h3 style={{ fontSize: '20px', marginBottom: '12px' }}>Smart Reminders</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.5' }}>
              Never miss an appointment with automated reminders and post-visit follow-up instructions.
            </p>
          </div>
        </div>
      </div>
      
      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border-color)', padding: '40px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <p>&copy; {new Date().getFullYear()} HealthBook. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default LandingPage;
