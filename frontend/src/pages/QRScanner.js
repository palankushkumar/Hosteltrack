import React, { useState, useEffect } from 'react';
import { qrAPI, attendanceAPI } from '../services/api';
import { getCurrentPosition, formatCoordinates } from '../utils/gpsUtils';
import './QRScanner.css';

const QRScanner = () => {
  const [qrData, setQrData] = useState('');
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [generatedQR, setGeneratedQR] = useState(null);

  useEffect(() => {
    generateQRCode();
  }, []);

  const generateQRCode = async () => {
    try {
      setLoading(true);
      const response = await qrAPI.generate();
      setGeneratedQR(response.data);
      setMessage('QR Code generated! You can scan it or enter the code manually.');
      setMessageType('success');
    } catch (error) {
      setMessage('Failed to generate QR code. You can still enter a code manually.');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const onScanSuccess = async (decodedText) => {
    setQrData(decodedText);
    setMessage('QR Code scanned successfully! Getting location...');
    setMessageType('success');
    
    await getLocation();
  };

  const getLocation = async () => {
    setLoading(true);
    try {
      const position = await getCurrentPosition();
      setLocation(position);
      setMessage('Location captured! Ready to mark attendance.');
      setMessageType('success');
    } catch (error) {
      setMessage(error.message);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const markAttendance = async () => {
    if (!qrData || !location) {
      setMessage('Please scan QR code and enable location first');
      setMessageType('error');
      return;
    }

    setLoading(true);
    try {
      const response = await attendanceAPI.mark({
        qrData,
        latitude: location.latitude,
        longitude: location.longitude
      });

      const { attendance } = response.data;
      
      setMessage(
        `Attendance marked as ${attendance.status}! ` +
        (attendance.status === 'Present' ? 'You are within hostel range.' : 'You are outside hostel range.')
      );
      setMessageType('success');
      
      // Reset after successful attendance
      setTimeout(() => {
        resetScanner();
      }, 3000);
      
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to mark attendance');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const resetScanner = () => {
    setQrData('');
    setLocation(null);
    setMessage('');
    setMessageType('');
    generateQRCode();
  };

  const handleManualInput = (e) => {
    setQrData(e.target.value);
  };

  const submitManualCode = () => {
    if (qrData.trim()) {
      onScanSuccess(qrData.trim());
    }
  };

  return (
    <div className="qr-scanner-container">
      <div className="scanner-card">
        <h1 className="scanner-title">Mark Attendance</h1>
        
        {!qrData && (
          <div className="scanner-content">
            {generatedQR && (
              <div className="qr-display">
                <h3>Generated QR Code:</h3>
                <img src={generatedQR.qrCode} alt="QR Code" className="qr-image" />
                <p className="qr-code-text">{generatedQR.qrData}</p>
                <p className="expiry-info">Expires in: {Math.ceil((new Date(generatedQR.expiresAt) - new Date()) / 1000)} seconds</p>
              </div>
            )}

            <div className="manual-input-section">
              <h3>Or Enter QR Code Manually:</h3>
              <input
                type="text"
                value={qrData}
                onChange={handleManualInput}
                placeholder="Enter QR code data"
                className="qr-input"
              />
              <button 
                onClick={submitManualCode} 
                disabled={!qrData.trim() || loading}
                className="submit-code-btn"
              >
                Submit Code
              </button>
            </div>

            <div className="refresh-section">
              <button onClick={generateQRCode} disabled={loading} className="refresh-btn">
                {loading ? 'Generating...' : 'Generate New QR Code'}
              </button>
            </div>
          </div>
        )}

        {qrData && (
          <div className="scan-result">
            <div className="result-section">
              <h3>QR Code Data:</h3>
              <p className="qr-data">{qrData}</p>
            </div>

            {location && (
              <div className="result-section">
                <h3>Location:</h3>
                <p>{formatCoordinates(location.latitude, location.longitude)}</p>
                <p className="accuracy">Accuracy: ±{location.accuracy.toFixed(0)}m</p>
              </div>
            )}

            {message && (
              <div className={`message ${messageType}`}>
                {message}
              </div>
            )}

            <div className="action-buttons">
              {!location && (
                <button 
                  onClick={getLocation} 
                  disabled={loading}
                  className="location-btn"
                >
                  {loading ? 'Getting Location...' : 'Get Location'}
                </button>
              )}

              {location && (
                <button 
                  onClick={markAttendance} 
                  disabled={loading}
                  className="mark-btn"
                >
                  {loading ? 'Marking Attendance...' : 'Mark Attendance'}
                </button>
              )}

              <button onClick={resetScanner} className="reset-btn">
                Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QRScanner;
