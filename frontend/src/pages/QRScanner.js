import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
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
  const [scanMode, setScanMode] = useState('manual');
  const [cameraActive, setCameraActive] = useState(false);
  const readerRef = useRef(null);

  useEffect(() => {
    generateQRCode();
    return () => { stopCamera(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!cameraActive) return;
    let cancelled = false;
    const init = async () => {
      try {
        const reader = new Html5Qrcode('qr-reader');
        readerRef.current = reader;
        await reader.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            reader.stop().catch(() => {});
            setCameraActive(false);
            setScanMode('done');
            onScanSuccess(decodedText);
          },
          () => {}
        );
      } catch {
        if (!cancelled) {
          setMessage('Camera access denied or not available. Use manual entry instead.');
          setMessageType('error');
          setCameraActive(false);
        }
      }
    };
    init();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraActive]);

  const generateQRCode = async () => {
    try {
      setLoading(true);
      const response = await qrAPI.generate();
      setGeneratedQR(response.data);
      setMessage('QR Code generated!');
      setMessageType('success');
    } catch {
      setMessage('Failed to generate QR code');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const startCamera = () => {
    setScanMode('camera');
    setCameraActive(true);
  };

  const stopCamera = async () => {
    setCameraActive(false);
    if (readerRef.current) {
      try { await readerRef.current.stop(); } catch {}
      readerRef.current = null;
    }
  };

  const onScanSuccess = async (decodedText) => {
    setQrData(decodedText);
    setMessage('QR Code scanned! Getting location...');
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
        qrData, latitude: location.latitude, longitude: location.longitude
      });
      const { attendance } = response.data;
      setMessage(
        `Attendance marked as ${attendance.status}! ` +
        (attendance.status === 'Present' ? 'Within hostel range.' : 'Outside hostel range.')
      );
      setMessageType('success');
      setTimeout(() => resetScanner(), 3000);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to mark attendance');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const resetScanner = () => {
    stopCamera();
    setQrData('');
    setLocation(null);
    setMessage('');
    setMessageType('');
    setScanMode('manual');
    generateQRCode();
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
                <p className="expiry-info">Expires in: {Math.ceil((new Date(generatedQR.expiresAt) - new Date()) / 1000)}s</p>
              </div>
            )}

            <div className="scan-mode-toggle">
              <button className={`mode-btn ${scanMode === 'camera' ? 'active' : ''}`} onClick={startCamera} disabled={cameraActive}>
                {cameraActive ? 'Scanning...' : 'Scan with Camera'}
              </button>
              <button className={`mode-btn ${scanMode === 'manual' ? 'active' : ''}`} onClick={() => { stopCamera(); setScanMode('manual'); }}>
                Enter Manually
              </button>
            </div>

            {scanMode === 'camera' && (
              <div className="camera-section">
                <div id="qr-reader" className="qr-reader-container"></div>
                <button className="cancel-camera-btn" onClick={stopCamera}>Cancel Camera</button>
              </div>
            )}

            {scanMode === 'manual' && (
              <div className="manual-input-section">
                <h3>Enter QR Code Manually:</h3>
                <input type="text" value={qrData} onChange={e => setQrData(e.target.value)} placeholder="Paste QR code data" className="qr-input" />
                <button onClick={() => onScanSuccess(qrData.trim())} disabled={!qrData.trim() || loading} className="submit-code-btn">
                  Submit Code
                </button>
              </div>
            )}

            <div className="refresh-section">
              <button onClick={generateQRCode} disabled={loading} className="refresh-btn">
                {loading ? 'Generating...' : 'Generate New QR Code'}
              </button>
            </div>
          </div>
        )}

        {qrData && scanMode === 'done' && (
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

            {message && <div className={`message ${messageType}`}>{message}</div>}

            <div className="action-buttons">
              {!location && (
                <button onClick={getLocation} disabled={loading} className="location-btn">
                  {loading ? 'Getting Location...' : 'Get Location'}
                </button>
              )}
              {location && (
                <button onClick={markAttendance} disabled={loading} className="mark-btn">
                  {loading ? 'Marking...' : 'Mark Attendance'}
                </button>
              )}
              <button onClick={resetScanner} className="reset-btn">Reset</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QRScanner;