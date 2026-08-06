const { pool } = require('../utils/database');
const { getLocalDateString } = require('../utils/dateUtils');

// Get dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    const today = getLocalDateString();

    // Get total students
    const [totalStudents] = await pool.execute(
      'SELECT COUNT(*) as count FROM users WHERE user_type = ?',
      ['student']
    );

    // Get present today
    const [presentToday] = await pool.execute(
      'SELECT COUNT(*) as count FROM attendance WHERE date = ? AND status = ?',
      [today, 'Present']
    );

    // Get absent today
    const [absentToday] = await pool.execute(
      'SELECT COUNT(*) as count FROM attendance WHERE date = ? AND status = ?',
      [today, 'Absent']
    );

    // Get pending leave requests
    const [pendingLeaves] = await pool.execute(
      'SELECT COUNT(*) as count FROM leave_requests WHERE status = ?',
      ['pending']
    );

    // Get recent activity
    const [recentActivity] = await pool.execute(
      `SELECT a.*, u.name, u.student_id 
       FROM attendance a 
       JOIN users u ON a.user_id = u.id 
       ORDER BY a.created_at DESC 
       LIMIT 10`
    );

    res.status(200).json({
      totalStudents: totalStudents[0].count,
      presentToday: presentToday[0].count,
      absentToday: absentToday[0].count,
      pendingLeaves: pendingLeaves[0].count,
      recentActivity
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Server error fetching dashboard stats' });
  }
};

// Get all students
const getAllStudents = async (req, res) => {
  try {
    const { search } = req.query;
    let query = 'SELECT id, name, email, student_id, department, year, room_no, user_type, created_at FROM users WHERE user_type = ?';
    const params = ['student'];

    if (search) {
      query += ' AND (name LIKE ? OR student_id LIKE ? OR email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const [students] = await pool.execute(query, params);
    res.status(200).json({ students });
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({ message: 'Server error fetching students' });
  }
};

// Get attendance report
const getAttendanceReport = async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || getLocalDateString();

    const [attendance] = await pool.execute(
      `SELECT a.*, u.name, u.student_id, u.department, u.room_no 
       FROM attendance a 
       JOIN users u ON a.user_id = u.id 
       WHERE a.date = ? 
       ORDER BY a.time DESC`,
      [targetDate]
    );

    // Calculate statistics
    const presentCount = attendance.filter(a => a.status === 'Present').length;
    const absentCount = attendance.filter(a => a.status === 'Absent').length;
    const totalCount = attendance.length;
    const attendanceRate = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

    res.status(200).json({
      attendance,
      statistics: {
        present: presentCount,
        absent: absentCount,
        total: totalCount,
        rate: attendanceRate
      }
    });
  } catch (error) {
    console.error('Attendance report error:', error);
    res.status(500).json({ message: 'Server error fetching attendance report' });
  }
};

const exportAttendanceCSV = async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || getLocalDateString();

    const [attendance] = await pool.execute(
      `SELECT u.student_id, u.name, u.department, u.room_no, 
              a.time, a.status, a.latitude, a.longitude
       FROM attendance a
       JOIN users u ON a.user_id = u.id
       WHERE a.date = ?
       ORDER BY a.time DESC`,
      [targetDate]
    );

    const header = 'Student ID,Name,Department,Room,Time,Status,Latitude,Longitude\n';
    const rows = attendance.map(a =>
      `${a.student_id},"${a.name}",${a.department || ''},${a.room_no || ''},${a.time},${a.status},${a.latitude},${a.longitude}`
    ).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=attendance-${targetDate}.csv`);
    res.status(200).send(header + rows);
  } catch (error) {
    console.error('Export CSV error:', error);
    res.status(500).json({ message: 'Server error exporting attendance' });
  }
};

const addStudent = async (req, res) => {
  try {
    const { name, email, password, studentId, department, year, roomNo } = req.body;

    if (!name || !email || !password || !studentId) {
      return res.status(400).json({ message: 'Name, email, password, and student ID are required' });
    }

    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.execute(
      'INSERT INTO users (name, email, password, student_id, user_type, department, year, room_no) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, email, hashedPassword, studentId, 'student', department || null, year || null, roomNo || null]
    );

    res.status(201).json({ message: 'Student added successfully', id: result.insertId });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Email or student ID already exists' });
    }
    console.error('Add student error:', error);
    res.status(500).json({ message: 'Server error adding student' });
  }
};

module.exports = {
  getDashboardStats,
  getAllStudents,
  getAttendanceReport,
  exportAttendanceCSV,
  addStudent
};
