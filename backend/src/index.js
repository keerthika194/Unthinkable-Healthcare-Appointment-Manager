const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const { initSchema, db } = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const startScheduler = require('./services/schedulerService');
const bcrypt = require('bcryptjs');

// Import routes
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const doctorRoutes = require('./routes/doctors');
const appointmentRoutes = require('./routes/appointments');
const notesRoutes = require('./routes/notes');

const app = express();

// Middleware
app.use(cors({ origin: env.FRONTEND_URL }));
app.use(express.json());

// Initialize Database
console.log('Initializing database schema...');
initSchema();

// Seed default admin
const seedAdmin = async () => {
  const existingAdmin = db.prepare("SELECT id FROM users WHERE email = 'admin@healthcare.com'").get();
  if (!existingAdmin) {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('Admin@123', salt);
    db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES ('Admin', 'admin@healthcare.com', ?, 'admin')").run(hash);
    console.log('Default admin created (admin@healthcare.com).');
  }
};
seedAdmin().catch(console.error);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api', notesRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: env.APP_NAME, timestamp: new Date().toISOString() });
});

// Fallback root
app.get('/', (req, res) => {
  res.json({ message: `Welcome to ${env.APP_NAME} API. Visit /api/health for status.` });
});

// Error handling middleware (should be last)
app.use(errorHandler);

// Start server
app.listen(env.PORT, () => {
  console.log(`Server running on port ${env.PORT}`);
  // Start cron jobs
  startScheduler();
});
