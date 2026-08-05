import React, { useState, useEffect, useCallback } from 'react';
import { attendanceAPI, leaveAPI } from '../services/api';
import { useAuth } from '../utils/AuthContext';
import MarkAttendance from '../components/MarkAttendance';
import './Dashboard.css';

const Dashboard = () => {
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const pageSize = 30;

  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ reason: '', from_date: '', to_date: '' });
  const [leaveMsg, setLeaveMsg] = useState('');

  const { user } = useAuth();

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      if (page === 0) {
        try {
          const todayResponse = await attendanceAPI.getToday();
          setTodayAttendance(todayResponse.data);
        } catch (err) {
          setTodayAttendance({ marked: false });
        }
      }

      try {
        const historyResponse = await attendanceAPI.getHistory({ limit: pageSize, offset: page * pageSize });
        const { attendance, statistics: stats, pagination } = historyResponse.data;
        setAttendanceHistory(prev => page === 0 ? (attendance || []) : [...prev, ...(attendance || [])]);
        setStatistics(stats || { total_days: 0, present_days: 0, absent_days: 0 });
        setHasMore(pagination?.hasMore || false);
      } catch (err) {
        if (page === 0) {
          setAttendanceHistory([]);
          setStatistics({ total_days: 0, present_days: 0, absent_days: 0 });
        }
      }

    } catch (error) {
      setError('Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleAttendanceMarked = useCallback(() => {
    setPage(0);
    fetchDashboardData();
  }, [fetchDashboardData]);

  const submitLeaveRequest = async (e) => {
    e.preventDefault();
    try {
      await leaveAPI.create(leaveForm);
      setLeaveMsg('Leave request submitted successfully!');
      setShowLeaveForm(false);
      setLeaveForm({ reason: '', from_date: '', to_date: '' });
    } catch (error) {
      setLeaveMsg(error.response?.data?.message || 'Failed to submit leave request');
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
                <span>{user?.studentId || '09-CSE-2023'}</span>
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
                <span>{user?.roomNo || 'A-201'}</span>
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

        {/* Mark Attendance */}
        <div className="mark-section">
          <h2>Mark Attendance</h2>
          {todayAttendance?.marked && (
            <div className="status-marked">
              <p>
                Attendance already marked today as{' '}
                <span style={{ color: getStatusColor(todayAttendance.attendance?.status) }}>
                  {todayAttendance.attendance?.status}
                </span>{' '}
                at {formatTime(todayAttendance.attendance?.time)}
              </p>
            </div>
          )}
          <MarkAttendance onMarked={handleAttendanceMarked} />
        </div>

        {/* Leave Request */}
        <div className="today-status">
          <h2>Leave Request</h2>
          {leaveMsg && <div className="success-message">{leaveMsg}</div>}
          <div className="status-pending">
            <button className="scan-now-btn" onClick={() => setShowLeaveForm(true)}>Request Leave</button>
          </div>
        </div>

        {showLeaveForm && (
          <div className="modal-overlay">
            <div className="modal">
              <h2>Leave Request</h2>
              <form onSubmit={submitLeaveRequest}>
                <div className="form-group">
                  <label>Reason</label>
                  <textarea value={leaveForm.reason} onChange={e => setLeaveForm({...leaveForm, reason: e.target.value})} required rows={3} />
                </div>
                <div className="form-group">
                  <label>From Date</label>
                  <input type="date" value={leaveForm.from_date} onChange={e => setLeaveForm({...leaveForm, from_date: e.target.value})} required />
                </div>
                <div className="form-group">
                  <label>To Date</label>
                  <input type="date" value={leaveForm.to_date} onChange={e => setLeaveForm({...leaveForm, to_date: e.target.value})} required />
                </div>
                <div className="modal-actions">
                  <button type="submit" className="submit-btn">Submit</button>
                  <button type="button" className="cancel-btn" onClick={() => setShowLeaveForm(false)}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        )}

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

          {hasMore && (
            <div className="load-more-container">
              <button className="load-more-btn" onClick={() => setPage(p => p + 1)} disabled={loading}>
                {loading ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}

        </div>

      </main>
    </div>
  );
};

export default Dashboard;