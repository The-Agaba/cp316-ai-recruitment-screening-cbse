import { useEffect, useState } from 'react';
import { Alert, Button, Card, Spinner } from 'react-bootstrap';
import { CheckCircle2, MailCheck, ShieldAlert } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { authApi } from '../api';
import type { AuthUser } from '../types';

interface VerifyEmailPageProps {
  user: AuthUser | null;
  onEmailVerified?: (verifiedEmail: string) => void;
}

export default function VerifyEmailPage({ user, onEmailVerified }: VerifyEmailPageProps) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [loading, setLoading] = useState(Boolean(token));
  const [verified, setVerified] = useState(false);
  const [message, setMessage] = useState(
    token ? 'Verifying your email address...' : 'Verification token is missing from this link.'
  );

  useEffect(() => {
    if (!token) return;
    let active = true;
    (async () => {
      try {
        const res = await authApi.verifyEmail(token);
        if (!active) return;
        setVerified(res.verified);
        setMessage(res.message);
        if (res.verified && res.email && onEmailVerified) {
          onEmailVerified(res.email);
        }
      } catch (err) {
        if (!active) return;
        setVerified(false);
        if (axios.isAxiosError(err) && err.response?.data?.message) {
          setMessage(err.response.data.message);
        } else {
          setMessage('Unable to verify email token. It may have expired or already been used.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token, onEmailVerified]);

  return (
    <div className="d-flex justify-content-center py-4">
      <Card className="card-shadow w-100" style={{ maxWidth: 520 }}>
        <Card.Header className="fw-semibold d-flex align-items-center gap-2">
          <MailCheck size={18} className="text-primary" /> Email Address Verification
        </Card.Header>
        <Card.Body className="p-4 text-center">
          {loading ? (
            <div className="py-4 text-muted">
              <Spinner animation="border" size="sm" className="me-2" />
              Validating verification link...
            </div>
          ) : verified ? (
            <>
              <div className="text-success mb-3">
                <CheckCircle2 size={46} />
              </div>
              <h5 className="fw-bold mb-2">Email Confirmed</h5>
              <Alert variant="success" className="small text-start">
                {message}
              </Alert>
              <div className="d-flex justify-content-center gap-2 flex-wrap mt-3">
                {user ? (
                  <Button className="btn-brand" onClick={() => navigate('/')}>
                    Continue to Workspace
                  </Button>
                ) : (
                  <Button className="btn-brand" onClick={() => navigate('/login')}>
                    Sign In to Continue
                  </Button>
                )}
                <Button variant="outline-primary" onClick={() => navigate('/jobs')}>
                  Explore Open Roles
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="text-warning mb-3">
                <ShieldAlert size={44} />
              </div>
              <h5 className="fw-bold mb-2">Verification Link Issue</h5>
              <Alert variant="warning" className="small text-start">
                {message}
              </Alert>
              <div className="d-flex justify-content-center gap-2 flex-wrap mt-3">
                <Button variant="outline-primary" onClick={() => navigate(user ? '/candidate' : '/login')}>
                  {user ? 'Return to Candidate Portal' : 'Go to Sign In'}
                </Button>
              </div>
            </>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}
