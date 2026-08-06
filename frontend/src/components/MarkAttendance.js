import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { attendanceAPI } from '../services/api';
import { getCurrentPosition, formatCoordinates } from '../utils/gpsUtils';

const MarkAttendance = ({ onMarked }) => {
  const [qrData, setQrData] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [scanMode, setScanMode] = useState('manual');
  const [cameraActive, setCameraActive] = useState(false);
  const readerRef = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (readerRef.current) {
        try { readerRef.current.stop(); } catch {}
        readerRef.current = null;
      }
    };
  }, []);

  const safeSet = useCallback((fn, value) => {
    if (mountedRef.current) fn(value);
  }, []);

  const getLocation = async () => {
    setLoading(true);
    try {
      const position = await getCurrentPosition();
      safeSet(setLocation, position);
      safeSet(setMessage, 'Location captured! Ready to mark attendance.');
      safeSet(setMessageType, 'success');
    } catch (error) {
      safeSet(setMessage, error.message);
      safeSet(setMessageType, 'error');
    } finally {
      safeSet(setLoading, false);
    }
  };

  const onScanSuccess = useCallback(async (decodedText) => {
    safeSet(setQrData, decodedText);
    safeSet(setScanMode, 'done');
    safeSet(setMessage, 'QR Code captured! Getting your location...');
    safeSet(setMessageType, 'success');
    await getLocation();
  }, [safeSet]);

  // Start camera only after the reader div has been rendered
  useEffect(() => {
    if (scanMode !== 'camera') return;

    let reader = null;
    try {
      reader = new Html5Qrcode('dash-qr-reader');
      readerRef.current = reader;
      reader.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          if (readerRef.current === reader) {
            reader.stop()
              .then(() => {
                if (mountedRef.current) {
                  readerRef.current = null;
                  setCameraActive(false);
                  setScanMode('done');
                  onScanSuccess(decodedText);
                }
              })
              .catch(() => {});
          }
        },
        () => {}
      ).catch(() => {
        safeSet(setMessage, 'Camera access denied. Use manual entry instead.');
        safeSet(setMessageType, 'error');
        safeSet(setCameraActive, false);
        safeSet(setScanMode, 'manual');
      });
    } catch {
      safeSet(setMessage, 'Camera access denied. Use manual entry instead.');
      safeSet(setMessageType, 'error');
      safeSet(setCameraActive, false);
      safeSet(setScanMode, 'manual');
    }

    return () => {
      if (reader) {
        try { reader.stop().catch(() => {}); } catch {}
        readerRef.current = null;
      }
    };
  }, [scanMode, onScanSuccess, safeSet]);

  const startCamera = () => {
    setMessage('');
    setMessageType('');
    setCameraActive(true);
    setScanMode('camera');
  };

  const stopCamera = () => {
    setCameraActive(false);
    setScanMode('manual');
  };

  const markAttendance = async () => {
    if (!qrData || !location) {
      setMessage('Please scan a QR code and enable location first');
      setMessageType('error');
      return;
    }

    setLoading(true);
    try {
      const response = await attendanceAPI.mark({
        qrData, latitude: location.latitude, longitude: location.longitude
      });
      const { attendance } = response.data;
      safeSet(setMessage,
        `Attendance marked as ${attendance.status}! ` +
        (attendance.status === 'Present' ? 'You are within hostel range.' : 'You are outside hostel range.')
      );
      safeSet(setMessageType, 'success');
      if (onMarked) onMarked();
      setTimeout(() => { if (mountedRef.current) resetScanner(); }, 3500);
    } catch (error) {
      safeSet(setMessage, error.response?.data?.message || 'Failed to mark attendance');
      safeSet(setMessageType, 'error');
    } finally {
      safeSet(setLoading, false);
    }
  };

  const resetScanner = () => {
    stopCamera();
    setQrData('');
    setManualCode('');
    setLocation(null);
    setMessage('');
    setMessageType('');
    setScanMode('manual');
  };

  return (
    <div className="mark-attendance">
      <div className="mark-scan-header">
        <p>Scan the QR code displayed by the warden to mark your attendance.</p>
      </div>

      {!qrData && (
        <div className="mark-scanner-content">
          <div className="scan-mode-toggle">
            <button
              className={`mode-btn ${scanMode === 'camera' ? 'active' : ''}`}
              onClick={startCamera}
              disabled={cameraActive}
            >
              {cameraActive ? 'Scanning...' : 'Scan with Camera'}
            </button>
            <button
              className={`mode-btn ${scanMode === 'manual' ? 'active' : ''}`}
              onClick={() => { stopCamera(); setScanMode('manual'); }}
            >
              Enter Manually
            </button>
          </div>

          {scanMode === 'camera' && (
            <div className="camera-section">
              <div id="dash-qr-reader" className="qr-reader-container"></div>
              <button className="cancel-camera-btn" onClick={stopCamera}>Cancel Camera</button>
            </div>
          )}

          {scanMode === 'manual' && (
            <div className="manual-input-section">
              <label>Paste the QR code data from the warden's QR code:</label>
              <input
                type="text"
                value={manualCode}
                onChange={e => setManualCode(e.target.value)}
                placeholder="Paste the QR code data here"
                className="qr-input"
              />
              <button
                onClick={() => {
                  const code = manualCode.trim();
                  if (!code) return;
                  setManualCode('');
                  onScanSuccess(code);
                }}
                disabled={!manualCode.trim() || loading}
                className="submit-code-btn"
              >
                Submit Code
              </button>
            </div>
          )}
        </div>
      )}

      {qrData && scanMode === 'done' && (
        <div className="mark-scan-result">
          <div className="result-section">
            <h4>QR Code Data:</h4>
            <p className="qr-data">{qrData}</p>
          </div>

          {location && (
            <div className="result-section">
              <h4>Your Location:</h4>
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
  );
};

export default MarkAttendance;
