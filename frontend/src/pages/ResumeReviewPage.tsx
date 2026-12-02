import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Form,
  Modal,
  Spinner,
} from 'react-bootstrap';
import {
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  FileText,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { applicationsApi } from '../api';
import type { CandidateApplication, GithubVerificationResponse } from '../types';

export default function ResumeReviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const appId = Number(id || 0);

  const [applications, setApplications] = useState<CandidateApplication[]>([]);
  const [application, setApplication] = useState<CandidateApplication | null>(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'pdf' | 'text'>('pdf');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<'SHORTLISTED' | 'REJECTED' | null>(null);
  const [githubCheck, setGithubCheck] = useState<GithubVerificationResponse | null>(null);
  const [checkingGithub, setCheckingGithub] = useState(false);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [allApps, currentApp] = await Promise.all([
        applicationsApi.search({}),
        appId > 0 ? applicationsApi.getById(appId) : Promise.resolve(null),
      ]);
      setApplications(allApps);
      const chosen = currentApp ?? allApps[0] ?? null;
      setApplication(chosen);

      if (chosen) {
        try {
          const url = await applicationsApi.fetchResumeBlobUrl(chosen.id);
          setPdfBlobUrl((prev) => {
            if (prev) window.URL.revokeObjectURL(prev);
            return url;
          });
        } catch {
          setPdfBlobUrl((prev) => {
            if (prev) window.URL.revokeObjectURL(prev);
            return null;
          });
        }
      }
    } catch {
      setErrorMsg('Unable to load candidate resume document.');
    } finally {
      setLoading(false);
    }
  }, [appId]);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  useEffect(() => {
    return () => {
      if (pdfBlobUrl) window.URL.revokeObjectURL(pdfBlobUrl);
    };
  }, [pdfBlobUrl]);

  const handleSwitchCandidate = (nextId: number) => {
    if (nextId > 0) {
      setGithubCheck(null);
      navigate(`/resumes/${nextId}`);
    }
  };

  const handleVerifyGithub = async () => {
    if (!application) return;
    setCheckingGithub(true);
    try {
      const res = await applicationsApi.verifyGithub(application.id);
      setGithubCheck(res);
    } catch {
      setGithubCheck({
        available: false,
        username: null,
        profileUrl: null,
        publicRepos: 0,
        detectedLanguages: [],
        verifiedClaimedSkills: [],
        note: 'GitHub verification request failed.',
      });
    } finally {
      setCheckingGithub(false);
    }
  };

  const handleDownload = async () => {
    if (!application) return;
    setDownloading(true);
    try {
      await applicationsApi.downloadResume(application.id, application.resumeFilename);
    } catch {
      setErrorMsg('Unable to download original PDF document.');
    } finally {
      setDownloading(false);
    }
  };

  const handleConfirmDecision = async () => {
    if (!application || !confirmTarget) return;
    const targetStatus = confirmTarget;
    setConfirmTarget(null);
    setBusy(true);
    try {
      const res = await applicationsApi.updateStatus(application.id, targetStatus);
      setApplication(res.application);
      setApplications((prev) =>
        prev.map((item) => (item.id === res.application.id ? res.application : item))
      );
      setStatusFeedback(
        `${res.application.candidateName} updated to ${res.application.status}.`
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
        Loading full resume reader...
      </div>
    );
  }

  if (!application) {
    return (
      <Card className="card-shadow">
        <Card.Body className="p-4 text-center">
          <div className="mb-3 text-muted">No uploaded resume found for review.</div>
          <Button className="btn-brand" onClick={() => navigate('/dashboard')}>
            <ArrowLeft size={15} className="me-1" /> Back to Pipeline
          </Button>
        </Card.Body>
      </Card>
    );
  }

  return (
    <div className="d-flex flex-column gap-3">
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

      {/* Top Navigation & Candidate Switcher */}
      <Card className="card-shadow">
        <Card.Body className="p-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <Button
              variant="outline-primary"
              size="sm"
              onClick={() => navigate('/dashboard')}
              className="d-inline-flex align-items-center gap-1"
            >
              <ArrowLeft size={15} /> Back to Pipeline
            </Button>

            <Form.Select
              id="resume-reader-candidate-select"
              name="resumeCandidateSelect"
              size="sm"
              style={{ maxWidth: 320 }}
              aria-label="Switch candidate resume"
              value={application.id}
              onChange={(e) => handleSwitchCandidate(Number(e.target.value))}
            >
              {applications.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.candidateName} ({item.jobTitle})
                </option>
              ))}
            </Form.Select>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <Button
              variant="outline-primary"
              size="sm"
              disabled={downloading}
              onClick={handleDownload}
              className="d-inline-flex align-items-center gap-1"
            >
              {downloading ? <Spinner size="sm" animation="border" /> : <Download size={14} />}
              <span>Download PDF</span>
            </Button>
            <Button
              variant={application.status === 'SHORTLISTED' ? 'secondary' : 'success'}
              size="sm"
              disabled={busy || application.status === 'SHORTLISTED'}
              aria-disabled={busy || application.status === 'SHORTLISTED'}
              onClick={() => setConfirmTarget('SHORTLISTED')}
              className="ts-decision-btn d-inline-flex align-items-center gap-1"
            >
              <Check size={14} /> {application.status === 'SHORTLISTED' ? 'Shortlisted' : 'Shortlist'}
            </Button>
            <Button
              variant={
                application.status === 'REJECTED'
                  ? 'secondary'
                  : application.status === 'SHORTLISTED'
                    ? 'danger'
                    : 'outline-danger'
              }
              size="sm"
              disabled={busy || application.status === 'REJECTED'}
              aria-disabled={busy || application.status === 'REJECTED'}
              onClick={() => setConfirmTarget('REJECTED')}
              className="ts-decision-btn d-inline-flex align-items-center gap-1"
            >
              <X size={14} /> {application.status === 'REJECTED' ? 'Rejected' : 'Reject'}
            </Button>
          </div>
        </Card.Body>
      </Card>

      {/* Candidate Identity Header */}
      <Card className="card-shadow">
        <Card.Body className="p-3 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <div className="d-flex align-items-center flex-wrap gap-2 mb-1">
              <h4 className="fw-bold mb-0">{application.candidateName}</h4>
              <Badge
                bg={
                  application.status === 'SHORTLISTED'
                    ? 'success'
                    : application.status === 'REJECTED'
                      ? 'danger'
                      : 'primary'
                }
              >
                {application.status}
              </Badge>
              {application.submissionSource === 'RECRUITER' && (
                <span className="badge-recruiter-upload">
                  <ShieldAlert size={12} /> Added by Recruiter
                </span>
              )}
              {(application.keywordStuffingRisk === 'HIGH' ||
                application.keywordStuffingRisk === 'MEDIUM') ? (
                <span
                  className={
                    application.keywordStuffingRisk === 'HIGH'
                      ? 'badge-stuffing-high'
                      : 'badge-stuffing-medium'
                  }
                >
                  <ShieldAlert size={12} /> Verify Claimed Skills ({application.keywordStuffingRisk})
                </span>
              ) : (
                <span className="badge-quiz-pass">
                  <ShieldCheck size={12} /> Context Verified
                </span>
              )}
              {application.quizScore != null && (
                <span className={application.quizScore >= 60 ? 'badge-quiz-pass' : 'badge-quiz-low'}>
                  Skill Check: {application.quizScore.toFixed(0)}% ({application.quizCorrectCount}/
                  {application.quizTotalQuestions})
                </span>
              )}
            </div>
            <div className="small text-muted">
              {application.candidateEmail} | Applied for <strong>{application.jobTitle}</strong> |{' '}
              <span className="ts-mono">{application.resumeFilename}</span> ({application.pageCount} pg)
            </div>
            {application.verificationNote && (
              <div className="small text-muted mt-1">{application.verificationNote}</div>
            )}
            {(application.evidenceLinks?.length || 0) > 0 && (
              <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
                {application.evidenceLinks?.map((url) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer" className="evidence-link-pill">
                    <ExternalLink size={11} />
                    <span>{url.replace(/^https?:\/\//i, '')}</span>
                  </a>
                ))}
                {application.evidenceLinks?.some((u) => u.toLowerCase().includes('github.com/')) && (
                  <Button
                    variant="outline-info"
                    size="sm"
                    disabled={checkingGithub}
                    onClick={() => void handleVerifyGithub()}
                    className="py-0 px-2"
                    style={{ fontSize: '0.74rem' }}
                  >
                    {checkingGithub ? 'Checking GitHub...' : 'Verify GitHub'}
                  </Button>
                )}
              </div>
            )}
            {githubCheck && (
              <Alert
                variant={githubCheck.available ? 'info' : 'warning'}
                className="py-2 px-3 small mt-2 mb-0"
              >
                <div className="fw-semibold">{githubCheck.note}</div>
                {githubCheck.detectedLanguages.length > 0 && (
                  <div>
                    <strong>Repo Languages:</strong> {githubCheck.detectedLanguages.join(', ')}
                  </div>
                )}
              </Alert>
            )}
          </div>

          <div className="d-flex align-items-center gap-2">
            <div className="criteria-box px-3 py-2 text-center">
              <div className="small text-muted">Match Score</div>
              <div className="ts-mono fs-5 fw-bold text-primary">
                {application.totalScore.toFixed(1)} / 100
              </div>
            </div>
          </div>
        </Card.Body>
      </Card>

      {/* View Mode Tabs + Full Unsummarized Resume Viewer */}
      <Card className="card-shadow">
        <Card.Header className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <span className="fw-semibold d-flex align-items-center gap-2">
            <FileText size={16} className="text-primary" /> Full Unsummarized Resume Document
          </span>
          <div className="filter-pill-row">
            <button
              type="button"
              className={`filter-pill-btn ${activeView === 'pdf' ? 'active' : ''}`}
              onClick={() => setActiveView('pdf')}
            >
              Original PDF Document
            </button>
            <button
              type="button"
              className={`filter-pill-btn ${activeView === 'text' ? 'active' : ''}`}
              onClick={() => setActiveView('text')}
            >
              Full Extracted Text
            </button>
          </div>
        </Card.Header>
        <Card.Body className="p-3">
          {activeView === 'pdf' ? (
            pdfBlobUrl ? (
              <iframe
                src={pdfBlobUrl}
                title={`Full PDF Resume - ${application.candidateName}`}
                className="resume-reader-frame"
              />
            ) : (
              <div className="criteria-box p-4 text-center text-muted small">
                Original PDF preview could not be embedded. Switch to{' '}
                <strong>Full Extracted Text</strong> or click <strong>Download PDF</strong>.
              </div>
            )
          ) : (
            <div className="resume-fulltext-sheet">
              {application.fullResumeText || application.resumeExcerpt || 'No extracted text stored.'}
            </div>
          )}
        </Card.Body>
      </Card>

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
    </div>
  );
}
