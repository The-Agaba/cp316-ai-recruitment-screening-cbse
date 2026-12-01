import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, Col, Form, Row } from 'react-bootstrap';
import { Briefcase, Download, Play } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { authApi } from '../api';
import BrandLogo from '../components/BrandLogo';
import ThemeToggleButton from '../components/ThemeToggleButton';
import { usePwaInstall } from '../hooks/usePwaInstall';
import type { AuthUser } from '../types';

interface LoginPageProps {
  onAuthSuccess: (user: AuthUser, redirectTarget?: string | null) => void;
}

interface SlideItem {
  id: string;
  src: string;
  label: string;
}

const SLIDE_META: Record<string, string> = {
  p1: 'Search career opportunities online',
  p2: 'Discover matching roles faster',
  p3: 'Inspect job listings clearly',
  p4: 'Connect skills and talent teams',
  p5: 'Explore open positions',
  p6: 'Smart candidate discovery',
  p7: 'Showcase career credentials',
  p8: 'Automate resume evaluation',
  p9: 'Streamline hiring workflows',
  p10: 'Match qualifications accurately',
  p11: 'Build stronger engineering teams',
};

// Load only slide images (p*.jpg) so logo assets are never included in the carousel
const imageModules = import.meta.glob('../assets/images/p*.jpg', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const ALL_SLIDES: SlideItem[] = Object.entries(imageModules)
  .map(([path, src]) => {
    const match = path.match(/(p\d+)\.jpg$/i);
    const id = match ? match[1].toLowerCase() : path;
    return {
      id,
      src,
      label: SLIDE_META[id] ?? 'Recruitment platform showcase',
    };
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
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const redirectPath = searchParams.get('redirect');
  const jobIdParam = searchParams.get('jobId');

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [slides, setSlides] = useState<SlideItem[]>(() => shuffleSlides(ALL_SLIDES));
  const [activeSlide, setActiveSlide] = useState(0);
  const { canInstall, promptInstall } = usePwaInstall();

  useEffect(() => {
    setMode(searchParams.get('mode') === 'register' ? 'register' : 'login');
  }, [searchParams]);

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const user =
        mode === 'login'
          ? await authApi.login(email, password)
          : await authApi.register(fullName, email, password, 'CANDIDATE');

      let target: string | null = null;
      if (user.role === 'CANDIDATE' && (redirectPath || jobIdParam)) {
        const base = redirectPath && redirectPath.startsWith('/') ? redirectPath : '/candidate';
        target = jobIdParam ? `${base}?jobId=${encodeURIComponent(jobIdParam)}` : base;
      }
      onAuthSuccess(user, target);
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
        <BrandLogo variant="hero" showSlogan />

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
          <button type="button" className="login-nav-btn" onClick={() => navigate('/jobs')}>
            Open Roles
          </button>
          {canInstall && (
            <button
              type="button"
              className="login-nav-btn d-inline-flex align-items-center gap-1"
              onClick={() => void promptInstall()}
            >
              <Download size={13} />
              Install App
            </button>
          )}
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
              {mode === 'login' ? 'to TalentScreen' : 'Right Talent. Right Role.'}
            </h2>
            <p className="login-subcopy">
              {mode === 'login'
                ? 'Access your recruitment workspace or candidate portal to submit resumes, inspect NLP match scores, and manage hiring pipelines.'
                : 'Register as a candidate to apply for active openings, upload your PDF resume, and track your evaluation in real time.'}
            </p>

            {jobIdParam && (
              <Alert
                variant="info"
                className="py-2 px-3 small mb-3 d-flex align-items-center gap-2"
                style={{ maxWidth: '340px', borderRadius: '0.85rem' }}
              >
                <Briefcase size={15} className="flex-shrink-0" />
                <span>Sign in or register to continue applying for your selected position.</span>
              </Alert>
            )}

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

          {/* Right Column: Enlarged Layered Organic Blob Showcase (Edge-to-Edge Fill, Zero White Bars) */}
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

                  {/* Rear Electric-Blue/Cyan/Indigo Organic Blob */}
                  <path
                    d="M156,142 C214,32 410,20 524,98 C646,182 658,390 582,506 C508,616 254,588 134,510 C28,442 90,268 156,142 Z"
                    fill="url(#heroBlobGrad)"
                  />

                  {/* Offset Contour Stroke */}
                  <path
                    d="M126,148 C184,24 396,8 526,90 C650,170 670,378 588,500 C510,614 246,592 112,504 C-2,428 54,274 126,148 Z"
                    fill="none"
                    stroke="var(--hero-contour)"
                    strokeWidth="2.5"
                  />

                  {/* Full-Bleed Edge-to-Edge Clipped Slide Image (No White Padding Bars) */}
                  <g clipPath="url(#heroImageClip)">
                    <image
                      href={currentSlide.src}
                      x="25"
                      y="18"
                      width="610"
                      height="548"
                      preserveAspectRatio="xMidYMid slice"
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

      <footer className="login-hero-footer d-flex align-items-center justify-content-between flex-wrap gap-2">
        <span>TalentScreen - Right Talent. Right Role.</span>
        <button
          type="button"
          className="btn btn-link btn-sm p-0 text-decoration-none"
          style={{ color: 'inherit' }}
          onClick={() => navigate('/jobs')}
        >
          Browse Open Positions
        </button>
      </footer>
    </div>
  );
}
