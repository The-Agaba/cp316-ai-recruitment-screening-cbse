import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Form,
  ProgressBar,
  Row,
  Spinner,
} from 'react-bootstrap';
import { Briefcase, Download, Eye, FileText, LogOut, Upload } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { applicationsApi, jobsApi } from '../api';
import CandidateDetailModal from '../components/CandidateDetailModal';
import { usePwaInstall } from '../hooks/usePwaInstall';
import type { AuthUser, CandidateApplication, JobPosting } from '../types';

interface CandidatePortalPageProps {
  user: AuthUser;
  onLogout: () => void;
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
  const { canInstall, promptInstall } = usePwaInstall();

  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<number>(paramJobId || 0);
  const [myApps, setMyApps] = useState<CandidateApplication[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [detailApp, setDetailApp] = useState<CandidateApplication | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ variant: string; text: string } | null>(null);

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
        text: `Application submitted! Match score: ${res.application.totalScore.toFixed(1)}/100.`,
      });
      setFile(null);
      setSearchParams({});
      await loadData();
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
            {canInstall && (
              <Button
                className="btn-brand d-inline-flex align-items-center justify-content-center gap-2"
                onClick={() => void promptInstall()}
              >
                <Download size={16} /> Install App on Device
              </Button>
            )}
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
                          onClick={() => setDetailApp(app)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') setDetailApp(app);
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
                          <div className="mt-auto pt-2 border-top d-flex justify-content-between align-items-center small">
                            <span className="ts-mono text-muted">
                              {formatSubmittedDate(app.submittedAt)}
                            </span>
                            <span className="text-primary fw-semibold d-inline-flex align-items-center gap-1">
                              <Eye size={13} /> Details
                            </span>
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
    </div>
  );
}
