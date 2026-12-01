import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Col, Form, Modal, Row } from 'react-bootstrap';
import { Briefcase, Play } from 'lucide-react';
import axios from 'axios';
import { authApi, jobsApi } from '../api';
import ThemeToggleButton from '../components/ThemeToggleButton';
import type { AuthUser, JobPosting } from '../types';

interface LoginPageProps {
  onAuthSuccess: (user: AuthUser) => void;
}

interface SlideItem {
  id: string;
  src: string;
  label: string;
  aspect: 'xMidYMid slice' | 'xMidYMid meet';
}

const SLIDE_META: Record<string, { label: string; aspect: 'xMidYMid slice' | 'xMidYMid meet' }> = {
  p1: { label: 'Search career opportunities online', aspect: 'xMidYMid slice' },
  p2: { label: 'Discover matching roles faster', aspect: 'xMidYMid meet' },
  p3: { label: 'Inspect job listings clearly', aspect: 'xMidYMid meet' },
  p4: { label: 'Connect skills and talent teams', aspect: 'xMidYMid meet' },
  p5: { label: 'Explore open positions', aspect: 'xMidYMid meet' },
  p6: { label: 'Smart candidate discovery', aspect: 'xMidYMid meet' },
  p7: { label: 'Showcase career credentials', aspect: 'xMidYMid meet' },
  p8: { label: 'Automate resume evaluation', aspect: 'xMidYMid meet' },
  p9: { label: 'Streamline hiring workflows', aspect: 'xMidYMid meet' },
  p10: { label: 'Match qualifications accurately', aspect: 'xMidYMid meet' },
  p11: { label: 'Build stronger engineering teams', aspect: 'xMidYMid meet' },
};

const imageModules = import.meta.glob('../assets/images/p*.jpg', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const ALL_SLIDES: SlideItem[] = Object.entries(imageModules)
  .map(([path, src]) => {
    const match = path.match(/(p\d+)\.jpg$/i);
    const id = match ? match[1].toLowerCase() : path;
    const meta = SLIDE_META[id] ?? { label: 'Recruitment platform showcase', aspect: 'xMidYMid meet' as const };
    return { id, src, label: meta.label, aspect: meta.aspect };
  })
  .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));

function shuffleSlides(items: SlideItem[], avoidFirstId?: string): SlideItem[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (avoidFirstId && arr.length > 1 && arr[0].id === avoidFirstId) {
    const swapIdx = 1 + Math.floor(Math.random() * (arr.length - 1));
    [arr[0], arr[swapIdx]] = [arr[swapIdx], arr[0]];
  }
  return arr;
}

export default function LoginPage({ onAuthSuccess }: LoginPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [slides, setSlides] = useState<SlideItem[]>(() => shuffleSlides(ALL_SLIDES));
  const [activeSlide, setActiveSlide] = useState(0);

  const [showRolesModal, setShowRolesModal] = useState(false);
  const [openRoles, setOpenRoles] = useState<JobPosting[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(false);

  // Auto-advance and re-shuffle with a fresh sequence after every full cycle
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => {
        if (prev + 1 < slides.length) {
          return prev + 1;
        }
        const lastShownId = slides[prev]?.id;
        setSlides((current) => shuffleSlides(current, lastShownId));
        return 0;
      });
    }, 4200);
    return () => window.clearInterval(timer);
  }, [slides]);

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

  const currentSlide = slides[activeSlide] ?? slides[0];

  return (
    <div className="login-hero-shell">
      {/* Top Hero Navigation (No Home button per requirement) */}
      <header className="login-hero-nav">
        <div className="login-brand-mark">
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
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
          <ThemeToggleButton variant="hero" />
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

          {/* Right Column: Enlarged Layered Organic Blob Showcase */}
          <Col lg={7} className="px-0 px-lg-2">
            <div className="login-blob-stage">
              {currentSlide && (
                <svg
                  viewBox="0 0 680 600"
                  className="w-100 h-auto d-block"
                  role="img"
                  aria-label={currentSlide.label}
                >
                  <defs>
                    <linearGradient id="heroBlobGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#00b8f4" />
                      <stop offset="55%" stopColor="#1d63dc" />
                      <stop offset="100%" stopColor="#6366f1" />
                    </linearGradient>
                    <clipPath id="heroImageClip">
                      <path d="M104,174 C122,58 242,20 364,46 C494,74 606,126 616,256 C626,392 574,536 408,548 C250,560 72,528 50,400 C30,282 88,268 104,174 Z" />
                    </clipPath>
                  </defs>

                  {/* Larger Rear Electric-Blue/Cyan/Indigo Organic Blob */}
                  <path
                    d="M156,142 C214,32 410,20 524,98 C646,182 658,390 582,506 C508,616 254,588 134,510 C28,442 90,268 156,142 Z"
                    fill="url(#heroBlobGrad)"
                  />

                  {/* Larger Offset Contour Stroke */}
                  <path
                    d="M126,148 C184,24 396,8 526,90 C650,170 670,378 588,500 C510,614 246,592 112,504 C-2,428 54,274 126,148 Z"
                    fill="none"
                    stroke="var(--hero-contour)"
                    strokeWidth="2.5"
                  />

                  {/* Foreground Larger Organic Clipped Image Container */}
                  <g clipPath="url(#heroImageClip)">
                    <rect x="25" y="15" width="620" height="560" fill="#ffffff" />
                    <image
                      href={currentSlide.src}
                      x="42"
                      y="32"
                      width="580"
                      height="526"
                      preserveAspectRatio={currentSlide.aspect}
                    />
                  </g>
                </svg>
              )}

              {/* Shuffled Slides Pagination Dots */}
              <div className="login-carousel-dots" role="tablist" aria-label="Showcase slides">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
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
                <div key={job.id} className="p-3 rounded border criteria-box">
                  <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-1">
                    <div className="fw-semibold">{job.title}</div>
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
