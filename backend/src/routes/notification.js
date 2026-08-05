const express = require('express');
const { getNotifications, markAsRead } = require('../controllers/notificationController');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, requireRole('warden'), getNotifications);
router.patch('/:id/read', authenticateToken, requireRole('warden'), markAsRead);

module.exports = router;