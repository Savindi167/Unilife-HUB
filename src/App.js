import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth }  from './context/AuthContext';
import ProtectedRoute             from './components/ProtectedRoute';
import Navbar                     from './components/Navbar';
import Login                      from './pages/Login';
import WellbeingDashboard         from './pages/WellbeingDashboard';
import CheckIn                    from './pages/CheckIn';
import WellbeingHistory           from './pages/WellbeingHistory';
import HabitsGoals                from './pages/HabitsGoals';
import ActivityTracker            from './pages/ActivityTracker';
import Reminders                  from './pages/Reminders';
import './App.css';

function AppRoutes() {
  const { user } = useAuth();
  const userId   = user?.id ?? '';

  return (
    <Routes>
      {/* Public route */}
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />

      {/* Protected routes — require login */}
      <Route path="/" element={
        <ProtectedRoute>
          <div className="app">
            <Navbar />
            <main className="mainContent">
              <WellbeingDashboard userId={userId} />
            </main>
          </div>
        </ProtectedRoute>
      } />

      <Route path="/checkin" element={
        <ProtectedRoute>
          <div className="app">
            <Navbar />
            <main className="mainContent">
              <CheckIn userId={userId} />
            </main>
          </div>
        </ProtectedRoute>
      } />

      <Route path="/activity" element={
        <ProtectedRoute>
          <div className="app">
            <Navbar />
            <main className="mainContent">
              <ActivityTracker userId={userId} />
            </main>
          </div>
        </ProtectedRoute>
      } />

      <Route path="/habits" element={
        <ProtectedRoute>
          <div className="app">
            <Navbar />
            <main className="mainContent">
              <HabitsGoals userId={userId} />
            </main>
          </div>
        </ProtectedRoute>
      } />

      <Route path="/history" element={
        <ProtectedRoute>
          <div className="app">
            <Navbar />
            <main className="mainContent">
              <WellbeingHistory userId={userId} />
            </main>
          </div>
        </ProtectedRoute>
      } />

      <Route path="/reminders" element={
        <ProtectedRoute>
          <div className="app">
            <Navbar />
            <main className="mainContent">
              <Reminders userId={userId} />
            </main>
          </div>
        </ProtectedRoute>
      } />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

