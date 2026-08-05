import React, { useState } from 'react';
import { useAuth } from '../utils/AuthContext';
import MarkAttendance from '../components/MarkAttendance';
import { attendanceAPI } from '../services/api';
import './QRScanner.css';

const QRScanner = () => {
  const [refreshKey, setRefreshKey] = useState(0);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const { user } = useAuth();

  const handleMarked = async () => {
    try {
      const res = await attendanceAPI.getToday();
      setTodayAttendance(res.data);
    } catch {}
    setRefreshKey(k => k + 1);
  };

  return (
    <div className="qr-scanner-container">
      <div className="scanner-card">
        <h1 className="scanner-title">Mark Attendance</h1>
        <p className="scanner-subtitle">Scan the QR code displayed by the warden</p>
        <p className="scanner-user">Student: {user?.name}</p>

        {todayAttendance?.marked ? (
          <div className="scanner-already-marked">
            <p>Attendance already marked today as{' '}
              <strong>{todayAttendance.attendance?.status}</strong> at {todayAttendance.attendance?.time}
            </p>
          </div>
        ) : (
          <MarkAttendance key={refreshKey} onMarked={handleMarked} />
        )}
      </div>
    </div>
  );
};

export default QRScanner;