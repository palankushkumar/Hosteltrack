const { pool } = require('../utils/database');
const { isWithinHostelRange, getHostelCoordinates } = require('../utils/gpsUtils');
const { getLocalDateString } = require('../utils/dateUtils');

// Mark attendance
const markAttendance = async (req, res) => {
  try {
    const { qrData, latitude, longitude } = req.body;
    const userId = req.user.userId;
    const studentId = req.user.studentId;

    // Validate input
    if (!qrData || !latitude || !longitude) {
      return res.status(400).json({ message: 'QR data and GPS coordinates are required' });
    }

    // Validate QR code
    const [qrCodes] = await pool.execute(
      'SELECT * FROM qr_codes WHERE code_data = ? AND is_active = TRUE AND expires_at > NOW()',
      [qrData]
    );

    if (qrCodes.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired QR code' });
    }

    // Get hostel coordinates
    const hostelCoords = getHostelCoordinates();

    // Check if user is within hostel range
    const isInRange = isWithinHostelRange(
      parseFloat(latitude),
      parseFloat(longitude),
      hostelCoords.lat,
      hostelCoords.lng,
      hostelCoords.radius
    );

    const status = isInRange ? 'Present' : 'Absent';

    // Check if attendance already marked for today
    const now = new Date();
    const today = getLocalDateString(now);
    const [existingAttendance] = await pool.execute(
      'SELECT id FROM attendance WHERE user_id = ? AND date = ?',
      [userId, today]
    );

    if (existingAttendance.length > 0) {
      return res.status(400).json({ message: 'Attendance already marked for today' });
    }

    // Mark attendance
    const date = today;
    const time = now.toTimeString().split(' ')[0];

    const [result] = await pool.execute(
      'INSERT INTO attendance (user_id, student_id, date, time, latitude, longitude, status, qr_code_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [userId, studentId, date, time, latitude, longitude, status, qrData]
    );

    res.status(201).json({
      message: 'Attendance marked successfully',
      attendance: {
        id: result.insertId,
        date,
        time,
        latitude,
        longitude,
        status,
        distance: isInRange ? 'Within range' : 'Outside range'
      }
    });
  } catch (error) {
    console.error('Attendance marking error:', error);
    res.status(500).json({ message: 'Server error marking attendance' });
  }
};

// Get attendance history
const getAttendanceHistory = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { limit = 30, offset = 0 } = req.query;
    const limitNum = Math.max(1, Math.min(parseInt(limit) || 30, 100));
    const offsetNum = Math.max(0, parseInt(offset) || 0);

    const [attendance] = await pool.execute(
      `SELECT id, date, time, latitude, longitude, status, qr_code_data, created_at 
       FROM attendance 
       WHERE user_id = ? 
       ORDER BY date DESC, time DESC 
       LIMIT ${limitNum} OFFSET ${offsetNum}`,
      [userId]
    );

    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total FROM attendance WHERE user_id = ?',
      [userId]
    );
    const totalRecords = countResult[0].total;

    const [stats] = await pool.execute(
      `SELECT 
        COUNT(*) as total_days,
        SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present_days,
        SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) as absent_days
       FROM attendance 
       WHERE user_id = ?`,
      [userId]
    );

    res.status(200).json({
      attendance,
      statistics: stats[0],
      pagination: {
        total: totalRecords,
        limit: limitNum,
        offset: offsetNum,
        hasMore: offsetNum + limitNum < totalRecords
      }
    });
  } catch (error) {
    console.error('Attendance history error:', error);
    res.status(500).json({ message: 'Server error fetching attendance history' });
  }
};

// Get today's attendance status
const getTodayAttendance = async (req, res) => {
  try {
    const userId = req.user.userId;
    const today = getLocalDateString();

    const [attendance] = await pool.execute(
      'SELECT * FROM attendance WHERE user_id = ? AND date = ?',
      [userId, today]
    );

    if (attendance.length === 0) {
      return res.status(200).json({
        marked: false,
        message: 'Attendance not marked yet for today'
      });
    }

    res.status(200).json({
      marked: true,
      attendance: attendance[0]
    });
  } catch (error) {
    console.error('Today attendance error:', error);
    res.status(500).json({ message: 'Server error fetching today\'s attendance' });
  }
};

module.exports = {
  markAttendance,
  getAttendanceHistory,
  getTodayAttendance
};
