import React, { useState, useEffect } from 'react';
import { attendanceAPI } from '../services/api';
import { useAuth } from '../utils/AuthContext';
import './Dashboard.css';

const Dashboard = () => {
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { user } = useAuth();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      // Get today's attendance
      try {
        const todayResponse = await attendanceAPI.getToday();
        setTodayAttendance(todayResponse.data);
      } catch (err) {
        console.log('No attendance for today yet:', err.message);
        setTodayAttendance({ marked: false });
      }

      // Get history and statistics
      try {
        const historyResponse = await attendanceAPI.getHistory({ limit: 30 });
        const {
          attendance,
          statistics: stats
        } = historyResponse.data;
        setAttendanceHistory(attendance || []);
        setStatistics(stats || { total_days: 0, present_days: 0, absent_days: 0 });
      } catch (err) {
        console.log('No attendance history yet:', err.message);
        setAttendanceHistory([]);
        setStatistics({ total_days: 0, present_days: 0, absent_days: 0 });
      }

    } catch (error) {
      setError('Failed to fetch dashboard data');
      console.error('Dashboard error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);

    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    return timeString.substring(0, 5);
  };

  const getStatusColor = (status) => {
    return status === 'Present' ? '#28a745' : '#dc3545';
  };

  const getAttendancePercentage = () => {
    if (!statistics || statistics.total_days === 0) return 0;

    return Math.round(
      (statistics.present_days / statistics.total_days) * 100
    );
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">

      <header className="dashboard-header">
      </header>

      <main className="dashboard-main">

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {/* Student Profile Section */}

        <div className="student-profile-card">

          <div className="profile-left">
           
           <img
              src={
                user?.photo ||
                "/newhtml.jpg"
              }
              alt="student"
              className="student-photo"
            />
             
          </div>

          <div className="profile-right">

            <h2>{user?.name || 'Student Name'}</h2>

            <div className="profile-details">

              <div className="detail-box">
                <span className="label">Roll No</span>
                <span>{user?.roll_no || '09-CSE-2023'}</span>
              </div>

              <div className="detail-box">
                <span className="label">Department</span>
                <span>
                  {user?.department || 'Computer Science Engineering'}
                </span>
              </div>

              <div className="detail-box">
                <span className="label">Year</span>
                <span>{user?.year || '3rd Year'}</span>
              </div>

              <div className="detail-box">
                <span className="label">Hostel</span>
                <span>{user?.hostel || 'Boys Hostel - A Block'}</span>
              </div>

              <div className="detail-box">
                <span className="label">Room No</span>
                <span>{user?.room_no || 'A-201'}</span>
              </div>

              <div className="detail-box">
                <span className="label">Email</span>
                <span>{user?.email}</span>
              </div>

            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="stats-grid">

          <div className="stat-card">
            <h3>Total Days</h3>
            <p className="stat-value">
              {statistics?.total_days || 0}
            </p>
          </div>

          <div className="stat-card present">
            <h3>Present Days</h3>
            <p className="stat-value">
              {statistics?.present_days || 0}
            </p>
          </div>

          <div className="stat-card absent">
            <h3>Absent Days</h3>
            <p className="stat-value">
              {statistics?.absent_days || 0}
            </p>
          </div>

          <div className="stat-card percentage">
            <h3>Attendance %</h3>
            <p className="stat-value">
              {getAttendancePercentage()}%
            </p>
          </div>

        </div>

        {/* Today's Status */}
        <div className="today-status">
          <h2>Today's Status</h2>

          {todayAttendance?.marked ? (
            <div className="status-marked">
              <p>
                Attendance marked as{' '}
                <span
                  style={{
                    color: getStatusColor(
                      todayAttendance.attendance?.status
                    )
                  }}
                >
                  {todayAttendance.attendance?.status}
                </span>
              </p>
              <p>
                Time: {formatTime(todayAttendance.attendance?.time)}
              </p>
            </div>
          ) : (
            <div className="status-pending">
              <p>Attendance not marked yet for today</p>
              <a href="/scanner" className="scan-now-btn">
                Mark Attendance Now
              </a>
            </div>
          )}
        </div>

        {/* Attendance History */}

        <div className="attendance-history">

          <h2>Attendance History</h2>

          {attendanceHistory.length > 0 ? (

            <div className="history-table">

              <div className="table-header">
                <div>Date</div>
                <div>Time</div>
                <div>Status</div>
                <div>Location</div>
              </div>

              {attendanceHistory.map((record) => (

                <div
                  key={record.id}
                  className="table-row"
                >

                  <div>
                    {formatDate(record.date)}
                  </div>

                  <div>
                    {formatTime(record.time)}
                  </div>

                  <div>

                    <span
                      className="status-badge"
                      style={{
                        backgroundColor:
                          getStatusColor(record.status)
                      }}
                    >
                      {record.status}
                    </span>

                  </div>

                  <div className="location">

                    {record.latitude?.toFixed(4) || 'N/A'},
                    {' '}
                    {record.longitude?.toFixed(4) || 'N/A'}

                  </div>

                </div>

              ))}

            </div>

          ) : (

            <p className="no-history">
              No attendance records found
            </p>

          )}

        </div>

      </main>
    </div>
  );
};

export default Dashboard;