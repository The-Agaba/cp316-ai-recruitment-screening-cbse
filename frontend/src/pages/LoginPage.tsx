import { useState, type FormEvent } from 'react';
import { Alert, Button, Card, Col, Form, Row, Tab, Tabs } from 'react-bootstrap';
import { Lock, UserPlus } from 'lucide-react';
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
        setErrorMsg(err.response.data.message);
      } else {
        setErrorMsg('Unable to sign in. Please verify your credentials and try again.');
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

  return (
    <Row className="justify-content-center py-4">
      <Col xs={12} sm={10} md={7} lg={5} style={{ maxWidth: '460px' }}>
        <Card className="card-shadow">
          <Card.Body className="p-4">
            <h4 className="fw-bold mb-1">Welcome to TalentScreen</h4>
            <p className="text-muted small mb-3">Sign in to your account or create a candidate profile.</p>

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
                  <Form.Group className="mb-3" controlId="login-email">
                    <Form.Label className="small fw-semibold">Email Address</Form.Label>
                    <Form.Control
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="name@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </Form.Group>
                  <Form.Group className="mb-3" controlId="login-password">
                    <Form.Label className="small fw-semibold">Password</Form.Label>
                    <Form.Control
                      name="password"
                      type="password"
                      required
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </Form.Group>
                  <Button type="submit" variant="dark" className="w-100" disabled={loading}>
                    {loading ? 'Signing in...' : 'Sign In'}
                  </Button>
                </Form>
              </Tab>

              <Tab
                eventKey="register"
                title={
                  <span>
                    <UserPlus size={14} className="me-1" /> Create Account
                  </span>
                }
              >
                <Form onSubmit={handleRegister}>
                  <Form.Group className="mb-3" controlId="register-fullname">
                    <Form.Label className="small fw-semibold">Full Name</Form.Label>
                    <Form.Control
                      name="fullName"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </Form.Group>
                  <Form.Group className="mb-3" controlId="register-email">
                    <Form.Label className="small fw-semibold">Email Address</Form.Label>
                    <Form.Control
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </Form.Group>
                  <Form.Group className="mb-3" controlId="register-password">
                    <Form.Label className="small fw-semibold">Password (min 6 characters)</Form.Label>
                    <Form.Control
                      name="password"
                      type="password"
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Create a password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </Form.Group>
                  <Button type="submit" variant="dark" className="w-100" disabled={loading}>
                    {loading ? 'Creating account...' : 'Create Candidate Account'}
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
