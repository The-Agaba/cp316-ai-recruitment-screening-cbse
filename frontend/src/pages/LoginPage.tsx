import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Col, Form, Modal, Row } from 'react-bootstrap';
import { Briefcase, Play } from 'lucide-react';
import axios from 'axios';
import { authApi, jobsApi } from '../api';
import type { AuthUser, JobPosting } from '../types';
import p1Img from '../assets/images/p1.jpg';
import p2Img from '../assets/images/p2.jpg';
import p3Img from '../assets/images/p3.jpg';
import p4Img from '../assets/images/p4.jpg';

interface LoginPageProps {
  onAuthSuccess: (user: AuthUser) => void;
}

const SLIDES = [
  { src: p1Img, label: 'Search career opportunities online', aspect: 'xMidYMid slice' as const },
  { src: p2Img, label: 'Discover matching roles faster', aspect: 'xMidYMid meet' as const },
  { src: p3Img, label: 'Evaluate skills and qualifications', aspect: 'xMidYMid meet' as const },
  { src: p4Img, label: 'Connect talent with hiring teams', aspect: 'xMidYMid meet' as const },
];

export default function LoginPage({ onAuthSuccess }: LoginPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const [showRolesModal, setShowRolesModal] = useState(false);
  const [openRoles, setOpenRoles] = useState<JobPosting[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const handleOpenRoles = async () => {
    setShowRolesModal(true);
    setLoadingRoles(true);
    try {
      const list = await jobsApi.list();
      setOpenRoles(list);
    } catch {
      setOpenRoles([]);
    } finally {
      setLoadingRoles(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const user =
        mode === 'login'
          ? await authApi.login(email, password)
          : await authApi.register(fullName, email, password, 'CANDIDATE');
      onAuthSuccess(user);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setErrorMsg(err.response.data.message);
      } else {
        setErrorMsg(
          mode === 'login'
            ? 'Unable to sign in. Please verify your credentials and try again.'
            : 'Registration failed. Please check your details and try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const currentSlide = SLIDES[activeSlide];

  return (
    <div className="login-hero-shell">
      {/* Top Hero Navigation (No Home button per design requirement) */}
      <header className="login-hero-nav">
        <div className="login-brand-mark">
          <svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <circle cx="18" cy="7" r="4" fill="#f97316" />
            <path d="M9 14c0-2.5 2-4 4.5-4h9c2.5 0 4.5 1.5 4.5 4v10a9 9 0 0 1-18 0V14Z" fill="#00b8f4" />
            <path d="M13 14v9a5 5 0 0 0 10 0v-9" stroke="#0b1d33" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M9 22a9 9 0 0 0 9 7v-5a4 4 0 0 1-4-4H9Z" fill="#10b981" />
          </svg>
          <span>TALENTSCREEN</span>
        </div>

        <nav className="login-nav-links" aria-label="Authentication navigation">
          <button
            type="button"
            className={`login-nav-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`login-nav-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setErrorMsg(null);
            }}
          >
            Register
          </button>
          <button type="button" className="login-nav-btn" onClick={handleOpenRoles}>
            Open Roles
          </button>
        </nav>
      </header>

      {/* Main Split Hero Content */}
      <main className="login-hero-main">
        <Row className="align-items-center g-4 w-100 mx-0">
          <Col lg={5} className="px-0 px-lg-2">
            <h1 className="login-headline-primary">
              {mode === 'login' ? 'Sign In Now' : 'Create Account'}
            </h1>
            <h2 className="login-headline-accent">
              {mode === 'login' ? 'to TalentScreen' : 'Start Your Search'}
            </h2>
            <p className="login-subcopy">
              {mode === 'login'
                ? 'Access your recruitment workspace or candidate portal to submit resumes, track screening scores, and manage hiring pipelines.'
                : 'Register as a candidate to apply for active openings, upload your PDF resume, and follow your application status in real time.'}
            </p>

            {errorMsg && (
              <Alert
                variant="danger"
                dismissible
                onClose={() => setErrorMsg(null)}
                className="py-2 px-3 small mb-3"
                style={{ maxWidth: '340px', borderRadius: '0.85rem' }}
              >
                {errorMsg}
              </Alert>
            )}

            <Form onSubmit={handleSubmit} className="login-pill-stack">
              {mode === 'register' && (
                <Form.Group controlId="register-fullname">
                  <Form.Label className="visually-hidden">Full Name</Form.Label>
                  <Form.Control
                    name="fullName"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Full Name"
                    className="login-pill-input"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </Form.Group>
              )}

              <Form.Group controlId="auth-email">
                <Form.Label className="visually-hidden">Email Address</Form.Label>
                <Form.Control
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="Email"
                  className="login-pill-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Form.Group>

              <Form.Group controlId="auth-password">
                <Form.Label className="visually-hidden">Password</Form.Label>
                <Form.Control
                  name="password"
                  type="password"
                  required
                  minLength={mode === 'register' ? 6 : undefined}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder={mode === 'register' ? 'Password (min 6 chars)' : 'Password'}
                  className="login-pill-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Form.Group>

              <div className="d-flex align-items-center gap-3 flex-wrap pt-1">
                <Button type="submit" className="login-cta-btn" disabled={loading}>
                  <span>
                    {loading
                      ? mode === 'login'
                        ? 'Signing In...'
                        : 'Creating...'
                      : mode === 'login'
                        ? 'Login'
                        : 'Register'}
                  </span>
                  <Play size={12} fill="currentColor" aria-hidden="true" />
                </Button>

                <button
                  type="button"
                  className="btn btn-link btn-sm text-info text-decoration-none p-0"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login');
                    setErrorMsg(null);
                  }}
                >
                  {mode === 'login' ? 'Need a candidate account?' : 'Already have an account?'}
                </button>
              </div>
            </Form>
          </Col>

          {/* Right Column: Layered Organic Blob Image Showcase */}
          <Col lg={7} className="px-0 px-lg-2">
            <div className="login-blob-stage">
              <svg
                viewBox="0 0 640 560"
                className="w-100 h-auto d-block"
                role="img"
                aria-label={currentSlide.label}
              >
                <defs>
                  <linearGradient id="heroBlobGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#00b8f4" />
                    <stop offset="100%" stopColor="#1d63dc" />
                  </linearGradient>
                  <clipPath id="heroImageClip">
                    <path d="M128,176 C140,80 232,38 332,66 C446,98 548,140 554,250 C560,364 522,492 384,504 C252,516 96,496 76,386 C58,284 116,258 128,176 Z" />
                  </clipPath>
                </defs>

                {/* Rear Vibrant Cobalt/Cyan Gradient Blob */}
                <path
                  d="M172,148 C222,52 386,44 486,112 C594,186 606,368 538,468 C472,564 252,538 148,472 C56,414 114,262 172,148 Z"
                  fill="url(#heroBlobGrad)"
                />

                {/* Offset Crisp White Contour Stroke */}
                <path
                  d="M148,154 C196,44 374,26 488,104 C598,180 618,354 544,462 C474,562 246,544 128,468 C24,400 84,266 148,154 Z"
                  fill="none"
                  stroke="rgba(255,255,255,0.85)"
                  strokeWidth="2.5"
                />

                {/* Foreground Organic Clipped Image Container */}
                <g clipPath="url(#heroImageClip)">
                  <rect x="40" y="30" width="560" height="500" fill="#ffffff" />
                  <image
                    href={currentSlide.src}
                    x="60"
                    y="45"
                    width="505"
                    height="470"
                    preserveAspectRatio={currentSlide.aspect}
                  />
                </g>
              </svg>

              {/* Interactive 4-Slide Pagination Dots matching reference */}
              <div className="login-carousel-dots" role="tablist" aria-label="Showcase slides">
                {SLIDES.map((slide, idx) => (
                  <button
                    key={slide.label}
                    type="button"
                    aria-label={`View slide ${idx + 1}: ${slide.label}`}
                    aria-selected={idx === activeSlide}
                    className={`login-dot-btn ${idx === activeSlide ? 'active' : ''}`}
                    onClick={() => setActiveSlide(idx)}
                  />
                ))}
              </div>
            </div>
          </Col>
        </Row>
      </main>

      <footer className="login-hero-footer">
        www.talentscreen.app
      </footer>

      {/* Open Roles Preview Modal */}
      <Modal show={showRolesModal} onHide={() => setShowRolesModal(false)} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title className="d-flex align-items-center gap-2 fs-5">
            <Briefcase size={18} className="text-primary" /> Active Job Openings
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {loadingRoles ? (
            <div className="text-muted small py-3">Loading available positions...</div>
          ) : openRoles.length === 0 ? (
            <div className="text-muted small py-3">No open roles available right now.</div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {openRoles.map((job) => (
                <div key={job.id} className="p-3 rounded border bg-light">
                  <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-1">
                    <div className="fw-semibold text-dark">{job.title}</div>
                    <Badge bg="primary">{job.location}</Badge>
                  </div>
                  <div className="small text-muted mb-1">{job.description}</div>
                  <div className="small">
                    <strong>Skills:</strong> {job.requiredSkills} | <strong>Min Exp:</strong> {job.minExperienceYears} yrs
                  </div>
                </div>
              ))}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowRolesModal(false)}>
            Close
          </Button>
          <Button
            className="btn-brand"
            onClick={() => {
              setShowRolesModal(false);
              setMode('register');
            }}
          >
            Register to Apply
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
