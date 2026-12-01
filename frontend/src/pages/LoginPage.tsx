import { useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row, Tab, Tabs } from 'react-bootstrap';
import { CheckCircle2, KeyRound, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import axios from 'axios';
import { authApi } from '../api';
import type { AuthUser } from '../types';

interface LoginPageProps {
  onAuthSuccess: (user: AuthUser) => void;
}

export default function LoginPage({ onAuthSuccess }: LoginPageProps) {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const user = await authApi.login(email, password);
      onAuthSuccess(user);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        const comp = err.response.data.component ? `[${err.response.data.component}] ` : '';
        setErrorMsg(`${comp}${err.response.data.message}`);
      } else {
        setErrorMsg('Login failed. Ensure the Spring Boot backend is running on port 8080.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const user = await authApi.register(fullName, email, password, 'CANDIDATE');
      onAuthSuccess(user);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setErrorMsg(err.response.data.message);
      } else {
        setErrorMsg('Registration failed. Please check your details and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setLoading(true);
    setErrorMsg(null);
    try {
      const user = await authApi.login(demoEmail, demoPassword);
      onAuthSuccess(user);
    } catch {
      setErrorMsg('Demo login failed. Verify backend server is running on port 8080.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Row className="justify-content-center align-items-stretch py-3 g-4">
      <Col lg={5}>
        <Card className="card-shadow h-100 border-0 bg-white">
          <Card.Body className="p-4 d-flex flex-column justify-content-between">
            <div>
              <Badge bg="primary" className="mb-2">CP 316 Assignment 1 - Group 5</Badge>
              <h4 className="fw-bold mb-2">AI-Assisted Recruitment Screening System</h4>
              <p className="text-muted small mb-3">
                A Component-Based Software Engineering (CBSE) recruitment decision-support platform integrating
                six open-source components with an original Candidate Ranking Engine.
              </p>
              <div className="d-flex flex-column gap-2 small">
                <div className="d-flex align-items-start gap-2">
                  <CheckCircle2 size={16} className="text-success mt-1 flex-shrink-0" />
                  <span><strong>Digital & Scanned PDFs:</strong> Apache PDFBox 3.0.3 with automatic Tesseract OCR fallback.</span>
                </div>
                <div className="d-flex align-items-start gap-2">
                  <CheckCircle2 size={16} className="text-success mt-1 flex-shrink-0" />
                  <span><strong>NLP Extraction:</strong> Apache OpenNLP 2.5.1 skill, degree, and certification recognition.</span>
                </div>
                <div className="d-flex align-items-start gap-2">
                  <CheckCircle2 size={16} className="text-success mt-1 flex-shrink-0" />
                  <span><strong>Transparent Scoring:</strong> Deterministic rule-based 50/25/15/10 weighting for human review.</span>
                </div>
                <div className="d-flex align-items-start gap-2">
                  <CheckCircle2 size={16} className="text-success mt-1 flex-shrink-0" />
                  <span><strong>Real Local SMTP & Fault Trace:</strong> Spring Mail + GreenMail outbox and live exception attribution.</span>
                </div>
              </div>
            </div>

            <div className="decision-banner p-3 small mt-4">
              <div className="fw-semibold d-flex align-items-center gap-1 mb-1">
                <ShieldCheck size={15} /> Decision-Support & Security Notice
              </div>
              <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                Scores are advisory rule-based NLP evaluations intended for human recruiter review. Candidate self-registration
                creates isolated CANDIDATE accounts; recruiter accounts are provisioned separately.
              </div>
            </div>
          </Card.Body>
        </Card>
      </Col>

      <Col lg={5}>
        <Card className="card-shadow h-100">
          <Card.Body className="p-4">
            <h5 className="fw-bold mb-1">Account Access</h5>
            <p className="text-muted small mb-3">Secured by Spring Security 6 + stateless JWT</p>

            {errorMsg && (
              <Alert variant="danger" dismissible onClose={() => setErrorMsg(null)}>
                {errorMsg}
              </Alert>
            )}

            <Tabs
              activeKey={activeTab}
              onSelect={(k) => {
                setActiveTab((k as 'login' | 'register') || 'login');
                setErrorMsg(null);
              }}
              className="mb-3"
            >
              <Tab
                eventKey="login"
                title={
                  <span>
                    <Lock size={14} className="me-1" /> Sign In
                  </span>
                }
              >
                <Form onSubmit={handleLogin}>
                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold">Email Address</Form.Label>
                    <Form.Control
                      type="email"
                      required
                      placeholder="recruiter@udom.ac.tz"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold">Password</Form.Label>
                    <Form.Control
                      type="password"
                      required
                      placeholder="Enter password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </Form.Group>
                  <Button type="submit" variant="primary" className="w-100" disabled={loading}>
                    {loading ? 'Authenticating...' : 'Sign In via Spring Security'}
                  </Button>
                </Form>

                <hr className="my-4" />
                <div className="bg-light p-3 rounded border">
                  <div className="fw-semibold small mb-1 d-flex align-items-center gap-1">
                    <KeyRound size={14} /> Local Evaluation Demo Accounts
                  </div>
                  <div className="text-muted mb-2" style={{ fontSize: '0.78rem' }}>
                    Seeded automatically in local development for CP 316 demonstration only:
                  </div>
                  <div className="d-flex flex-column gap-2">
                    <Button
                      variant="outline-primary"
                      size="sm"
                      disabled={loading}
                      onClick={() => quickLogin('recruiter@udom.ac.tz', 'Recruiter123!')}
                    >
                      Demo Recruiter (recruiter@udom.ac.tz)
                    </Button>
                    <Button
                      variant="outline-success"
                      size="sm"
                      disabled={loading}
                      onClick={() => quickLogin('candidate@udom.ac.tz', 'Candidate123!')}
                    >
                      Demo Candidate (candidate@udom.ac.tz)
                    </Button>
                  </div>
                </div>
              </Tab>

              <Tab
                eventKey="register"
                title={
                  <span>
                    <UserPlus size={14} className="me-1" /> Candidate Sign Up
                  </span>
                }
              >
                <Form onSubmit={handleRegister}>
                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold">Full Name</Form.Label>
                    <Form.Control
                      type="text"
                      required
                      placeholder="e.g. Daniel Elias"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold">Email Address</Form.Label>
                    <Form.Control
                      type="email"
                      required
                      placeholder="name@udom.ac.tz"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold">Password (min 6 characters)</Form.Label>
                    <Form.Control
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </Form.Group>
                  <div className="text-muted small mb-3">
                    Public sign-up creates a <strong>CANDIDATE</strong> role account with isolated application access.
                  </div>
                  <Button type="submit" variant="success" className="w-100" disabled={loading}>
                    {loading ? 'Creating Account...' : 'Create Candidate Account'}
                  </Button>
                </Form>
              </Tab>
            </Tabs>
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
}
