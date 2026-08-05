const express = require('express');
const { getDashboardStats, getAllStudents, getAttendanceReport, exportAttendanceCSV, addStudent } = require('../controllers/wardenController');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/dashboard', authenticateToken, requireRole('warden'), getDashboardStats);
router.get('/students', authenticateToken, requireRole('warden'), getAllStudents);
router.get('/attendance-report', authenticateToken, requireRole('warden'), getAttendanceReport);
router.get('/attendance/export', authenticateToken, requireRole('warden'), exportAttendanceCSV);
router.post('/students', authenticateToken, requireRole('warden'), addStudent);

module.exports = router;
