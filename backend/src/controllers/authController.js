const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../config/database');
const env = require('../config/env');
const calendarService = require('../services/calendarService');

exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }
    if (role !== 'patient') {
      return res.status(403).json({ success: false, message: 'Only patient role can be registered via this endpoint' });
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const info = db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(name, email, password_hash, role);
    const newUser = { id: info.lastInsertRowid, name, email, role };

    const token = jwt.sign(newUser, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
    res.status(201).json({ success: true, message: 'Registered successfully', data: { user: newUser, token } });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Missing email or password' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const payload = { id: user.id, name: user.name, email: user.email, role: user.role };
    const token = jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });

    res.json({ success: true, message: 'Login successful', data: { user: payload, token } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = db.prepare('SELECT id, name, email, role, created_at, (CASE WHEN google_refresh_token IS NOT NULL THEN 1 ELSE 0 END) as is_calendar_connected FROM users WHERE id = ?').get(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    let doctorProfile = null;
    if (user.role === 'doctor') {
      doctorProfile = db.prepare('SELECT * FROM doctor_profiles WHERE user_id = ?').get(user.id);
    }

    res.json({ success: true, data: { user, doctorProfile } });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

exports.connectCalendar = (req, res) => {
  const url = calendarService.getOAuthUrl();
  res.redirect(url);
};

exports.calendarCallback = async (req, res) => {
  try {
    const { code, state } = req.query; 
    if (!code) return res.status(400).send('No code provided');

    if (!state) return res.status(400).send('No state/token provided');
    
    let decoded;
    try {
      decoded = jwt.verify(state, env.JWT_SECRET);
    } catch (err) {
      return res.status(401).send('Invalid token in state');
    }

    const tokens = await calendarService.exchangeCode(code);
    if (tokens.refresh_token) {
      db.prepare('UPDATE users SET google_refresh_token = ? WHERE id = ?').run(tokens.refresh_token, decoded.id);
    }

    res.send('Calendar connected successfully! You can close this window.');
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).send('Calendar connection failed');
  }
};
