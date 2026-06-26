const express = require('express');
const { generateQRCode, validateQRCode } = require('../controllers/qrController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Generate QR code (protected route)
router.get('/generate', authenticateToken, generateQRCode);

// Validate QR code (protected route)
router.post('/validate', authenticateToken, validateQRCode);

module.exports = router;
