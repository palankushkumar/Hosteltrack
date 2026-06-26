import React, { useState, useEffect } from 'react';
import { useAuth } from '../utils/AuthContext';
import { useNavigate } from 'react-router-dom';
import { wardenAPI } from '../services/api';
import './WardenDashboard.css';

const WardenDashboard = () => {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [dashboardStats, setDashboardStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendanceReport, setAttendanceReport] = useState(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  const fetchDashboardData = async () => {
    try {
      if (activeSection === 'dashboard') {
        const response = await wardenAPI.getDashboardStats();
        setDashboardStats(response.data);
      } else if (activeSection === 'students') {
        const response = await wardenAPI.getAllStudents();
        setStudents(response.data.students);
      } else if (activeSection === 'attendance') {
        const response = await wardenAPI.getAttendanceReport();
        setAttendanceReport(response.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/warden-login');
  };

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardContent stats={dashboardStats} />;
      case 'students':
        return <StudentsContent students={students} />;
      case 'attendance':
        return <AttendanceContent report={attendanceReport} />;
      case 'qr':
        return <QRCodeContent />;
      case 'leave':
        return <LeaveRequestsContent />;
      case 'notifications':
        return <NotificationsContent />;
      case 'settings':
        return <SettingsContent />;
      default:
        return <DashboardContent stats={dashboardStats} />;
    }
  };

  return (
    <div className="warden-dashboard">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>Warden Portal</h2>
          <p className="user-name">{user?.name || 'Warden'}</p>
        </div>
        
        <nav className="sidebar-nav">
          <button
            className={`nav-item ${activeSection === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveSection('dashboard')}
          >
            <span className="nav-icon">📊</span>
            Dashboard
          </button>
          <button
            className={`nav-item ${activeSection === 'students' ? 'active' : ''}`}
            onClick={() => setActiveSection('students')}
          >
            <span className="nav-icon">👥</span>
            Students
          </button>
          <button
            className={`nav-item ${activeSection === 'attendance' ? 'active' : ''}`}
            onClick={() => setActiveSection('attendance')}
          >
            <span className="nav-icon">📋</span>
            Attendance
          </button>
          <button
            className={`nav-item ${activeSection === 'qr' ? 'active' : ''}`}
            onClick={() => setActiveSection('qr')}
          >
            <span className="nav-icon">📱</span>
            QR Code
          </button>
          <button
            className={`nav-item ${activeSection === 'leave' ? 'active' : ''}`}
            onClick={() => setActiveSection('leave')}
          >
            <span className="nav-icon">📝</span>
            Leave Requests
          </button>
          <button
            className={`nav-item ${activeSection === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveSection('notifications')}
          >
            <span className="nav-icon">🔔</span>
            Notifications
          </button>
          <button
            className={`nav-item ${activeSection === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveSection('settings')}
          >
            <span className="nav-icon">⚙️</span>
            Settings
          </button>
        </nav>

        <div className="sidebar-footer">
          <button className="logout-btn" onClick={handleLogout}>
            <span className="nav-icon">🚪</span>
            Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <div className="content-body">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

// Dashboard Content Component
const DashboardContent = ({ stats }) => {
  if (!stats) return <div className="loading">Loading dashboard data...</div>;

  return (
    <div className="dashboard-content">
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-info">
            <h3>Total Students</h3>
            <p className="stat-number">{stats.totalStudents || 0}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">✅</div>
          <div className="stat-info">
            <h3>Present Today</h3>
            <p className="stat-number">{stats.presentToday || 0}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">❌</div>
          <div className="stat-info">
            <h3>Absent Today</h3>
            <p className="stat-number">{stats.absentToday || 0}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📝</div>
          <div className="stat-info">
            <h3>Pending Leaves</h3>
            <p className="stat-number">00</p>
          </div>
        </div>
      </div>

      <div className="recent-activity">
        <h2>Recent Activity</h2>
        <div className="activity-list">
          {stats.recentActivity && stats.recentActivity.length > 0 ? (
            stats.recentActivity.map((activity, index) => (
              <div key={index} className="activity-item">
                <span className="activity-time">{new Date(activity.created_at).toLocaleTimeString()}</span>
                <span className="activity-text">{activity.name} marked attendance as {activity.status}</span>
              </div>
            ))
          ) : (
            <p className="no-activity">No recent activity</p>
          )}
        </div>
      </div>
    </div>
  );
};

// Students Content Component
const StudentsContent = ({ students }) => {
  if (!students) return <div className="loading">Loading...</div>;

  return (
    <div className="students-content">
      <div className="content-actions">
        <input type="text" placeholder="Search students..." className="search-input" />
        <button className="add-btn">+ Add Student</button>
      </div>
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Room</th>
              <th>Department</th>
              <th>Year</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.length > 0 ? (
              students.map((student) => (
                <tr key={student.id}>
                  <td>{student.student_id}</td>
                  <td>{student.name}</td>
                  <td>{student.room_no || '-'}</td>
                  <td>{student.department || '-'}</td>
                  <td>{student.year || '-'}</td>
                  <td><span className="status-badge active">Active</span></td>
                  <td><button className="action-btn">Edit</button></td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="no-data">No students found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Attendance Content Component
const AttendanceContent = ({ report }) => {
  if (!report) return <div className="loading">Loading attendance data...</div>;

  return (
    <div className="attendance-content">
      <div className="content-actions">
        <input type="date" className="date-input" defaultValue={new Date().toISOString().split('T')[0]} />
        <button className="export-btn">Export Report</button>
      </div>
      <div className="attendance-summary">
        <div className="summary-card">
          <h3>Present</h3>
          <p className="summary-number present">{report.statistics?.present || 0}</p>
        </div>
        <div className="summary-card">
          <h3>Absent</h3>
          <p className="summary-number absent">{report.statistics?.absent || 0}</p>
        </div>
        <div className="summary-card">
          <h3>Attendance Rate</h3>
          <p className="summary-number rate">{report.statistics?.rate || 0}%</p>
        </div>
      </div>
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Name</th>
              <th>Check-in Time</th>
              <th>Status</th>
              <th>Location</th>
            </tr>
          </thead>
          <tbody>
            {report.attendance && report.attendance.length > 0 ? (
              report.attendance.map((record) => (
                <tr key={record.id}>
                  <td>{record.student_id}</td>
                  <td>{record.name}</td>
                  <td>{record.time}</td>
                  <td><span className={`status-badge ${record.status.toLowerCase()}`}>{record.status}</span></td>
                  <td>{`${record.latitude?.toFixed(4) || 'N/A'}, ${record.longitude?.toFixed(4) || 'N/A'}`}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="no-data">No attendance records found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// QR Code Content Component
const QRCodeContent = () => (
  <div className="qr-content">
    <div className="qr-section">
      <h2>Generate QR Code</h2>
      <button className="generate-btn">Generate New QR Code</button>
      <div className="qr-display">
        <div className="qr-placeholder">
          <span className="qr-icon">📱</span>
          <p>QR Code will appear here</p>
        </div>
      </div>
      <div className="qr-info">
        <p><strong>Valid for:</strong> 24 hours</p>
        <p><strong>Expires:</strong> Tomorrow, 8:00 AM</p>
      </div>
    </div>
  </div>
);

// Leave Requests Content Component
const LeaveRequestsContent = () => (
  <div className="leave-content">
    <div className="leave-filters">
      <button className="filter-btn active">All</button>
      <button className="filter-btn">Pending</button>
      <button className="filter-btn">Approved</button>
      <button className="filter-btn">Rejected</button>
    </div>
    <div className="leave-list">
      <div className="leave-card">
        <div className="leave-header">
          <h3>Jane Smith</h3>
          <span className="leave-status pending">Pending</span>
        </div>
        <div className="leave-details">
          <p><strong>Reason:</strong> Medical emergency</p>
          <p><strong>From:</strong> May 16, 2026</p>
          <p><strong>To:</strong> May 18, 2026</p>
        </div>
        <div className="leave-actions">
          <button className="approve-btn">Approve</button>
          <button className="reject-btn">Reject</button>
        </div>
      </div>
      <div className="leave-card">
        <div className="leave-header">
          <h3>Tom Brown</h3>
          <span className="leave-status approved">Approved</span>
        </div>
        <div className="leave-details">
          <p><strong>Reason:</strong> Family function</p>
          <p><strong>From:</strong> May 10, 2026</p>
          <p><strong>To:</strong> May 12, 2026</p>
        </div>
      </div>
    </div>
  </div>
);

// Notifications Content Component
const NotificationsContent = () => (
  <div className="notifications-content">
    <div className="notification-list">
      <div className="notification-item unread">
        <div className="notification-icon">🔔</div>
        <div className="notification-content">
          <h4>New Leave Request</h4>
          <p>Jane Smith has submitted a leave request</p>
          <span className="notification-time">5 minutes ago</span>
        </div>
      </div>
      <div className="notification-item unread">
        <div className="notification-icon">⚠️</div>
        <div className="notification-content">
          <h4>Attendance Alert</h4>
          <p>3 students haven't marked attendance today</p>
          <span className="notification-time">1 hour ago</span>
        </div>
      </div>
      <div className="notification-item">
        <div className="notification-icon">✅</div>
        <div className="notification-content">
          <h4>System Update</h4>
          <p>Attendance system updated successfully</p>
          <span className="notification-time">2 hours ago</span>
        </div>
      </div>
    </div>
  </div>
);

// Settings Content Component
const SettingsContent = () => (
  <div className="settings-content">
    <div className="settings-section">
      <h2>Profile Settings</h2>
      <div className="form-group">
        <label>Full Name</label>
        <input type="text" defaultValue="Warden Name" />
      </div>
      <div className="form-group">
        <label>Email</label>
        <input type="email" defaultValue="warden@hostel.com" />
      </div>
      <button className="save-btn">Save Changes</button>
    </div>
    <div className="settings-section">
      <h2>System Settings</h2>
      <div className="form-group">
        <label>Check-in Time</label>
        <input type="time" defaultValue="08:00" />
      </div>
      <div className="form-group">
        <label>Check-out Time</label>
        <input type="time" defaultValue="22:00" />
      </div>
      <button className="save-btn">Update Settings</button>
    </div>
  </div>
);

export default WardenDashboard;
