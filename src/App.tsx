import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { SettingsProvider } from './contexts/SettingsContext';
import Header from './components/Layout/Header';
import LandingPage from './components/Landing/LandingPage';
import LoginPage from './components/Auth/LoginPage';
import RegisterPage from './components/Auth/RegisterPage';
import CalendarApp from './components/CalendarApp';
import GoalsPage from './components/Goals/GoalsPage';

// Protected Route Component
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Ładowanie...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

// Public Route Component (redirect if authenticated)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Ładowanie...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/calendar" replace />;
  }

  return <>{children}</>;
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <LanguageProvider>
          <SettingsProvider>
            <div className="min-h-screen bg-gray-50">
              <Routes>
                {/* Public Routes */}
                <Route
                  path="/"
                  element={
                    <PublicRoute>
                      <LandingPage />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/login"
                  element={
                    <PublicRoute>
                      <LoginPage />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <PublicRoute>
                      <RegisterPage />
                    </PublicRoute>
                  }
                />

                {/* Protected Routes */}
                <Route
                  path="/calendar"
                  element={
                    <ProtectedRoute>
                      <div className="min-h-screen bg-background-primary">
                        <Header />
                        <CalendarApp />
                      </div>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/analytics"
                  element={
                    <ProtectedRoute>
                      <div className="min-h-screen bg-background-primary">
                        <Header />
                        <div className="p-8">
                          <h1 className="text-3xl font-bold text-gray-900 mb-4">Analityka</h1>
                          <p className="text-gray-600">Strona analityki - w budowie</p>
                        </div>
                      </div>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/goals"
                  element={
                    <ProtectedRoute>
                      <div className="min-h-screen bg-background-primary">
                        <Header />
                        <div className="p-8">
                          <GoalsPage />
                        </div>
                      </div>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <div className="min-h-screen bg-background-primary">
                        <Header />
                        <div className="p-8">
                          <h1 className="text-3xl font-bold text-gray-900 mb-4">Profil</h1>
                          <p className="text-gray-600">Strona profilu - w budowie</p>
                        </div>
                      </div>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <div className="min-h-screen bg-background-primary">
                        <Header />
                        <div className="p-8">
                          <h1 className="text-3xl font-bold text-gray-900 mb-4">Ustawienia</h1>
                          <p className="text-gray-600">Strona ustawień - w budowie</p>
                        </div>
                      </div>
                    </ProtectedRoute>
                  }
                />

                {/* Fallback route */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </SettingsProvider>
        </LanguageProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;