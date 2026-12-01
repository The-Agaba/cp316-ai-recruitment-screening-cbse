import type { ReactNode } from 'react';
import { Badge, Button } from 'react-bootstrap';
import {
  Briefcase,
  Download,
  FileText,
  LayoutGrid,
  LogIn,
  LogOut,
  Upload,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import BrandLogo, { APP_SLOGAN } from './BrandLogo';
import ThemeToggleButton from './ThemeToggleButton';
import { usePwaInstall } from '../hooks/usePwaInstall';
import type { AuthUser } from '../types';

interface AppShellProps {
  user: AuthUser | null;
  pageTitle: string;
  onLogout?: () => void;
  children: ReactNode;
}

export default function AppShell({ user, pageTitle, onLogout, children }: AppShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { canInstall, promptInstall } = usePwaInstall();

  const searchParams = new URLSearchParams(location.search);
  const activeTab = searchParams.get('tab') || 'pipeline';

  const isRecruiter = user?.role === 'RECRUITER';
  const isCandidate = user?.role === 'CANDIDATE';

  const isPathActive = (path: string, tab?: string) => {
    if (location.pathname !== path) return false;
    if (!tab) return !searchParams.get('tab') || searchParams.get('tab') === 'pipeline' || searchParams.get('tab') === 'apps';
    return activeTab === tab;
  };

  return (
    <div className="ts-shell">
      {/* Desktop Left Icon Rail */}
      <aside className="ts-sidebar" aria-label="Workspace navigation">
        <Link to={user ? (isRecruiter ? '/dashboard' : '/candidate') : '/login'} title="TalentScreen">
          <BrandLogo variant="compact" />
        </Link>

        <nav className="ts-rail-nav">
          {isRecruiter && (
            <>
              <Link
                to="/dashboard"
                className={`ts-rail-btn ${isPathActive('/dashboard') ? 'active' : ''}`}
                title="Candidate Pipeline"
                aria-label="Candidate Pipeline"
              >
                <LayoutGrid size={20} />
              </Link>
              <Link
                to="/dashboard?tab=screen"
                className={`ts-rail-btn ${isPathActive('/dashboard', 'screen') ? 'active' : ''}`}
                title="Screen Resume"
                aria-label="Screen Resume"
              >
                <Upload size={20} />
              </Link>
              <Link
                to="/dashboard?tab=jobs"
                className={`ts-rail-btn ${isPathActive('/dashboard', 'jobs') ? 'active' : ''}`}
                title="Manage Job Postings"
                aria-label="Manage Job Postings"
              >
                <Briefcase size={20} />
              </Link>
              <Link
                to="/jobs"
                className={`ts-rail-btn ${location.pathname === '/jobs' ? 'active' : ''}`}
                title="Public Job Board"
                aria-label="Public Job Board"
              >
                <FileText size={20} />
              </Link>
            </>
          )}

          {isCandidate && (
            <>
              <Link
                to="/candidate"
                className={`ts-rail-btn ${isPathActive('/candidate') ? 'active' : ''}`}
                title="My Applications"
                aria-label="My Applications"
              >
                <FileText size={20} />
              </Link>
              <Link
                to="/candidate?tab=apply"
                className={`ts-rail-btn ${isPathActive('/candidate', 'apply') ? 'active' : ''}`}
                title="Apply for Role"
                aria-label="Apply for Role"
              >
                <Upload size={20} />
              </Link>
              <Link
                to="/jobs"
                className={`ts-rail-btn ${location.pathname === '/jobs' ? 'active' : ''}`}
                title="Open Positions"
                aria-label="Open Positions"
              >
                <Briefcase size={20} />
              </Link>
            </>
          )}

          {!user && (
            <>
              <Link
                to="/jobs"
                className={`ts-rail-btn ${location.pathname === '/jobs' ? 'active' : ''}`}
                title="Available Positions"
                aria-label="Available Positions"
              >
                <Briefcase size={20} />
              </Link>
              <Link
                to="/login"
                className="ts-rail-btn"
                title="Sign In"
                aria-label="Sign In"
              >
                <LogIn size={20} />
              </Link>
              <Link
                to="/login?mode=register"
                className="ts-rail-btn"
                title="Create Candidate Account"
                aria-label="Create Candidate Account"
              >
                <UserPlus size={20} />
              </Link>
            </>
          )}
        </nav>

        <div className="ts-rail-footer">
          {canInstall && (
            <button
              type="button"
              className="ts-rail-btn"
              onClick={() => void promptInstall()}
              title="Install TalentScreen App"
              aria-label="Install TalentScreen App"
            >
              <Download size={19} />
            </button>
          )}
          <ThemeToggleButton variant="navbar" />
          {user && onLogout && (
            <button
              type="button"
              className="ts-rail-btn"
              onClick={onLogout}
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut size={19} />
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="ts-content-col">
        {/* Desktop Unified Topbar */}
        <header className="ts-topbar">
          <div className="ts-topbar-title">
            <BrandLogo variant="shell" showSlogan />
            <span className="text-muted fw-normal mx-1">/</span>
            <span>{pageTitle}</span>
          </div>

          <div className="ts-topbar-actions">
            {canInstall && (
              <Button
                variant="outline-primary"
                size="sm"
                onClick={() => void promptInstall()}
                className="d-inline-flex align-items-center gap-1"
              >
                <Download size={14} />
                Install App
              </Button>
            )}
            <ThemeToggleButton variant="navbar" />

            {user ? (
              <>
                <div className="d-flex align-items-center gap-2 px-2 py-1 rounded-pill criteria-box small">
                  <span className="fw-semibold">{user.fullName}</span>
                  <Badge
                    bg={isRecruiter ? 'primary' : 'info'}
                    text={isCandidate ? 'dark' : 'light'}
                  >
                    {user.role}
                  </Badge>
                </div>
                {onLogout && (
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={onLogout}
                    className="d-inline-flex align-items-center gap-1"
                  >
                    <LogOut size={14} />
                    Sign Out
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button
                  variant="outline-primary"
                  size="sm"
                  onClick={() => navigate('/login')}
                >
                  Sign In
                </Button>
                <Button
                  className="btn-brand"
                  size="sm"
                  onClick={() => navigate('/login?mode=register')}
                >
                  Register
                </Button>
              </>
            )}
          </div>
        </header>

        {/* Purposive Mobile Header (< 768px) */}
        <header className="ts-mobile-header">
          <BrandLogo variant="shell" showSlogan={false} />
          <div className="d-flex align-items-center gap-2">
            {canInstall && (
              <Button
                variant="outline-primary"
                size="sm"
                onClick={() => void promptInstall()}
                aria-label="Install App"
                className="px-2 py-1"
              >
                <Download size={15} />
              </Button>
            )}
            <ThemeToggleButton variant="navbar" />
            {!user && (
              <Button className="btn-brand" size="sm" onClick={() => navigate('/login')}>
                Sign In
              </Button>
            )}
          </div>
        </header>

        <main className="ts-main">{children}</main>

        <footer className="ts-footer d-flex justify-content-between align-items-center flex-wrap gap-2">
          <span>TalentScreen - {APP_SLOGAN}</span>
          <span>Smart Recruitment &amp; Candidate Screening</span>
        </footer>
      </div>

      {/* Purposive Mobile Bottom Navigation (< 768px) */}
      <nav className="ts-bottom-nav" aria-label="Mobile navigation">
        {isRecruiter && (
          <>
            <Link
              to="/dashboard"
              className={`ts-bottom-tab ${isPathActive('/dashboard') ? 'active' : ''}`}
            >
              <LayoutGrid size={18} />
              <span>Pipeline</span>
            </Link>
            <Link
              to="/dashboard?tab=screen"
              className={`ts-bottom-tab ${isPathActive('/dashboard', 'screen') ? 'active' : ''}`}
            >
              <Upload size={18} />
              <span>Screen</span>
            </Link>
            <Link
              to="/dashboard?tab=jobs"
              className={`ts-bottom-tab ${isPathActive('/dashboard', 'jobs') ? 'active' : ''}`}
            >
              <Briefcase size={18} />
              <span>Jobs</span>
            </Link>
            <Link
              to="/dashboard?tab=profile"
              className={`ts-bottom-tab ${isPathActive('/dashboard', 'profile') ? 'active' : ''}`}
            >
              <UserCheck size={18} />
              <span>Account</span>
            </Link>
          </>
        )}

        {isCandidate && (
          <>
            <Link
              to="/candidate"
              className={`ts-bottom-tab ${isPathActive('/candidate') ? 'active' : ''}`}
            >
              <FileText size={18} />
              <span>My Apps</span>
            </Link>
            <Link
              to="/candidate?tab=apply"
              className={`ts-bottom-tab ${isPathActive('/candidate', 'apply') ? 'active' : ''}`}
            >
              <Upload size={18} />
              <span>Apply</span>
            </Link>
            <Link
              to="/jobs"
              className={`ts-bottom-tab ${location.pathname === '/jobs' ? 'active' : ''}`}
            >
              <Briefcase size={18} />
              <span>Open Jobs</span>
            </Link>
            <Link
              to="/candidate?tab=profile"
              className={`ts-bottom-tab ${isPathActive('/candidate', 'profile') ? 'active' : ''}`}
            >
              <UserCheck size={18} />
              <span>Account</span>
            </Link>
          </>
        )}

        {!user && (
          <>
            <Link
              to="/jobs"
              className={`ts-bottom-tab ${location.pathname === '/jobs' ? 'active' : ''}`}
            >
              <Briefcase size={18} />
              <span>Open Roles</span>
            </Link>
            <Link to="/login" className="ts-bottom-tab">
              <LogIn size={18} />
              <span>Sign In</span>
            </Link>
            <Link to="/login?mode=register" className="ts-bottom-tab">
              <UserPlus size={18} />
              <span>Register</span>
            </Link>
          </>
        )}
      </nav>
    </div>
  );
}
