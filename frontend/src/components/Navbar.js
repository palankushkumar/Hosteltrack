import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../utils/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout, isAuthenticated, userType } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate(userType === 'warden' ? '/warden-login' : '/student-login');
  };

  // Don't show navbar on login pages
  if (location.pathname === '/student-login' || location.pathname === '/warden-login') {
    return null;
  }

  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to={userType === 'warden' ? '/warden-dashboard' : '/dashboard'} className="nav-logo">
          Hostel Attendance
        </Link>
        
        <div className="nav-menu">
          {userType === 'student' ? (
            <>
              <Link to="/dashboard" className="nav-link">
                Dashboard
              </Link>
              <Link to="/scanner" className="nav-link">
                Mark Attendance
              </Link>
            </>
          ) : (
            <Link to="/warden-dashboard" className="nav-link">
              Warden Dashboard
            </Link>
          )}
        </div>
        
        <div className="nav-user">
          {isAuthenticated && (
            <>
              <span className="user-name">Welcome, {user?.name}</span>
              <button onClick={handleLogout} className="logout-button">
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
