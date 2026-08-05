const express = require('express');
const { getLeaveRequests, createLeaveRequest, updateLeaveStatus } = require('../controllers/leaveController');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, requireRole('warden'), getLeaveRequests);
router.post('/', authenticateToken, createLeaveRequest);
router.patch('/:id/status', authenticateToken, requireRole('warden'), updateLeaveStatus);

module.exports = router;