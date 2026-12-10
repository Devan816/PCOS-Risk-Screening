import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import SidebarLayout from './components/SidebarLayout';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import ScreeningPage from './pages/ScreeningPage';
import ResultPage from './pages/ResultPage';
import AnalysisPage from './pages/AnalysisPage';
import DashboardPage from './pages/DashboardPage';
import AboutPcosPage from './pages/AboutPcosPage';
import AboutProjectPage from './pages/AboutProjectPage';
import DoctorPrepPage from './pages/DoctorPrepPage';
import ContactPage from './pages/ContactPage';
import AuthPage from './pages/AuthPage';
import HealthTrackerPage from './pages/HealthTrackerPage';
import HealthReportAnalysisPage from './pages/HealthReportAnalysisPage';
import PcosSupportPage from './pages/PcosSupportPage';
import FoodNutritionPage from './pages/FoodNutritionPage';
import YogaExercisePage from './pages/YogaExercisePage';
import MentalWellnessPage from './pages/MentalWellnessPage';
import DailyLogPage from './pages/DailyLogPage';
import InsightsPage from './pages/InsightsPage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';
import PrivacyPage from './pages/PrivacyPage';
import LanguagePrompt from './components/LanguagePrompt';

// Public gateway / admin routes rendered without the authenticated user sidebar
const BARE_ROUTES = ['/', '/welcome', '/login', '/register', '/admin'];

function AppShell({ children }) {
  const { pathname } = useLocation();
  const isBare = BARE_ROUTES.includes(pathname);
  if (isBare) {
    return <div className="min-h-screen bg-[#FAF8FD]">{children}</div>;
  }
  return (
    <>
      <LanguagePrompt />
      <SidebarLayout>{children}</SidebarLayout>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
          <AppShell>
            <Routes>
              {/* Common SAKHI Authentication Page (Register / Login / Admin tabs) */}
              <Route path="/" element={<AuthPage mode="login" />} />
              <Route path="/welcome" element={<AuthPage mode="login" />} />
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/register" element={<AuthPage mode="register" />} />

              {/* Dedicated Admin Portal */}
              <Route path="/admin" element={<AdminPage />} />

              {/* STRICTLY PROTECTED SAKHI SIDEBAR ROUTES */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/home"
                element={
                  <ProtectedRoute>
                    <LandingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tracker"
                element={
                  <ProtectedRoute>
                    <HealthTrackerPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/calendar"
                element={
                  <ProtectedRoute>
                    <HealthTrackerPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute>
                    <HealthReportAnalysisPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/pcos-support"
                element={
                  <ProtectedRoute>
                    <PcosSupportPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/nutrition"
                element={
                  <ProtectedRoute>
                    <FoodNutritionPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/yoga"
                element={
                  <ProtectedRoute>
                    <YogaExercisePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mental-wellness"
                element={
                  <ProtectedRoute>
                    <MentalWellnessPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/log"
                element={
                  <ProtectedRoute>
                    <DailyLogPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/insights"
                element={
                  <ProtectedRoute>
                    <InsightsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/feedback"
                element={
                  <ProtectedRoute>
                    <ContactPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/contact"
                element={
                  <ProtectedRoute>
                    <ContactPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/screening"
                element={
                  <ProtectedRoute>
                    <ScreeningPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/result"
                element={
                  <ProtectedRoute>
                    <ResultPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/result/:sessionId"
                element={
                  <ProtectedRoute>
                    <ResultPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/analysis"
                element={
                  <ProtectedRoute>
                    <AnalysisPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/analysis/:sessionId"
                element={
                  <ProtectedRoute>
                    <AnalysisPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/learn"
                element={
                  <ProtectedRoute>
                    <AboutPcosPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/about"
                element={
                  <ProtectedRoute>
                    <AboutPcosPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/doctor-prep"
                element={
                  <ProtectedRoute>
                    <DoctorPrepPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/about-project"
                element={
                  <ProtectedRoute>
                    <AboutProjectPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/privacy"
                element={
                  <ProtectedRoute>
                    <PrivacyPage />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </Router>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
