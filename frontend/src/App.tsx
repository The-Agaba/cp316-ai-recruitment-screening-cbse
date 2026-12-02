import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import type { AuthUser } from './types';
import { applicationsApi } from './api';
import AppShell from './components/AppShell';
import PwaInstallBanner from './components/PwaInstallBanner';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CandidatePortalPage from './pages/CandidatePortalPage';
import JobsPage from './pages/JobsPage';
import ResumeReviewPage from './pages/ResumeReviewPage';
import CandidateProfilePage from './pages/CandidateProfilePage';
import VerifyEmailPage from './pages/VerifyEmailPage';

const AUTH_STORAGE_KEY = 'talentscreen_auth';

function CandidateHomeRedirect() {
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    applicationsApi
      .myApplications()
      .then((apps) => {
        if (!active) return;
        setTarget(apps.length > 0 ? '/candidate' : '/jobs');
      })
      .catch(() => {
        if (active) setTarget('/candidate');
      });
    return () => {
      active = false;
    };
  }, []);

  if (!target) {
    return null;
  }
  return <Navigate to={target} replace />;
}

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

  const handleAuthSuccess = async (authUser: AuthUser, redirectTarget?: string | null) => {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authUser));
    localStorage.removeItem('cp316_auth');
    setUser(authUser);
    if (redirectTarget && authUser.role === 'CANDIDATE') {
      navigate(redirectTarget);
      return;
    }
    if (authUser.role === 'RECRUITER') {
      navigate('/dashboard');
      return;
    }
    try {
      const existingApps = await applicationsApi.myApplications();
      navigate(existingApps.length > 0 ? '/candidate' : '/jobs');
    } catch {
      navigate('/candidate');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem('cp316_auth');
    setUser(null);
    navigate('/login');
  };

  const handleEmailVerified = useCallback((verifiedEmail: string) => {
    setUser((prev) => {
      if (!prev || prev.email.toLowerCase() !== verifiedEmail.toLowerCase()) {
        return prev;
      }
      const next: AuthUser = { ...prev, emailVerified: true };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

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
          <Route
            path="/verify-email"
            element={
              <AppShell user={null} pageTitle="Email Verification">
                <VerifyEmailPage user={null} />
              </AppShell>
            }
          />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        <PwaInstallBanner />
      </>
    );
  }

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
          path="/candidates/:id"
          element={
            <AppShell user={user} pageTitle="Candidate Profile" onLogout={handleLogout}>
              <CandidateProfilePage user={user} />
            </AppShell>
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
        <Route
          path="/verify-email"
          element={
            <AppShell user={user} pageTitle="Email Verification" onLogout={handleLogout}>
              <VerifyEmailPage user={user} onEmailVerified={handleEmailVerified} />
            </AppShell>
          }
        />
        <Route
          path="/"
          element={
            user.role === 'RECRUITER' ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <CandidateHomeRedirect />
            )
          }
        />
        <Route
          path="*"
          element={
            user.role === 'RECRUITER' ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <CandidateHomeRedirect />
            )
          }
        />
      </Routes>
      <PwaInstallBanner />
    </>
  );
}
