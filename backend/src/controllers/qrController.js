const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../utils/database');

// Generate dynamic QR code
const generateQRCode = async (req, res) => {
  try {
    // Clean up expired QR codes
    await pool.execute(
      'DELETE FROM qr_codes WHERE expires_at < NOW()'
    );

    // Check if there's an active QR code
    const [activeCodes] = await pool.execute(
      'SELECT * FROM qr_codes WHERE is_active = TRUE AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1'
    );

    let qrData;
    
    if (activeCodes.length > 0) {
      // Use existing active QR code
      qrData = activeCodes[0].code_data;
    } else {
      // Generate new QR code
      qrData = uuidv4();
      const expiresAt = new Date(Date.now() + 60000); // 60 seconds from now
      
      // Insert new QR code into database
      await pool.execute(
        'INSERT INTO qr_codes (code_data, expires_at, is_active) VALUES (?, ?, TRUE)',
        [qrData, expiresAt]
      );
    }

    // Generate QR code image
    const qrCodeDataURL = await QRCode.toDataURL(qrData, {
      width: 256,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    res.status(200).json({
      message: 'QR code generated successfully',
      qrCode: qrCodeDataURL,
      qrData: qrData,
      expiresAt: new Date(Date.now() + 60000)
    });
  } catch (error) {
    console.error('QR Code generation error:', error);
    res.status(500).json({ message: 'Server error generating QR code' });
  }
};

// Validate QR code
const validateQRCode = async (req, res) => {
  try {
    const { qrData } = req.body;

    if (!qrData) {
      return res.status(400).json({ message: 'QR data is required' });
    }

    // Check if QR code exists and is valid
    const [qrCodes] = await pool.execute(
      'SELECT * FROM qr_codes WHERE code_data = ? AND is_active = TRUE AND expires_at > NOW()',
      [qrData]
    );

    if (qrCodes.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired QR code' });
    }

    // Mark QR code as used (optional - prevents multiple uses)
    await pool.execute(
      'UPDATE qr_codes SET is_active = FALSE WHERE code_data = ?',
      [qrData]
    );

    res.status(200).json({
      message: 'QR code validated successfully',
      valid: true
    });
  } catch (error) {
    console.error('QR Code validation error:', error);
    res.status(500).json({ message: 'Server error validating QR code' });
  }
};

module.exports = {
  generateQRCode,
  validateQRCode
};
