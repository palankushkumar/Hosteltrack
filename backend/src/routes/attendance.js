const express = require('express');
const { markAttendance, getAttendanceHistory, getTodayAttendance } = require('../controllers/attendanceController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.post('/mark', authenticateToken, markAttendance);
router.get('/history', authenticateToken, getAttendanceHistory);
router.get('/today', authenticateToken, getTodayAttendance);

module.exports = router;
