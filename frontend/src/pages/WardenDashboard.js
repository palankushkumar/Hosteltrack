import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../utils/AuthContext';
import { useNavigate } from 'react-router-dom';
import { wardenAPI, leaveAPI, notificationAPI, qrAPI } from '../services/api';
import './WardenDashboard.css';

const WardenDashboard = () => {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [dashboardStats, setDashboardStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendanceReport, setAttendanceReport] = useState(null);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [qrCode, setQrCode] = useState(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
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
      } else if (activeSection === 'leave') {
        const response = await leaveAPI.getAll();
        setLeaveRequests(response.data.leaves);
      } else if (activeSection === 'notifications') {
        const response = await notificationAPI.getAll();
        setNotifications(response.data.notifications);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  }, [activeSection]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLogout = () => {
    logout();
    navigate('/warden-login');
  };

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardContent stats={dashboardStats} />;
      case 'students':
        return <StudentsContent students={students} onAdd={() => fetchData()} />;
      case 'attendance':
        return <AttendanceContent report={attendanceReport} />;
      case 'qr':
        return <QRCodeContent qrCode={qrCode} onGenerate={() => {
          qrAPI.generate().then(r => setQrCode(r.data)).catch(() => {});
        }} />;
      case 'leave':
        return <LeaveRequestsContent leaves={leaveRequests} onRefresh={fetchData} />;
      case 'notifications':
        return <NotificationsContent notifications={notifications} onRead={(id) => {
          notificationAPI.markAsRead(id).then(fetchData);
        }} />;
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
            <p className="stat-number">{stats.pendingLeaves || 0}</p>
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
const StudentsContent = ({ students, onAdd }) => {
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', studentId: '', department: '', year: '', roomNo: '' });

  const filtered = students.filter(s =>
    !search || s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.student_id.toLowerCase().includes(search.toLowerCase())
  );

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await wardenAPI.addStudent(form);
      setShowAdd(false);
      setForm({ name: '', email: '', password: '', studentId: '', department: '', year: '', roomNo: '' });
      onAdd();
    } catch (error) {
      alert(error.response?.data?.message || 'Error adding student');
    }
  };

  return (
    <div className="students-content">
      <div className="content-actions">
        <input type="text" placeholder="Search students..." className="search-input" value={search} onChange={e => setSearch(e.target.value)} />
        <button className="add-btn" onClick={() => setShowAdd(true)}>+ Add Student</button>
      </div>

      {showAdd && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Add Student</h3>
            <form onSubmit={handleAdd}>
              <input placeholder="Full Name *" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
              <input placeholder="Email *" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
              <input placeholder="Password *" type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required />
              <input placeholder="Student ID *" value={form.studentId} onChange={e => setForm({...form, studentId: e.target.value})} required />
              <input placeholder="Department" value={form.department} onChange={e => setForm({...form, department: e.target.value})} />
              <input placeholder="Year" value={form.year} onChange={e => setForm({...form, year: e.target.value})} />
              <input placeholder="Room No" value={form.roomNo} onChange={e => setForm({...form, roomNo: e.target.value})} />
              <div className="modal-actions">
                <button type="submit" className="save-btn">Add</button>
                <button type="button" className="cancel-btn" onClick={() => setShowAdd(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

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
            {filtered.length > 0 ? (
              filtered.map((student) => (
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
  const getLocalToday = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const [selectedDate, setSelectedDate] = useState(getLocalToday);
  const [localReport, setLocalReport] = useState(report);
  const [loading, setLoading] = useState(false);

  useEffect(() => { setLocalReport(report); }, [report]);

  const fetchByDate = async (date) => {
    setSelectedDate(date);
    setLoading(true);
    try {
      const res = await wardenAPI.getAttendanceReport({ date });
      setLocalReport(res.data);
    } catch (error) {
      console.error('Error fetching attendance:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const res = await wardenAPI.exportAttendance({ date: selectedDate });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance-${selectedDate}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export error:', error);
    }
  };

  if (loading) return <div className="loading">Loading attendance data...</div>;
  if (!localReport) return <div className="loading">Loading attendance data...</div>;

  return (
    <div className="attendance-content">
      <div className="content-actions">
        <input type="date" className="date-input" value={selectedDate} onChange={e => fetchByDate(e.target.value)} />
        <button className="export-btn" onClick={handleExport}>Export CSV</button>
      </div>
      <div className="attendance-summary">
        <div className="summary-card">
          <h3>Present</h3>
          <p className="summary-number present">{localReport.statistics?.present || 0}</p>
        </div>
        <div className="summary-card">
          <h3>Absent</h3>
          <p className="summary-number absent">{localReport.statistics?.absent || 0}</p>
        </div>
        <div className="summary-card">
          <h3>Attendance Rate</h3>
          <p className="summary-number rate">{localReport.statistics?.rate || 0}%</p>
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
            {localReport.attendance && localReport.attendance.length > 0 ? (
              localReport.attendance.map((record) => (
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
const QRCodeContent = ({ qrCode, onGenerate }) => (
  <div className="qr-content">
    <div className="qr-section">
      <h2>Generate QR Code</h2>
      <button className="generate-btn" onClick={onGenerate}>Generate New QR Code</button>
      <div className="qr-display">
        {qrCode ? (
          <div className="qr-image-container">
            <img src={qrCode.qrCode} alt="QR Code" className="qr-image" />
            <p className="qr-data-text">{qrCode.qrData}</p>
            <p className="qr-expiry">Expires: {new Date(qrCode.expiresAt).toLocaleTimeString()}</p>
          </div>
        ) : (
          <div className="qr-placeholder">
            <span className="qr-icon">📱</span>
            <p>Click "Generate New QR Code" to create one</p>
          </div>
        )}
      </div>
    </div>
  </div>
);

// Leave Requests Content Component
const LeaveRequestsContent = ({ leaves, onRefresh }) => {
  const [filter, setFilter] = useState('all');

  const handleStatus = async (id, status) => {
    try {
      await leaveAPI.updateStatus(id, status);
      onRefresh();
    } catch (error) {
      console.error('Error updating leave status:', error);
    }
  };

  const filteredLeaves = filter === 'all' ? leaves : leaves.filter(l => l.status === filter);

  return (
    <div className="leave-content">
      <div className="leave-filters">
        {['all', 'pending', 'approved', 'rejected'].map(f => (
          <button key={f} className={`filter-btn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>
      <div className="leave-list">
        {filteredLeaves.length > 0 ? filteredLeaves.map(leave => (
          <div key={leave.id} className="leave-card">
            <div className="leave-header">
              <h3>{leave.name}</h3>
              <span className={`leave-status ${leave.status}`}>{leave.status}</span>
            </div>
            <div className="leave-details">
              <p><strong>Reason:</strong> {leave.reason}</p>
              <p><strong>From:</strong> {new Date(leave.from_date).toLocaleDateString()}</p>
              <p><strong>To:</strong> {new Date(leave.to_date).toLocaleDateString()}</p>
              {leave.room_no && <p><strong>Room:</strong> {leave.room_no}</p>}
            </div>
            {leave.status === 'pending' && (
              <div className="leave-actions">
                <button className="approve-btn" onClick={() => handleStatus(leave.id, 'approved')}>Approve</button>
                <button className="reject-btn" onClick={() => handleStatus(leave.id, 'rejected')}>Reject</button>
              </div>
            )}
          </div>
        )) : <p className="no-data">No leave requests found</p>}
      </div>
    </div>
  );
};

// Notifications Content Component
const NotificationsContent = ({ notifications, onRead }) => (
  <div className="notifications-content">
    <div className="notification-list">
      {notifications.length > 0 ? notifications.map(n => (
        <div key={n.id} className={`notification-item ${!n.is_read ? 'unread' : ''}`} onClick={() => !n.is_read && onRead(n.id)}>
          <div className="notification-icon">{n.type === 'alert' ? '⚠️' : n.type === 'success' ? '✅' : '🔔'}</div>
          <div className="notification-content">
            <h4>{n.title}</h4>
            <p>{n.message}</p>
            <span className="notification-time">{new Date(n.created_at).toLocaleString()}</span>
          </div>
        </div>
      )) : <p className="no-data">No notifications</p>}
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
