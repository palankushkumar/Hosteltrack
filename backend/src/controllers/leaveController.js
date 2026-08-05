const { pool } = require('../utils/database');

const createNotification = async (title, message, type = 'info') => {
  try {
    await pool.execute(
      'INSERT INTO notifications (title, message, type) VALUES (?, ?, ?)',
      [title, message, type]
    );
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

const getLeaveRequests = async (req, res) => {
  try {
    const { status } = req.query;
    let query = `SELECT lr.*, u.name, u.student_id, u.room_no, u.department
                 FROM leave_requests lr
                 JOIN users u ON lr.user_id = u.id`;
    const params = [];

    if (status && status !== 'all') {
      query += ' WHERE lr.status = ?';
      params.push(status);
    }

    query += ' ORDER BY lr.created_at DESC';

    const [leaves] = await pool.execute(query, params);
    res.status(200).json({ leaves });
  } catch (error) {
    console.error('Get leave requests error:', error);
    res.status(500).json({ message: 'Server error fetching leave requests' });
  }
};

const createLeaveRequest = async (req, res) => {
  try {
    const { reason, from_date, to_date } = req.body;
    const userId = req.user.userId;

    if (!reason || !from_date || !to_date) {
      return res.status(400).json({ message: 'Reason, from date, and to date are required' });
    }

    const [result] = await pool.execute(
      'INSERT INTO leave_requests (user_id, reason, from_date, to_date, status) VALUES (?, ?, ?, ?, ?)',
      [userId, reason, from_date, to_date, 'pending']
    );

    const [user] = await pool.execute('SELECT name FROM users WHERE id = ?', [userId]);
    const userName = user[0]?.name || 'A student';
    await createNotification(
      'New Leave Request',
      `${userName} has submitted a leave request`,
      'info'
    );

    res.status(201).json({ message: 'Leave request submitted', id: result.insertId });
  } catch (error) {
    console.error('Create leave request error:', error);
    res.status(500).json({ message: 'Server error submitting leave request' });
  }
};

const updateLeaveStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be "approved" or "rejected"' });
    }

    const [result] = await pool.execute(
      'UPDATE leave_requests SET status = ? WHERE id = ?',
      [status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    const [leave] = await pool.execute(
      'SELECT lr.*, u.name FROM leave_requests lr JOIN users u ON lr.user_id = u.id WHERE lr.id = ?',
      [id]
    );
    if (leave[0]) {
      await createNotification(
        `Leave ${status.charAt(0).toUpperCase() + status.slice(1)}`,
        `${leave[0].name}'s leave request has been ${status}`,
        status === 'approved' ? 'success' : 'alert'
      );
    }

    res.status(200).json({ message: `Leave request ${status}` });
  } catch (error) {
    console.error('Update leave status error:', error);
    res.status(500).json({ message: 'Server error updating leave status' });
  }
};

module.exports = { getLeaveRequests, createLeaveRequest, updateLeaveStatus };