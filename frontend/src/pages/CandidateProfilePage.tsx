import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Modal, Spinner } from 'react-bootstrap';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { applicationsApi } from '../api';
import CandidateProfileView from '../components/CandidateProfileView';
import type { AuthUser, CandidateApplication } from '../types';

interface CandidateProfilePageProps {
  user: AuthUser;
}

interface ProfileLocationState {
  application?: CandidateApplication;
}

export default function CandidateProfilePage({ user }: CandidateProfilePageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const appId = Number(id || 0);
  const isRecruiter = user.role === 'RECRUITER';
  const backPath = isRecruiter ? '/dashboard' : '/candidate';
  const backLabel = isRecruiter ? 'Back to Pipeline' : 'Back to My Applications';

  const initialApp = (location.state as ProfileLocationState | null)?.application ?? null;
  const [application, setApplication] = useState<CandidateApplication | null>(
    initialApp && initialApp.id === appId ? initialApp : null
  );
  const [loading, setLoading] = useState(!(initialApp && initialApp.id === appId));
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<'SHORTLISTED' | 'REJECTED' | null>(null);

  const loadApplication = useCallback(async () => {
    if (appId <= 0) {
      setErrorMsg('Invalid candidate application identifier.');
      setLoading(false);
      return;
    }
    setErrorMsg(null);
    try {
      const fresh = await applicationsApi.getById(appId);
      setApplication(fresh);
    } catch {
      setErrorMsg('Unable to load candidate profile details.');
    } finally {
      setLoading(false);
    }
  }, [appId]);

  useEffect(() => {
    void loadApplication();
  }, [loadApplication]);

  const handleConfirmDecision = async () => {
    if (!application || !confirmTarget || !isRecruiter) return;
    const nextStatus = confirmTarget;
    setConfirmTarget(null);
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await applicationsApi.updateStatus(application.id, nextStatus);
      setApplication(res.application);
      setStatusFeedback(
        `${res.application.candidateName} marked as ${res.application.status}. Notification: ${res.application.notificationStatus}.`
      );
    } catch {
      setErrorMsg('Failed to update candidate status.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Loading candidate profile...
      </div>
    );
  }

  if (!application) {
    return (
      <Card className="card-shadow">
        <Card.Body className="p-4 text-center">
          <div className="mb-3 text-muted">
            {errorMsg || 'Candidate profile could not be found or is unavailable.'}
          </div>
          <Button className="btn-brand" size="sm" onClick={() => navigate(backPath)}>
            <ArrowLeft size={15} className="me-1" />
            {backLabel}
          </Button>
        </Card.Body>
      </Card>
    );
  }

  return (
    <div className="candidate-profile-page d-flex flex-column gap-3">
      {errorMsg && (
        <Alert variant="danger" dismissible onClose={() => setErrorMsg(null)} className="mb-0">
          {errorMsg}
        </Alert>
      )}
      {statusFeedback && (
        <Alert variant="success" dismissible onClose={() => setStatusFeedback(null)} className="mb-0">
          {statusFeedback}
        </Alert>
      )}

      <Card className="card-shadow">
        <Card.Body className="p-2 px-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
          <Button
            variant="outline-primary"
            size="sm"
            onClick={() => navigate(backPath)}
            className="d-inline-flex align-items-center gap-1"
          >
            <ArrowLeft size={15} />
            <span>{backLabel}</span>
          </Button>

          {isRecruiter && (
            <Button
              variant="outline-info"
              size="sm"
              onClick={() => navigate(`/resumes/${application.id}`)}
              className="d-inline-flex align-items-center gap-1"
            >
              <ExternalLink size={14} />
              <span>Full Resume</span>
            </Button>
          )}
        </Card.Body>
      </Card>

      <Card className="card-shadow">
        <Card.Body className="p-3 p-md-4">
          <CandidateProfileView
            application={application}
            canModerate={isRecruiter}
            busy={busy}
            onStatusChange={
              isRecruiter ? (_app, nextStatus) => setConfirmTarget(nextStatus) : undefined
            }
          />
        </Card.Body>
      </Card>

      {isRecruiter && (
        <Modal show={confirmTarget !== null} onHide={() => setConfirmTarget(null)} centered>
          <Modal.Header closeButton>
            <Modal.Title>Confirm Decision</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            Mark <strong>{application.candidateName}</strong> as{' '}
            <strong>{confirmTarget}</strong> and send a notification email to{' '}
            <code>{application.candidateEmail}</code>?
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setConfirmTarget(null)}>
              Cancel
            </Button>
            <Button
              variant={confirmTarget === 'SHORTLISTED' ? 'success' : 'danger'}
              onClick={handleConfirmDecision}
            >
              Confirm &amp; Notify
            </Button>
          </Modal.Footer>
        </Modal>
      )}
    </div>
  );
}
