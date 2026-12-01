import { useState } from 'react';
import { Container, Nav, Navbar, Button, Badge } from 'react-bootstrap';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Layers, LogOut, ShieldCheck, Users } from 'lucide-react';
import type { AuthUser } from './types';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CandidatePortalPage from './pages/CandidatePortalPage';
import ArchitecturePage from './pages/ArchitecturePage';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem('cp316_auth');
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  });

  const navigate = useNavigate();
  const location = useLocation();

  const handleAuthSuccess = (authUser: AuthUser) => {
    localStorage.setItem('cp316_auth', JSON.stringify(authUser));
    setUser(authUser);
    navigate(authUser.role === 'RECRUITER' ? '/dashboard' : '/candidate');
  };

  const handleLogout = () => {
    localStorage.removeItem('cp316_auth');
    setUser(null);
    navigate('/login');
  };

  return (
    <div className="min-vh-100 d-flex flex-column">
      <Navbar expand="lg" variant="dark" className="udom-navbar shadow-sm">
        <Container fluid="xl" className="flex-wrap">
          <Navbar.Brand
            as={Link}
            to="/"
            className="d-flex align-items-center gap-2 fw-semibold fs-6 me-2 text-truncate"
            style={{ minWidth: 0, maxWidth: 'calc(100% - 64px)' }}
          >
            <ShieldCheck size={20} className="flex-shrink-0" />
            <span className="text-truncate">AI-Assisted Recruitment Screening</span>
            <Badge bg="info" text="dark" className="ms-1 d-none d-sm-inline-block flex-shrink-0">
              CP 316 Group 5
            </Badge>
          </Navbar.Brand>
          <Navbar.Toggle aria-controls="main-nav" />
          <Navbar.Collapse id="main-nav">
            <Nav className="me-auto gap-lg-1">
              {user?.role === 'RECRUITER' && (
                <Nav.Link
                  as={Link}
                  to="/dashboard"
                  active={location.pathname === '/dashboard'}
                  className="text-nowrap d-flex align-items-center"
                >
                  <Users size={15} className="me-1 flex-shrink-0" />
                  <span>Recruiter Workspace</span>
                </Nav.Link>
              )}
              {user && (
                <Nav.Link
                  as={Link}
                  to="/candidate"
                  active={location.pathname === '/candidate'}
                  className="text-nowrap"
                >
                  Candidate Portal
                </Nav.Link>
              )}
              <Nav.Link
                as={Link}
                to="/architecture"
                active={location.pathname === '/architecture'}
                className="text-nowrap d-flex align-items-center"
              >
                <Layers size={15} className="me-1 flex-shrink-0" />
                <span>Component Registry</span>
              </Nav.Link>
            </Nav>
            <Nav className="align-items-lg-center gap-2 mt-2 mt-lg-0">
              {user ? (
                <>
                  <span className="text-light small text-nowrap">
                    {user.fullName} <Badge bg="secondary">{user.role}</Badge>
                  </span>
                  <Button variant="outline-light" size="sm" onClick={handleLogout} className="text-nowrap">
                    <LogOut size={14} className="me-1" />
                    Sign Out
                  </Button>
                </>
              ) : (
                <Link to="/login" className="btn btn-outline-light btn-sm text-nowrap">
                  Sign In
                </Link>
              )}
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      <main className="flex-grow-1 py-4">
        <Container fluid="xl">
          <Routes>
            <Route
              path="/login"
              element={
                user ? (
                  <Navigate to={user.role === 'RECRUITER' ? '/dashboard' : '/candidate'} replace />
                ) : (
                  <LoginPage onAuthSuccess={handleAuthSuccess} />
                )
              }
            />
            <Route
              path="/dashboard"
              element={
                user?.role === 'RECRUITER' ? (
                  <DashboardPage />
                ) : (
                  <Navigate to={user ? '/candidate' : '/login'} replace />
                )
              }
            />
            <Route
              path="/candidate"
              element={user ? <CandidatePortalPage user={user} /> : <Navigate to="/login" replace />}
            />
            <Route path="/architecture" element={<ArchitecturePage />} />
            <Route
              path="*"
              element={
                <Navigate
                  to={user ? (user.role === 'RECRUITER' ? '/dashboard' : '/candidate') : '/login'}
                  replace
                />
              }
            />
          </Routes>
        </Container>
      </main>

      <footer className="bg-white border-top py-3 text-center text-muted small">
        The University of Dodoma (CIVE - DoCSE) | CP 316: Selected Topics in Software Engineering | Assignment 1 (Group 5)
      </footer>
    </div>
  );
}
