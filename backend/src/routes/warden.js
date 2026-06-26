const express = require('express');
const { getDashboardStats, getAllStudents, getAttendanceReport } = require('../controllers/wardenController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get dashboard statistics
router.get('/dashboard', authenticateToken, getDashboardStats);

// Get all students
router.get('/students', authenticateToken, getAllStudents);

// Get attendance report
router.get('/attendance-report', authenticateToken, getAttendanceReport);

module.exports = router;
