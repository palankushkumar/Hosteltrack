import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './utils/AuthContext';
import Navbar from './components/Navbar';
import StudentLogin from './pages/StudentLogin';
import WardenLogin from './pages/WardenLogin';
import Dashboard from './pages/Dashboard';
import QRScanner from './pages/QRScanner';
import WardenDashboard from './pages/WardenDashboard';
import './App.css';

// Protected Route Component
const ProtectedRoute = ({ children, requiredUserType }) => {
  const { isAuthenticated, loading, userType } = useAuth();
  
  if (loading) {
    return <div className="loading-screen">Loading...</div>;
  }
  
  if (!isAuthenticated) {
    return <Navigate to={requiredUserType === 'warden' ? '/warden-login' : '/student-login'} />;
  }
  
  if (requiredUserType && userType !== requiredUserType) {
    return <Navigate to={userType === 'warden' ? '/warden-dashboard' : '/dashboard'} />;
  }
  
  return children;
};

// Public Route Component (redirect to dashboard if authenticated)
const PublicRoute = ({ children, requiredUserType }) => {
  const { isAuthenticated, loading, userType } = useAuth();
  
  if (loading) {
    return <div className="loading-screen">Loading...</div>;
  }
  
  if (isAuthenticated) {
    return <Navigate to={userType === 'warden' ? '/warden-dashboard' : '/dashboard'} />;
  }
  
  return children;
};

function AppRoutes() {
  return (
    <div className="App">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route 
            path="/student-login" 
            element={
              <PublicRoute>
                <StudentLogin />
              </PublicRoute>
            } 
          />
          <Route 
            path="/warden-login" 
            element={
              <PublicRoute>
                <WardenLogin />
              </PublicRoute>
            } 
          />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute requiredUserType="student">
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/scanner" 
            element={
              <ProtectedRoute requiredUserType="student">
                <QRScanner />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/warden-dashboard" 
            element={
              <ProtectedRoute requiredUserType="warden">
                <WardenDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/" 
            element={<Navigate to="/student-login" />} 
          />
          <Route 
            path="*" 
            element={<Navigate to="/student-login" />} 
          />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;
