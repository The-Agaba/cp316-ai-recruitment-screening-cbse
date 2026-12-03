import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Form,
  Modal,
  ProgressBar,
  Row,
  Spinner,
} from 'react-bootstrap';
import { Briefcase, CheckCircle2, Clock, Eye, FileText, LogOut, MailCheck, PlayCircle, ShieldAlert, Upload } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { applicationsApi, authApi, jobsApi } from '../api';
import CandidateDetailModal, { shouldUseCandidatePopup } from '../components/CandidateDetailModal';
import type {
  AuthUser,
  CandidateApplication,
  JobPosting,
  QuizPaperResponse,
  QuizResultResponse,
} from '../types';

interface CandidatePortalPageProps {
  user: AuthUser;
  onLogout: () => void;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatSubmittedDate(isoDate?: string): string {
  if (!isoDate) return 'Submitted recently';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Submitted recently';
  return `Submitted ${parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })}`;
}

export default function CandidatePortalPage({ user, onLogout }: CandidatePortalPageProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'apps';
  const paramJobId = Number(searchParams.get('jobId') || 0);

  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<number>(paramJobId || 0);
  const [myApps, setMyApps] = useState<CandidateApplication[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [detailApp, setDetailApp] = useState<CandidateApplication | null>(null);

  const handleInspectApplication = (app: CandidateApplication) => {
    if (!shouldUseCandidatePopup()) {
      navigate(`/candidates/${app.id}`, { state: { application: app } });
      return;
    }
    setDetailApp(app);
  };
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ variant: string; text: string } | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);

  const [quizPaper, setQuizPaper] = useState<QuizPaperResponse | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitting, setQuizSubmitting] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizResultResponse | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizRemainingSec, setQuizRemainingSec] = useState<number | null>(null);
  const [proctorWarning, setProctorWarning] = useState<string | null>(null);

  const quizPaperRef = useRef<QuizPaperResponse | null>(null);
  const quizAnswersRef = useRef<Record<string, number>>({});
  const quizSubmittingRef = useRef(false);
  const quizResultRef = useRef<QuizResultResponse | null>(null);

  quizPaperRef.current = quizPaper;
  quizAnswersRef.current = quizAnswers;
  quizResultRef.current = quizResult;

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [jobList, appList] = await Promise.all([jobsApi.list(), applicationsApi.myApplications()]);
      setJobs(jobList);
      setMyApps(appList);
      if (jobList.length > 0) {
        setSelectedJobId((prev) => {
          if (paramJobId > 0 && jobList.some((j) => j.id === paramJobId)) return paramJobId;
          return prev > 0 && jobList.some((j) => j.id === prev) ? prev : jobList[0].id;
        });
      }
    } catch {
      setFeedback({ variant: 'danger', text: 'Failed to load open jobs and applications.' });
    } finally {
      setLoading(false);
    }
  }, [paramJobId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApply = async (e: FormEvent) => {
    e.preventDefault();
    if (!file || !selectedJobId) return;
    if (file.size > 10 * 1024 * 1024) {
      setFeedback({ variant: 'danger', text: 'Selected file exceeds the 10 MB maximum upload size.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('jobId', String(selectedJobId));
      fd.append('candidateName', user.fullName);
      fd.append('candidateEmail', user.email);
      fd.append('sendEmail', 'true');
      fd.append('file', file);
      const res = await applicationsApi.screenUpload(fd);
      setFeedback({
        variant: 'success',
        text: `Application submitted! Match score: ${res.application.totalScore.toFixed(1)}/100. Complete the 5-question Skill Check to verify your skills.`,
      });
      setFile(null);
      setSearchParams({});
      await loadData();
      void openSkillQuiz(res.application.id);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setFeedback({ variant: 'danger', text: err.response.data.message });
      } else {
        setFeedback({ variant: 'danger', text: 'Resume submission failed. Please try again.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const submitQuizAnswers = useCallback(
    async (reason: 'MANUAL' | 'TIME_LIMIT' | 'SCREEN_SWITCH' | 'PAGE_SWITCH' = 'MANUAL') => {
      const currentPaper = quizPaperRef.current;
      if (!currentPaper || currentPaper.completed || quizResultRef.current || quizSubmittingRef.current) return;
      quizSubmittingRef.current = true;
      setQuizSubmitting(true);
      try {
        const result = await applicationsApi.submitQuiz(
          currentPaper.applicationId,
          quizAnswersRef.current,
          reason
        );
        quizResultRef.current = result;
        setQuizResult(result);
        setQuizRemainingSec(0);
        setProctorWarning(null);
        await loadData();
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.data?.message) {
          setFeedback({ variant: 'warning', text: err.response.data.message });
        } else {
          setFeedback({ variant: 'danger', text: 'Failed to submit skill check answers.' });
        }
      } finally {
        quizSubmittingRef.current = false;
        setQuizSubmitting(false);
      }
    },
    [loadData]
  );

  useEffect(() => {
    if (!quizPaper || quizPaper.completed || quizResult || quizRemainingSec === null) {
      return;
    }
    if (quizRemainingSec <= 0) {
      if (!quizSubmittingRef.current) {
        void submitQuizAnswers('TIME_LIMIT');
      }
      return;
    }
    const timer = window.setTimeout(() => {
      setQuizRemainingSec((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [quizPaper, quizResult, quizRemainingSec, submitQuizAnswers]);

  const isQuizActive = Boolean(quizPaper && !quizPaper.completed && !quizResult);

  // Enforce strict proctored focus lock: block in-app/history navigation & auto-submit immediately on screen/tab switch
  useEffect(() => {
    if (!isQuizActive || !quizPaper) {
      return;
    }

    const activeAppId = quizPaper.applicationId;
    window.history.pushState({ proctoredQuiz: activeAppId }, '', window.location.href);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        setProctorWarning('Screen/tab switch detected. Assessment submitted automatically.');
        void submitQuizAnswers('SCREEN_SWITCH');
      }
    };

    const handleWindowBlur = () => {
      window.setTimeout(() => {
        if (quizResultRef.current || quizSubmittingRef.current || !quizPaperRef.current || quizPaperRef.current.completed) {
          return;
        }
        if (document.hidden || !document.hasFocus()) {
          setProctorWarning('Window focus switch detected. Assessment submitted automatically.');
          void submitQuizAnswers('SCREEN_SWITCH');
        }
      }, 60);
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    const handlePageHide = () => {
      if (quizResultRef.current || quizSubmittingRef.current) return;
      const base = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api').replace(/\/$/, '');
      void fetch(`${base}/applications/${activeAppId}/quiz`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(user.token ? { Authorization: `Bearer ${user.token}` } : {}),
        },
        body: JSON.stringify({
          answers: quizAnswersRef.current,
          submissionReason: 'SCREEN_SWITCH',
        }),
        keepalive: true,
      });
    };

    const handlePopState = () => {
      window.history.pushState({ proctoredQuiz: activeAppId }, '', window.location.href);
      setProctorWarning(
        'Page navigation is locked during an active Skill Check. Submit your answers first; switching screens will submit immediately.'
      );
    };

    const handleCaptureClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('.quiz-proctor-modal .modal-content')) return;
      if (target.closest('a, button, [role="button"], .ts-rail-btn, .ts-bottom-tab')) {
        e.preventDefault();
        e.stopPropagation();
        setProctorWarning(
          'Navigation away from this quiz is blocked while active. Finish here, or switching screens will submit immediately.'
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('popstate', handlePopState);
    document.addEventListener('click', handleCaptureClick, true);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('click', handleCaptureClick, true);
    };
  }, [isQuizActive, quizPaper, submitQuizAnswers, user.token]);

  const openSkillQuiz = async (applicationId: number) => {
    setDetailApp(null);
    setQuizLoading(true);
    setQuizResult(null);
    quizResultRef.current = null;
    setQuizAnswers({});
    quizAnswersRef.current = {};
    setProctorWarning(null);
    try {
      const paper = await applicationsApi.getQuiz(applicationId);
      setQuizPaper(paper);
      setQuizRemainingSec(
        paper.completed ? 0 : (paper.remainingSeconds ?? paper.timeLimitSeconds ?? 300)
      );
    } catch {
      setFeedback({ variant: 'danger', text: 'Unable to load the skill verification quiz.' });
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSubmitQuiz = async (e: FormEvent) => {
    e.preventDefault();
    await submitQuizAnswers('MANUAL');
  };

  const handleResendVerification = async () => {
    setResendingEmail(true);
    try {
      const res = await authApi.resendVerification(user.email);
      setFeedback({ variant: res.verified ? 'success' : 'info', text: res.message });
    } catch {
      setFeedback({ variant: 'danger', text: 'Unable to dispatch verification email right now.' });
    } finally {
      setResendingEmail(false);
    }
  };

  const selectedJob = jobs.find((j) => j.id === selectedJobId);
  const stats = useMemo(() => {
    const shortlisted = myApps.filter((a) => a.status === 'SHORTLISTED').length;
    const bestScore = myApps.length > 0 ? Math.max(...myApps.map((a) => a.totalScore)) : 0;
    return { shortlisted, bestScore };
  }, [myApps]);

  const renderApplyCard = () => (
    <Card className="card-shadow h-100">
      <Card.Header className="fw-semibold d-flex align-items-center justify-content-between gap-2">
        <span className="d-flex align-items-center gap-2">
          <Upload size={17} className="text-primary" /> Apply for an Open Position
        </span>
        <Button variant="outline-primary" size="sm" onClick={() => navigate('/jobs')}>
          Browse Roles
        </Button>
      </Card.Header>
      <Card.Body>
        <Form onSubmit={handleApply}>
          <Form.Group className="mb-3" controlId="candidate-job-select">
            <Form.Label className="small fw-semibold">Select Job Position</Form.Label>
            <Form.Select
              name="selectedJobId"
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(Number(e.target.value))}
            >
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title} ({job.location})
                </option>
              ))}
            </Form.Select>
          </Form.Group>

          {selectedJob && (
            <div className="criteria-box p-2 px-3 rounded small mb-3">
              <div className="fw-semibold d-flex align-items-center gap-1 mb-1">
                <Briefcase size={13} className="text-primary" /> Role Requirements
              </div>
              <div className="mb-1"><strong>Skills:</strong> {selectedJob.requiredSkills}</div>
              <div>
                <strong>Min Experience:</strong> {selectedJob.minExperienceYears} yrs |{' '}
                <strong>Education:</strong> {selectedJob.requiredEducation}
              </div>
            </div>
          )}

          <Form.Group className="mb-3" controlId="candidate-resume-file">
            <Form.Label className="small fw-semibold">Upload PDF Resume (max 10 MB)</Form.Label>
            <Form.Control
              name="file"
              type="file"
              required
              accept=".pdf"
              onChange={(e) => {
                const target = e.target as HTMLInputElement;
                setFile(target.files?.[0] || null);
              }}
            />
          </Form.Group>
          <Button type="submit" className="btn-brand w-100" disabled={busy || !selectedJobId}>
            {busy ? (
              <>
                <Spinner size="sm" animation="border" className="me-1" /> Submitting...
              </>
            ) : (
              'Submit Application'
            )}
          </Button>
        </Form>
      </Card.Body>
    </Card>
  );

  // Mobile Account Tab View
  if (activeTab === 'profile') {
    return (
      <Card className="card-shadow">
        <Card.Body className="p-4">
          <div className="d-flex align-items-center gap-3 mb-3">
            <div className="avatar-circle" style={{ width: 52, height: 52 }}>
              {user.fullName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h5 className="fw-bold mb-0">{user.fullName}</h5>
              <div className="small text-muted">{user.email}</div>
              <Badge bg="info" text="dark" className="mt-1">
                {user.role}
              </Badge>
            </div>
          </div>
          <div className="d-grid gap-2">
            <Button variant="outline-primary" onClick={() => navigate('/jobs')}>
              Browse Open Positions
            </Button>
            <Button
              variant="outline-danger"
              onClick={onLogout}
              className="d-inline-flex align-items-center justify-content-center gap-2"
            >
              <LogOut size={16} /> Sign Out
            </Button>
          </div>
        </Card.Body>
      </Card>
    );
  }

  return (
    <div className="d-flex flex-column gap-3">
      {user.emailVerified === false && (
        <Alert
          variant="warning"
          className="mb-0 d-flex flex-wrap align-items-center justify-content-between gap-2"
        >
          <div className="small d-flex align-items-center gap-2">
            <MailCheck size={16} className="flex-shrink-0" />
            <span>
              <strong>Email verification pending:</strong> Check <code>{user.email}</code> for your verification link to confirm interview updates.
            </span>
          </div>
          <Button
            variant="outline-dark"
            size="sm"
            disabled={resendingEmail}
            onClick={() => void handleResendVerification()}
          >
            {resendingEmail ? 'Sending...' : 'Resend Verification Email'}
          </Button>
        </Alert>
      )}

      {feedback && (
        <Alert variant={feedback.variant} dismissible onClose={() => setFeedback(null)} className="mb-0">
          {feedback.text}
        </Alert>
      )}

      {/* Candidate Summary Strip */}
      <section className="pipeline-stage-bar">
        <Row className="g-0">
          <Col xs={6} md={3} className="pipeline-stat-cell">
            <div className="small text-muted fw-semibold">My Applications</div>
            <div className="pipeline-stat-value text-primary">{myApps.length}</div>
            <div className="small text-muted">Submitted resumes</div>
          </Col>
          <Col xs={6} md={3} className="pipeline-stat-cell">
            <div className="small text-muted fw-semibold">Shortlisted</div>
            <div className="pipeline-stat-value text-success">{stats.shortlisted}</div>
            <div className="small text-muted">Approved roles</div>
          </Col>
          <Col xs={6} md={3} className="pipeline-stat-cell">
            <div className="small text-muted fw-semibold">Best Match Score</div>
            <div className="pipeline-stat-value text-info">{stats.bestScore.toFixed(1)}%</div>
            <div className="small text-muted">Highest match rank</div>
          </Col>
          <Col xs={6} md={3} className="pipeline-stat-cell">
            <div className="small text-muted fw-semibold">Open Positions</div>
            <div className="pipeline-stat-value" style={{ color: 'var(--brand-indigo)' }}>
              {jobs.length}
            </div>
            <div className="small text-muted">Ready for applications</div>
          </Col>
        </Row>
      </section>

      {activeTab === 'apply' ? (
        <Row className="g-3">
          <Col lg={6}>{renderApplyCard()}</Col>
        </Row>
      ) : (
        <Row className="g-3">
          <Col lg={5} className="d-none d-md-block">
            {renderApplyCard()}
          </Col>

          <Col lg={7}>
            <Card className="card-shadow h-100">
              <Card.Header className="fw-semibold d-flex justify-content-between align-items-center flex-wrap gap-2">
                <span className="d-flex align-items-center gap-2">
                  <FileText size={17} className="text-primary" /> My Applications ({user.email})
                </span>
                <Button
                  className="btn-brand d-md-none"
                  size="sm"
                  onClick={() => setSearchParams({ tab: 'apply' })}
                >
                  Apply Now
                </Button>
              </Card.Header>
              <Card.Body>
                {loading ? (
                  <div className="text-center text-muted py-4">
                    <Spinner size="sm" animation="border" className="me-2" /> Loading applications...
                  </div>
                ) : myApps.length === 0 ? (
                  <div className="criteria-box rounded p-4 text-center text-muted small">
                    You have not submitted any applications yet. Select a position and upload your PDF resume to get screened.
                  </div>
                ) : (
                  <Row className="g-3">
                    {myApps.map((app) => (
                      <Col key={app.id} md={6}>
                        <article
                          className="candidate-card"
                          onClick={() => handleInspectApplication(app)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') handleInspectApplication(app);
                          }}
                        >
                          <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                            <div className="fw-bold">{app.jobTitle}</div>
                            <Badge
                              bg={
                                app.status === 'SHORTLISTED'
                                  ? 'success'
                                  : app.status === 'REJECTED'
                                    ? 'danger'
                                    : 'primary'
                              }
                            >
                              {app.status}
                            </Badge>
                          </div>
                          <div className="small text-muted mb-2 text-truncate">{app.resumeFilename}</div>
                          <div className="mb-2">
                            <div className="d-flex justify-content-between small mb-1">
                              <span>Match Score</span>
                              <span className="fw-bold text-primary">{app.totalScore.toFixed(1)} / 100</span>
                            </div>
                            <ProgressBar
                              now={app.totalScore}
                              variant={app.totalScore >= 75 ? 'success' : app.totalScore >= 50 ? 'primary' : 'warning'}
                              style={{ height: 6 }}
                            />
                          </div>
                          <div className="d-flex flex-wrap gap-1 mb-2">
                            {app.matchedSkills.slice(0, 3).map((s) => (
                              <span key={s} className="skill-chip skill-chip-matched">
                                {s}
                              </span>
                            ))}
                          </div>
                          {(app.quizScore != null ||
                            app.keywordStuffingRisk === 'HIGH' ||
                            app.keywordStuffingRisk === 'MEDIUM') && (
                            <div className="d-flex flex-wrap gap-1 mb-2">
                              {app.quizScore != null && (
                                <span className={app.quizScore >= 60 ? 'badge-quiz-pass' : 'badge-quiz-low'}>
                                  <CheckCircle2 size={11} />
                                  Skill Check: {app.quizScore.toFixed(0)}% ({app.quizCorrectCount}/{app.quizTotalQuestions})
                                </span>
                              )}
                              {app.keywordStuffingRisk === 'HIGH' && (
                                <span className="badge-stuffing-high">
                                  <ShieldAlert size={11} /> Add project context
                                </span>
                              )}
                            </div>
                          )}
                          <div
                            className="mt-auto pt-2 border-top d-flex justify-content-between align-items-center gap-2 small flex-wrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span className="ts-mono text-muted">
                              {formatSubmittedDate(app.submittedAt)}
                            </span>
                            <div className="d-flex align-items-center gap-2">
                              {app.quizScore == null && (
                                <Button
                                  variant="outline-success"
                                  size="sm"
                                  disabled={quizLoading}
                                  onClick={() => void openSkillQuiz(app.id)}
                                  className="py-0 px-2 d-inline-flex align-items-center gap-1"
                                  style={{ fontSize: '0.74rem' }}
                                >
                                  <PlayCircle size={12} /> Take Skill Check
                                </Button>
                              )}
                              <button
                                type="button"
                                className="btn btn-link btn-sm p-0 text-primary fw-semibold text-decoration-none d-inline-flex align-items-center gap-1"
                                onClick={() => handleInspectApplication(app)}
                              >
                                <Eye size={13} /> Details
                              </button>
                            </div>
                          </div>
                        </article>
                      </Col>
                    ))}
                  </Row>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      <CandidateDetailModal
        application={detailApp}
        show={detailApp !== null}
        onHide={() => setDetailApp(null)}
        canModerate={false}
      />

      {/* Timed Role-Based Skill Verification Quiz Modal (Proctored Focus Lock) */}
      <Modal
        show={quizPaper !== null}
        onHide={() => {
          if (isQuizActive) {
            setProctorWarning(
              'You cannot exit or switch pages while the Skill Verification Check is running. Submit your answers first, or switching screens will auto-submit immediately.'
            );
            return;
          }
          setQuizPaper(null);
          setQuizResult(null);
          setQuizRemainingSec(null);
          setProctorWarning(null);
        }}
        backdrop={isQuizActive ? 'static' : true}
        keyboard={!isQuizActive}
        className="quiz-proctor-modal"
        size="lg"
        centered
        fullscreen="sm-down"
      >
        <Modal.Header closeButton={!isQuizActive}>
          <Modal.Title className="fs-6 fw-semibold d-flex align-items-center justify-content-between gap-2 flex-wrap w-100 pe-2">
            <span className="d-flex align-items-center gap-2">
              <CheckCircle2 size={17} className="text-primary" />
              <span>Skill Verification Check - {quizPaper?.jobTitle}</span>
            </span>
            {quizPaper && !quizPaper.completed && !quizResult && quizRemainingSec !== null && (
              <span
                className={`quiz-timer-pill ${
                  quizRemainingSec <= 30
                    ? 'quiz-timer-danger'
                    : quizRemainingSec <= 60
                      ? 'quiz-timer-warn'
                      : ''
                }`}
              >
                <Clock size={13} />
                <span>Time Left: {formatCountdown(quizRemainingSec)}</span>
              </span>
            )}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmitQuiz}>
          <Modal.Body className="p-3 p-md-4">
            {quizResult ? (
              <div className="d-flex flex-column gap-3">
                <Alert
                  variant={
                    quizResult.submissionReason === 'SCREEN_SWITCH' ||
                    quizResult.submissionReason === 'PAGE_SWITCH'
                      ? 'danger'
                      : quizResult.quizScore >= 60
                        ? 'success'
                        : 'warning'
                  }
                  className="mb-0"
                >
                  <div className="fw-bold">
                    Skill Check Complete: {quizResult.quizScore.toFixed(0)}% ({quizResult.correctCount} /{' '}
                    {quizResult.totalQuestions} correct)
                  </div>
                  <div className="small">
                    {quizResult.submissionReason === 'SCREEN_SWITCH' ||
                    quizResult.submissionReason === 'PAGE_SWITCH'
                      ? `Auto-submitted immediately in ${formatCountdown(quizResult.durationSeconds)} because focus switched away from the quiz screen. `
                      : `Completed in ${formatCountdown(quizResult.durationSeconds)}${quizResult.timedOut ? ' (auto-submitted at time limit)' : ''}. `}
                    Your verified Skill Check score is now visible on your recruiter evaluation card.
                  </div>
                </Alert>
                {quizResult.feedback.map((item, idx) => (
                  <div key={item.id} className="criteria-box rounded p-3 small">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="fw-bold">
                        Q{idx + 1}. {item.skill}
                      </span>
                      <Badge bg={item.correct ? 'success' : 'danger'}>
                        {item.correct ? 'Correct' : 'Incorrect'}
                      </Badge>
                    </div>
                    <div className="text-muted">{item.explanation}</div>
                  </div>
                ))}
              </div>
            ) : quizPaper?.completed ? (
              <Alert variant="info" className="mb-0">
                <div className="fw-bold mb-1">
                  Skill Check Already Completed: {(quizPaper.quizScore ?? 0).toFixed(0)}% (
                  {quizPaper.correctCount ?? 0} / {quizPaper.totalQuestions ?? quizPaper.questions.length} correct)
                </div>
                <div className="small">
                  For assessment integrity, each application allows one completed attempt
                  {quizPaper.submissionReason === 'SCREEN_SWITCH'
                    ? ' (previous attempt was auto-submitted on screen switch).'
                    : '.'}
                </div>
              </Alert>
            ) : (
              <div className="d-flex flex-column gap-3">
                <Alert variant="warning" className="py-2 px-3 small mb-0 d-flex align-items-start gap-2">
                  <ShieldAlert size={16} className="flex-shrink-0 mt-1" />
                  <div>
                    <strong>Proctored Exam Lock Active:</strong> Do not switch browser tabs, minimize, or move to another page.{' '}
                    Switching screens submits your test immediately with your current answers and locks this attempt.
                  </div>
                </Alert>
                {proctorWarning && (
                  <Alert variant="danger" className="py-2 px-3 small mb-0">
                    {proctorWarning}
                  </Alert>
                )}
                <div className="criteria-box rounded p-2 px-3 small">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="text-muted">
                      Answer these {quizPaper?.questions.length ?? 5} role-matched questions within{' '}
                      {Math.round((quizPaper?.timeLimitSeconds ?? 300) / 60)} minutes.
                    </span>
                    <span className="fw-semibold ts-mono">
                      {Object.keys(quizAnswers).length} / {quizPaper?.questions.length ?? 0} answered
                    </span>
                  </div>
                  <ProgressBar
                    now={
                      quizPaper && quizPaper.questions.length > 0
                        ? (Object.keys(quizAnswers).length / quizPaper.questions.length) * 100
                        : 0
                    }
                    variant="primary"
                    style={{ height: 6 }}
                  />
                </div>
                {quizPaper?.questions.map((q, idx) => (
                  <div key={q.id} className="criteria-box rounded p-3">
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2 flex-wrap">
                      <span className="fw-semibold small">
                        {idx + 1}. {q.prompt}
                      </span>
                      <div className="d-flex align-items-center gap-1 flex-shrink-0">
                        {q.difficulty && (
                          <Badge
                            bg={
                              q.difficulty === 'HARD'
                                ? 'danger-subtle'
                                : q.difficulty === 'EASY'
                                  ? 'success-subtle'
                                  : 'warning-subtle'
                            }
                            text={
                              q.difficulty === 'HARD'
                                ? 'danger-emphasis'
                                : q.difficulty === 'EASY'
                                  ? 'success-emphasis'
                                  : 'warning-emphasis'
                            }
                          >
                            {q.difficulty}
                          </Badge>
                        )}
                        <Badge bg="primary-subtle" text="primary-emphasis">
                          {q.skill}
                        </Badge>
                      </div>
                    </div>
                    <div className="d-flex flex-column gap-1">
                      {q.options.map((opt, optIdx) => (
                        <Form.Check
                          key={`${q.id}-${optIdx}`}
                          id={`quiz-${q.id}-${optIdx}`}
                          type="radio"
                          name={`quiz-${q.id}`}
                          label={opt}
                          required
                          checked={quizAnswers[q.id] === optIdx}
                          onChange={() =>
                            setQuizAnswers((prev) => ({
                              ...prev,
                              [q.id]: optIdx,
                            }))
                          }
                          className="small"
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Modal.Body>
          <Modal.Footer>
            {!isQuizActive && (
              <Button
                variant="secondary"
                onClick={() => {
                  setQuizPaper(null);
                  setQuizResult(null);
                  setQuizRemainingSec(null);
                  setProctorWarning(null);
                }}
              >
                Close
              </Button>
            )}
            {!quizResult && !quizPaper?.completed && (
              <Button type="submit" className="btn-brand" disabled={quizSubmitting}>
                {quizSubmitting ? 'Grading...' : 'Submit Skill Check'}
              </Button>
            )}
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
}
