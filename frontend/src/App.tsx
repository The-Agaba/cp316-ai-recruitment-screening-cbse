import { useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import type { AuthUser } from './types';
import AppShell from './components/AppShell';
import PwaInstallBanner from './components/PwaInstallBanner';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CandidatePortalPage from './pages/CandidatePortalPage';
import JobsPage from './pages/JobsPage';
import ResumeReviewPage from './pages/ResumeReviewPage';

const AUTH_STORAGE_KEY = 'talentscreen_auth';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY) ?? localStorage.getItem('cp316_auth');
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  });

  const navigate = useNavigate();

  const handleAuthSuccess = (authUser: AuthUser, redirectTarget?: string | null) => {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authUser));
    localStorage.removeItem('cp316_auth');
    setUser(authUser);
    if (redirectTarget && authUser.role === 'CANDIDATE') {
      navigate(redirectTarget);
      return;
    }
    navigate(authUser.role === 'RECRUITER' ? '/dashboard' : '/candidate');
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem('cp316_auth');
    setUser(null);
    navigate('/login');
  };

  if (!user) {
    return (
      <>
        <Routes>
          <Route path="/login" element={<LoginPage onAuthSuccess={handleAuthSuccess} />} />
          <Route
            path="/jobs"
            element={
              <AppShell user={null} pageTitle="Open Positions">
                <JobsPage user={null} />
              </AppShell>
            }
          />
          <Route
            path="/open-roles"
            element={
              <AppShell user={null} pageTitle="Open Roles">
                <JobsPage user={null} />
              </AppShell>
            }
          />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        <PwaInstallBanner />
      </>
    );
  }

  const defaultHome = user.role === 'RECRUITER' ? '/dashboard' : '/candidate';

  return (
    <>
      <Routes>
        <Route
          path="/dashboard"
          element={
            user.role === 'RECRUITER' ? (
              <AppShell user={user} pageTitle="Recruiter Pipeline" onLogout={handleLogout}>
                <DashboardPage user={user} onLogout={handleLogout} />
              </AppShell>
            ) : (
              <Navigate to="/candidate" replace />
            )
          }
        />
        <Route
          path="/candidate"
          element={
            user.role === 'CANDIDATE' ? (
              <AppShell user={user} pageTitle="Candidate Portal" onLogout={handleLogout}>
                <CandidatePortalPage user={user} onLogout={handleLogout} />
              </AppShell>
            ) : (
              <Navigate to="/dashboard" replace />
            )
          }
        />
        <Route
          path="/resumes/:id"
          element={
            user.role === 'RECRUITER' ? (
              <AppShell user={user} pageTitle="Resume Reader" onLogout={handleLogout}>
                <ResumeReviewPage />
              </AppShell>
            ) : (
              <Navigate to="/candidate" replace />
            )
          }
        />
        <Route
          path="/jobs"
          element={
            <AppShell user={user} pageTitle="Open Positions" onLogout={handleLogout}>
              <JobsPage user={user} />
            </AppShell>
          }
        />
        <Route
          path="/open-roles"
          element={
            <AppShell user={user} pageTitle="Open Roles" onLogout={handleLogout}>
              <JobsPage user={user} />
            </AppShell>
          }
        />
        <Route path="/" element={<Navigate to={defaultHome} replace />} />
        <Route path="*" element={<Navigate to={defaultHome} replace />} />
      </Routes>
      <PwaInstallBanner />
    </>
  );
}
