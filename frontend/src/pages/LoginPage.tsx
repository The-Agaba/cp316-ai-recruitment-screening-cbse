import { useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row, Tab, Tabs } from 'react-bootstrap';
import { KeyRound, Lock, UserPlus } from 'lucide-react';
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
  const [role, setRole] = useState<'RECRUITER' | 'CANDIDATE'>('CANDIDATE');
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
      const user = await authApi.register(fullName, email, password, role);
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
      setErrorMsg('Demo login failed. Verify backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Row className="justify-content-center align-items-center py-4">
      <Col lg={6} md={8}>
        <Card className="card-shadow">
          <Card.Body className="p-4">
            <div className="d-flex justify-content-between align-items-start mb-3">
              <div>
                <h4 className="fw-bold mb-1">AI-Assisted Recruitment Screening System</h4>
                <p className="text-muted small mb-0">
                  Component-Based Software Engineering (CBSE) Demo | Spring Security 6 + JWT
                </p>
              </div>
              <Badge bg="primary">Group 5</Badge>
            </div>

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
                    <Form.Label>Email Address</Form.Label>
                    <Form.Control
                      type="email"
                      required
                      placeholder="recruiter@udom.ac.tz"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label>Password</Form.Label>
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
                  <div className="fw-semibold small mb-2 d-flex align-items-center gap-1">
                    <KeyRound size={14} /> One-Click Demo Accounts
                  </div>
                  <div className="d-flex flex-wrap gap-2">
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
                    <UserPlus size={14} className="me-1" /> Register
                  </span>
                }
              >
                <Form onSubmit={handleRegister}>
                  <Form.Group className="mb-3">
                    <Form.Label>Full Name</Form.Label>
                    <Form.Control
                      type="text"
                      required
                      placeholder="e.g. Daniel Elias"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label>Email Address</Form.Label>
                    <Form.Control
                      type="email"
                      required
                      placeholder="name@udom.ac.tz"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label>Password (min 6 chars)</Form.Label>
                    <Form.Control
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label>Account Role</Form.Label>
                    <Form.Select
                      value={role}
                      onChange={(e) => setRole(e.target.value as 'RECRUITER' | 'CANDIDATE')}
                    >
                      <option value="CANDIDATE">Candidate</option>
                      <option value="RECRUITER">Recruiter</option>
                    </Form.Select>
                  </Form.Group>
                  <Button type="submit" variant="success" className="w-100" disabled={loading}>
                    {loading ? 'Creating Account...' : 'Create Account'}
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
