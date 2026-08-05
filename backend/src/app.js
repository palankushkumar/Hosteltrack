const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Database functions
const { testConnection, initializeDatabase } = require('./utils/database');

// Import routes
const authRoutes = require('./routes/auth');
const qrRoutes = require('./routes/qr');
const attendanceRoutes = require('./routes/attendance');
const wardenRoutes = require('./routes/warden');
const leaveRoutes = require('./routes/leave');
const notificationRoutes = require('./routes/notification');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Test Route
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'API is working successfully'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/qr', qrRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/warden', wardenRoutes);
app.use('/api/leave', leaveRoutes);
app.use('/api/notifications', notificationRoutes);

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const { pool } = require('./utils/database');
    const connection = await pool.getConnection();
    connection.release();
    res.status(200).json({
      message: 'Hostel Attendance System API is running',
      database: 'connected',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      message: 'Hostel Attendance System API is running',
      database: 'disconnected',
      timestamp: new Date().toISOString()
    });
  }
});

// Serve the built frontend (production)
const frontendBuildPath = path.join(__dirname, '..', '..', 'frontend', 'build');
const isProduction = process.env.NODE_ENV === 'production';

if (isProduction) {
  // Static assets from the React build
  app.use(express.static(frontendBuildPath));

  // SPA fallback: serve index.html for all non-API routes
  app.get(/^(?!\/api(\/|$)).*/, (req, res) => {
    res.sendFile(path.join(frontendBuildPath, 'index.html'));
  });
}

// 404 handler for API routes
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'API endpoint not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);
  res.status(500).json({ message: 'Internal server error' });
});

// Export app for server.js to use
module.exports = app;