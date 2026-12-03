import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Form,
  InputGroup,
  Modal,
  ProgressBar,
  Row,
  Spinner,
  Table,
} from 'react-bootstrap';
import {
  BookOpen,
  Briefcase,
  Check,
  Edit3,
  Eye,
  FileText,
  LayoutGrid,
  List,
  LogOut,
  Plus,
  Search,
  ShieldAlert,
  Sliders,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { applicationsApi, jobsApi } from '../api';
import CandidateDetailModal, { shouldUseCandidatePopup } from '../components/CandidateDetailModal';
import JobQuizConfigModal from '../components/JobQuizConfigModal';
import QuestionBankPanel from '../components/QuestionBankPanel';
import type { AuthUser, CandidateApplication, JobCandidateReviewOption, JobPosting } from '../types';

interface DashboardPageProps {
  user: AuthUser;
  onLogout: () => void;
}

const EMPTY_JOB_FORM = {
  title: '',
  department: 'Software Engineering',
  location: 'Dodoma',
  description: '',
  requiredSkills: 'Java, Spring Boot, PostgreSQL, Docker',
  preferredSkills: 'React, AWS, JUnit',
  minExperienceYears: 2,
  requiredEducation: "Bachelor's Degree",
  preferredCertifications: 'AWS Certified',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'TS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export default function DashboardPage({ user, onLogout }: DashboardPageProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'pipeline';
  const paramJobId = Number(searchParams.get('jobId') || 0);

  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<number>(paramJobId || 0);
  const [applications, setApplications] = useState<CandidateApplication[]>([]);

  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [sendEmailOnScreen, setSendEmailOnScreen] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [detailApp, setDetailApp] = useState<CandidateApplication | null>(null);

  const handleInspectCandidate = (app: CandidateApplication) => {
    if (!shouldUseCandidatePopup()) {
      navigate(`/candidates/${app.id}`, { state: { application: app } });
      return;
    }
    setDetailApp(app);
  };

  const [loadingList, setLoadingList] = useState(false);
  const [busy, setBusy] = useState(false);
  const [alertInfo, setAlertInfo] = useState<{ variant: string; title: string; detail: string } | null>(null);

  const [showScreenModal, setShowScreenModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewJobId, setReviewJobId] = useState<number>(0);
  const [reviewOptions, setReviewOptions] = useState<JobCandidateReviewOption[]>([]);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewCandidateEmail, setReviewCandidateEmail] = useState<string>('');
  const [reviewAppId, setReviewAppId] = useState<number>(0);
  const [showJobModal, setShowJobModal] = useState(false);
  const [editingJobId, setEditingJobId] = useState<number | null>(null);
  const [jobForm, setJobForm] = useState(EMPTY_JOB_FORM);
  const [quizConfigJob, setQuizConfigJob] = useState<JobPosting | null>(null);

  const [deleteJobTarget, setDeleteJobTarget] = useState<JobPosting | null>(null);
  const [statusConfirmTarget, setStatusConfirmTarget] = useState<{
    app: CandidateApplication;
    nextStatus: 'SHORTLISTED' | 'REJECTED';
  } | null>(null);

  const loadWorkspace = useCallback(async () => {
    try {
      const jobList = await jobsApi.list();
      setJobs(jobList);
      if (jobList.length > 0) {
        setSelectedJobId((prev) => {
          if (paramJobId > 0 && jobList.some((j) => j.id === paramJobId)) return paramJobId;
          return prev > 0 && jobList.some((j) => j.id === prev) ? prev : jobList[0].id;
        });
      } else {
        setSelectedJobId(0);
      }
    } catch {
      setAlertInfo({
        variant: 'danger',
        title: 'Connection Error',
        detail: 'Unable to load job postings. Please ensure the backend service is available.',
      });
    }
  }, [paramJobId]);

  const loadApplications = useCallback(async () => {
    setLoadingList(true);
    try {
      const list = await applicationsApi.search({
        jobId: selectedJobId > 0 ? selectedJobId : undefined,
        status: statusFilter,
        query: searchQuery,
      });
      setApplications(list);
      setDetailApp((current) => {
        if (!current) return null;
        return list.find((a) => a.id === current.id) ?? current;
      });
    } catch {
      // Handled gracefully
    } finally {
      setLoadingList(false);
    }
  }, [selectedJobId, statusFilter, searchQuery]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  useEffect(() => {
    if (!showReviewModal || reviewJobId <= 0) return;
    let active = true;
    setReviewLoading(true);
    applicationsApi
      .reviewOptionsByJob(reviewJobId)
      .then((options) => {
        if (!active) return;
        setReviewOptions(options);
        if (options.length > 0) {
          const matchedCandidate =
            options.find((o) => o.candidateEmail.toLowerCase() === reviewCandidateEmail.toLowerCase()) ?? options[0];
          setReviewCandidateEmail(matchedCandidate.candidateEmail);
          setReviewAppId(matchedCandidate.documents[0]?.applicationId ?? 0);
        } else {
          setReviewCandidateEmail('');
          setReviewAppId(0);
        }
      })
      .catch(() => {
        if (active) {
          setReviewOptions([]);
          setReviewCandidateEmail('');
          setReviewAppId(0);
        }
      })
      .finally(() => {
        if (active) setReviewLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showReviewModal, reviewJobId]);

  const handleApiError = (err: unknown, fallbackTitle: string) => {
    if (axios.isAxiosError(err) && err.response?.data) {
      const d = err.response.data as { message?: string };
      setAlertInfo({
        variant: 'danger',
        title: fallbackTitle,
        detail: d.message || 'The request could not be completed.',
      });
    } else {
      setAlertInfo({
        variant: 'danger',
        title: fallbackTitle,
        detail: 'Request failed. Please check connectivity and try again.',
      });
    }
  };

  const handleUploadScreen = async (e: FormEvent) => {
    e.preventDefault();
    if (!resumeFile || !selectedJobId) return;
    if (resumeFile.size > 10 * 1024 * 1024) {
      setAlertInfo({
        variant: 'danger',
        title: 'File Too Large',
        detail: 'Selected file exceeds the 10 MB upload limit.',
      });
      return;
    }
    setBusy(true);
    setAlertInfo(null);
    try {
      const formData = new FormData();
      formData.append('jobId', String(selectedJobId));
      formData.append('candidateName', candidateName);
      formData.append('candidateEmail', candidateEmail);
      formData.append('sendEmail', String(sendEmailOnScreen));
      formData.append('file', resumeFile);

      const res = await applicationsApi.screenUpload(formData);
      const emailNote =
        res.application.notificationStatus === 'FAILED'
          ? ' Confirmation email could not be delivered.'
          : '';
      setAlertInfo({
        variant: 'success',
        title: `Screened ${res.application.candidateName}`,
        detail: `Score: ${res.application.totalScore.toFixed(1)} / 100 (${res.application.recommendation}).${emailNote}`,
      });
      setCandidateName('');
      setCandidateEmail('');
      setResumeFile(null);
      setShowScreenModal(false);
      await loadApplications();
      if (activeTab === 'screen') {
        setSearchParams({});
      }
    } catch (err) {
      handleApiError(err, 'Resume Screening Failed');
    } finally {
      setBusy(false);
    }
  };

  const confirmStatusChange = async () => {
    if (!statusConfirmTarget) return;
    const { app, nextStatus } = statusConfirmTarget;
    setStatusConfirmTarget(null);
    setBusy(true);
    try {
      const res = await applicationsApi.updateStatus(app.id, nextStatus);
      setApplications((prev) =>
        prev.map((item) => (item.id === res.application.id ? res.application : item))
      );
      setDetailApp((current) =>
        current && current.id === res.application.id ? res.application : current
      );
      setAlertInfo({
        variant: res.application.notificationStatus === 'FAILED' ? 'warning' : 'success',
        title: `Candidate ${nextStatus === 'SHORTLISTED' ? 'Shortlisted' : 'Rejected'}`,
        detail:
          res.application.notificationStatus === 'SENT'
            ? `Updated ${app.candidateName} and sent a notification email.`
            : `Updated ${app.candidateName} (${res.application.notificationDetail}).`,
      });
      await loadApplications();
    } catch (err) {
      handleApiError(err, 'Status Update Failed');
    } finally {
      setBusy(false);
    }
  };

  const openCreateJobModal = () => {
    setEditingJobId(null);
    setJobForm(EMPTY_JOB_FORM);
    setShowJobModal(true);
  };

  const openEditJobModal = (job: JobPosting) => {
    setEditingJobId(job.id);
    setJobForm({
      title: job.title,
      department: job.department,
      location: job.location,
      description: job.description,
      requiredSkills: job.requiredSkills,
      preferredSkills: job.preferredSkills,
      minExperienceYears: job.minExperienceYears,
      requiredEducation: job.requiredEducation,
      preferredCertifications: job.preferredCertifications,
    });
    setShowJobModal(true);
  };

  const handleSaveJob = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const saved = editingJobId
        ? await jobsApi.update(editingJobId, jobForm)
        : await jobsApi.create(jobForm);
      setShowJobModal(false);
      await loadWorkspace();
      setSelectedJobId(saved.id);
      setAlertInfo({
        variant: 'success',
        title: editingJobId ? 'Job Posting Updated' : 'Job Posting Created',
        detail: `${editingJobId ? 'Updated' : 'Created'} "${saved.title}".`,
      });
    } catch (err) {
      handleApiError(err, 'Unable to Save Job');
    } finally {
      setBusy(false);
    }
  };

  const confirmDeleteJob = async () => {
    if (!deleteJobTarget) return;
    const target = deleteJobTarget;
    setDeleteJobTarget(null);
    setBusy(true);
    try {
      await jobsApi.remove(target.id);
      await loadWorkspace();
      setAlertInfo({
        variant: 'success',
        title: 'Job Posting Deleted',
        detail: `Removed "${target.title}".`,
      });
    } catch (err) {
      handleApiError(err, 'Unable to Delete Job');
    } finally {
      setBusy(false);
    }
  };

  const selectedJob = jobs.find((j) => j.id === selectedJobId);
  const stats = useMemo(() => {
    const shortlisted = applications.filter((a) => a.status === 'SHORTLISTED').length;
    const screened = applications.filter((a) => a.status === 'SCREENED').length;
    const rejected = applications.filter((a) => a.status === 'REJECTED').length;
    const avgScore =
      applications.length > 0
        ? applications.reduce((sum, a) => sum + a.totalScore, 0) / applications.length
        : 0;
    return { shortlisted, screened, rejected, avgScore };
  }, [applications]);

  const renderScreeningForm = () => (
    <Form onSubmit={handleUploadScreen}>
      <Form.Group className="mb-3" controlId="screen-job-select">
        <Form.Label className="small fw-semibold">Target Job Position</Form.Label>
        <Form.Select
          name="screenJobId"
          value={selectedJobId}
          onChange={(e) => setSelectedJobId(Number(e.target.value))}
          required
        >
          {jobs.map((job) => (
            <option key={job.id} value={job.id}>
              {job.title} ({job.location})
            </option>
          ))}
        </Form.Select>
      </Form.Group>

      <Row className="g-2 mb-3">
        <Col sm={6}>
          <Form.Group controlId="screen-candidate-name">
            <Form.Label className="small fw-semibold">Candidate Name</Form.Label>
            <Form.Control
              name="candidateName"
              type="text"
              required
              placeholder="e.g. Amina Hassan"
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value)}
            />
          </Form.Group>
        </Col>
        <Col sm={6}>
          <Form.Group controlId="screen-candidate-email">
            <Form.Label className="small fw-semibold">Candidate Email</Form.Label>
            <Form.Control
              name="candidateEmail"
              type="email"
              required
              placeholder="amina@example.com"
              value={candidateEmail}
              onChange={(e) => setCandidateEmail(e.target.value)}
            />
          </Form.Group>
        </Col>
      </Row>

      <Form.Group className="mb-3" controlId="screen-resume-file">
        <Form.Label className="small fw-semibold">PDF Resume (max 10 MB)</Form.Label>
        <Form.Control
          name="resumeFile"
          type="file"
          required
          accept=".pdf"
          onChange={(e) => {
            const target = e.target as HTMLInputElement;
            setResumeFile(target.files?.[0] || null);
          }}
        />
      </Form.Group>

      <Form.Check
        id="screen-send-email"
        type="switch"
        className="mb-3 small"
        label="Send confirmation email to candidate after screening"
        checked={sendEmailOnScreen}
        onChange={(e) => setSendEmailOnScreen(e.target.checked)}
      />

      <div className="d-flex justify-content-end gap-2">
        {showScreenModal && (
          <Button variant="secondary" onClick={() => setShowScreenModal(false)}>
            Cancel
          </Button>
        )}
        <Button type="submit" className="btn-brand" disabled={busy || !selectedJobId}>
          {busy ? (
            <>
              <Spinner size="sm" animation="border" className="me-1" /> Screening...
            </>
          ) : (
            <>
              <Upload size={15} className="me-1" /> Run AI Screening
            </>
          )}
        </Button>
      </div>
    </Form>
  );

  // Mobile Account Tab View (< 768px purposive navigation)
  if (activeTab === 'profile') {
    return (
      <div className="d-flex flex-column gap-3">
        <Card className="card-shadow">
          <Card.Body className="p-4">
            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="avatar-circle" style={{ width: 52, height: 52 }}>
                {getInitials(user.fullName)}
              </div>
              <div>
                <h5 className="fw-bold mb-0">{user.fullName}</h5>
                <div className="small text-muted">{user.email}</div>
                <Badge bg="primary" className="mt-1">
                  {user.role}
                </Badge>
              </div>
            </div>
            <div className="criteria-box p-3 small mb-3">
              <div className="fw-semibold mb-2">Workspace Summary</div>
              <div className="d-flex justify-content-between mb-1">
                <span className="text-muted">Active Job Postings</span>
                <span className="ts-mono fw-semibold">{jobs.length}</span>
              </div>
              <div className="d-flex justify-content-between mb-1">
                <span className="text-muted">Candidates Screened</span>
                <span className="ts-mono fw-semibold">{applications.length}</span>
              </div>
              <div className="d-flex justify-content-between mb-1">
                <span className="text-muted">Shortlisted</span>
                <span className="ts-mono fw-semibold text-success">{stats.shortlisted}</span>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-muted">Awaiting Review</span>
                <span className="ts-mono fw-semibold text-primary">{stats.screened}</span>
              </div>
            </div>
            <div className="d-grid gap-2">
              <Button variant="outline-primary" onClick={() => setSearchParams({ tab: 'jobs' })}>
                Manage Job Postings
              </Button>
              <Button variant="outline-primary" onClick={() => setSearchParams({ tab: 'quiz-bank' })}>
                Assessment Question Bank
              </Button>
              <Button variant="outline-primary" onClick={() => navigate('/jobs')}>
                View Public Job Board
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
      </div>
    );
  }

  return (
    <div className="d-flex flex-column gap-3">
      {alertInfo && (
        <Alert variant={alertInfo.variant} dismissible onClose={() => setAlertInfo(null)} className="mb-0">
          <div className="fw-semibold">{alertInfo.title}</div>
          <div className="small">{alertInfo.detail}</div>
        </Alert>
      )}

      {/* Purposive Screen Tab View */}
      {activeTab === 'screen' && (
        <Card className="card-shadow">
          <Card.Header className="fw-semibold d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span className="d-flex align-items-center gap-2 flex-wrap">
              <Upload size={17} className="text-primary" /> Screen New Resume
              <span className="badge-recruiter-upload">
                <ShieldAlert size={11} /> Tagged: Added by Recruiter
              </span>
            </span>
            <Button variant="outline-secondary" size="sm" onClick={() => setSearchParams({})}>
              Back to Pipeline
            </Button>
          </Card.Header>
          <Card.Body>{renderScreeningForm()}</Card.Body>
        </Card>
      )}

      {/* Purposive Question Bank Tab View */}
      {activeTab === 'quiz-bank' && (
        <QuestionBankPanel onBackToPipeline={() => setSearchParams({})} />
      )}

      {/* Purposive Jobs Management Tab View */}
      {activeTab === 'jobs' && (
        <Card className="card-shadow">
          <Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span className="fw-semibold d-flex align-items-center gap-2">
              <Briefcase size={17} className="text-primary" /> Manage Job Postings ({jobs.length})
            </span>
            <div className="d-flex gap-2 flex-wrap">
              <Button variant="outline-secondary" size="sm" onClick={() => setSearchParams({})}>
                Pipeline
              </Button>
              <Button
                variant="outline-primary"
                size="sm"
                onClick={() => setSearchParams({ tab: 'quiz-bank' })}
              >
                <BookOpen size={14} className="me-1" /> Question Bank
              </Button>
              <Button className="btn-brand" size="sm" onClick={openCreateJobModal}>
                <Plus size={15} className="me-1" /> Post Job
              </Button>
            </div>
          </Card.Header>
          <Card.Body>
            <Row className="g-3">
              {jobs.map((job) => {
                const pinnedTotal = job.quizQuestionIds?.length ?? 0;
                const quizQCount = job.quizQuestionCount ?? 5;
                const quizMinutes = Math.round((job.quizTimeLimitSeconds ?? 300) / 60);
                return (
                  <Col key={job.id} md={6} lg={4}>
                    <div className="job-card">
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-1 mb-2">
                        <Badge bg="primary-subtle" text="primary-emphasis">
                          {job.department}
                        </Badge>
                        <Badge bg="info" text="dark">
                          {job.location}
                        </Badge>
                      </div>
                      <h6 className="fw-bold mb-1">{job.title}</h6>
                      <p className="small text-muted mb-2">{job.description}</p>
                      <div className="criteria-box rounded p-2 small mb-2 mt-auto">
                        <div><strong>Required:</strong> {job.requiredSkills}</div>
                        <div>
                          <strong>Min Exp:</strong> {job.minExperienceYears} yrs |{' '}
                          <strong>Ed:</strong> {job.requiredEducation}
                        </div>
                        <div className="mt-1 text-primary fw-semibold" style={{ fontSize: '0.74rem' }}>
                          Quiz: {quizQCount} Qs | {quizMinutes}m |{' '}
                          {pinnedTotal > 0 ? `${pinnedTotal} Pinned` : 'Auto-Matched'}
                        </div>
                      </div>
                      <div className="d-flex gap-2">
                        <Button
                          variant="outline-info"
                          size="sm"
                          onClick={() => setQuizConfigJob(job)}
                          title="Configure assessment quiz"
                        >
                          <Sliders size={14} className="me-1" /> Quiz
                        </Button>
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="flex-grow-1"
                          onClick={() => openEditJobModal(job)}
                        >
                          <Edit3 size={14} className="me-1" /> Edit
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => setDeleteJobTarget(job)}
                          aria-label={`Delete ${job.title}`}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  </Col>
                );
              })}
            </Row>
          </Card.Body>
        </Card>
      )}

      {/* Primary Pipeline View (Default Desktop + Mobile Pipeline Tab) */}
      {activeTab !== 'screen' && activeTab !== 'jobs' && activeTab !== 'quiz-bank' && (
        <>
          {/* Sample Image 2 Inspired Pipeline Stage Summary Strip */}
          <section className="pipeline-stage-bar">
            <Row className="g-0">
              <Col xs={6} lg={2} className="pipeline-stat-cell">
                <div className="small text-muted fw-semibold">Screened</div>
                <div className="pipeline-stat-value text-primary">{applications.length}</div>
                <div className="small text-muted">Filtered candidates</div>
              </Col>
              <Col xs={6} lg={2} className="pipeline-stat-cell">
                <div className="small text-muted fw-semibold">Shortlisted</div>
                <div className="pipeline-stat-value text-success">{stats.shortlisted}</div>
                <div className="small text-muted">Ready for interview</div>
              </Col>
              <Col xs={6} lg={2} className="pipeline-stat-cell">
                <div className="small text-muted fw-semibold">Under Review</div>
                <div className="pipeline-stat-value text-info">{stats.screened}</div>
                <div className="small text-muted">Awaiting decision</div>
              </Col>
              <Col xs={6} lg={2} className="pipeline-stat-cell">
                <div className="small text-muted fw-semibold">Rejected</div>
                <div className="pipeline-stat-value text-danger">{stats.rejected}</div>
                <div className="small text-muted">Archived items</div>
              </Col>
              <Col xs={6} lg={2} className="pipeline-stat-cell">
                <div className="small text-muted fw-semibold">Average Score</div>
                <div className="pipeline-stat-value">{stats.avgScore.toFixed(1)}%</div>
                <div className="small text-muted">Mean match score</div>
              </Col>
              <Col xs={6} lg={2} className="pipeline-stat-cell">
                <div className="small text-muted fw-semibold">Active Jobs</div>
                <div className="pipeline-stat-value" style={{ color: 'var(--brand-indigo)' }}>
                  {jobs.length}
                </div>
                <div className="small text-muted">Open positions</div>
              </Col>
            </Row>
          </section>

          {/* Sample Image 2 Inspired Unified Toolbar */}
          <div className="d-flex flex-column gap-2">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex flex-wrap align-items-center gap-2 flex-grow-1">
                <InputGroup size="sm" style={{ maxWidth: 260 }}>
                  <InputGroup.Text className="criteria-box">
                    <Search size={14} />
                  </InputGroup.Text>
                  <Form.Control
                    id="pipeline-search-query"
                    name="searchQuery"
                    placeholder="Search candidate or skill..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </InputGroup>

                <Form.Select
                  id="pipeline-job-filter"
                  name="selectedJobId"
                  size="sm"
                  style={{ maxWidth: 260 }}
                  aria-label="Filter by Job Posting"
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(Number(e.target.value))}
                >
                  <option value={0}>All Jobs ({jobs.length})</option>
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title}
                    </option>
                  ))}
                </Form.Select>

                <div className="view-toggle-group" role="group" aria-label="Layout toggle">
                  <button
                    type="button"
                    className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                    onClick={() => setViewMode('grid')}
                    title="Card Grid View"
                    aria-label="Card Grid View"
                  >
                    <LayoutGrid size={16} />
                  </button>
                  <button
                    type="button"
                    className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
                    onClick={() => setViewMode('table')}
                    title="Table View"
                    aria-label="Table View"
                  >
                    <List size={16} />
                  </button>
                </div>
              </div>

              <div className="d-flex align-items-center gap-2 flex-wrap">
                {selectedJob && (
                  <>
                    <Button
                      variant="outline-primary"
                      size="sm"
                      onClick={() => openEditJobModal(selectedJob)}
                    >
                      <Edit3 size={14} className="me-1" /> Edit Job
                    </Button>
                    <Button
                      variant="outline-danger"
                      size="sm"
                      onClick={() => setDeleteJobTarget(selectedJob)}
                      aria-label="Delete selected job"
                    >
                      <Trash2 size={14} />
                    </Button>
                  </>
                )}
                <Button variant="outline-primary" size="sm" onClick={openCreateJobModal}>
                  <Plus size={15} className="me-1" /> Post Job
                </Button>
                <Button
                  className="btn-brand"
                  size="sm"
                  onClick={() => {
                    const targetJob =
                      selectedJobId > 0
                        ? selectedJobId
                        : (jobs.find((j) => applications.some((a) => a.jobId === j.id))?.id ?? jobs[0]?.id ?? 0);
                    setReviewJobId(targetJob);
                    setShowReviewModal(true);
                  }}
                >
                  <FileText size={14} className="me-1" /> Review Uploaded Resumes
                </Button>
              </div>
            </div>

            {/* Stage Filter Pill Row */}
            <div className="filter-pill-row">
              {(['ALL', 'SHORTLISTED', 'SCREENED', 'REJECTED'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`filter-pill-btn ${statusFilter === status ? 'active' : ''}`}
                  onClick={() => setStatusFilter(status)}
                >
                  {status === 'ALL'
                    ? 'All Stages'
                    : status === 'SHORTLISTED'
                      ? 'Shortlisted'
                      : status === 'SCREENED'
                        ? 'Under Review'
                        : 'Rejected'}
                </button>
              ))}
            </div>
          </div>

          {/* Candidate Results: Grid Cards (Default) or Table View */}
          {loadingList ? (
            <div className="text-center py-5 text-muted">
              <Spinner animation="border" size="sm" className="me-2" />
              Loading candidate pipeline...
            </div>
          ) : applications.length === 0 ? (
            <div className="criteria-box rounded p-5 text-center text-muted">
              No candidates match the selected job or filter.
            </div>
          ) : viewMode === 'grid' ? (
            <Row className="g-3">
              {applications.map((app, index) => (
                <Col key={app.id} md={6} xl={4}>
                  <article
                    className="candidate-card"
                    onClick={() => handleInspectCandidate(app)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') handleInspectCandidate(app);
                    }}
                  >
                    <div className="d-flex flex-column flex-xxl-row justify-content-between align-items-stretch align-items-xxl-start gap-2 mb-2 min-w-0">
                      <div className="d-flex align-items-center gap-2 min-w-0 flex-grow-1 overflow-hidden">
                        <div className="avatar-circle flex-shrink-0">{getInitials(app.candidateName)}</div>
                        <div className="min-w-0 flex-grow-1 overflow-hidden">
                          <div className="fw-bold text-truncate">
                            #{index + 1} {app.candidateName}
                          </div>
                          <div className="small text-muted text-truncate">{app.candidateEmail}</div>
                        </div>
                      </div>
                      <div className="d-flex flex-wrap flex-xxl-column align-items-center align-items-xxl-end gap-1 flex-xxl-shrink-0 mw-100 min-w-0">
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
                        {app.submissionSource === 'RECRUITER' && (
                          <span className="badge-recruiter-upload">
                            <ShieldAlert size={10} /> Added by Recruiter
                          </span>
                        )}
                        {(app.keywordStuffingRisk === 'HIGH' || app.keywordStuffingRisk === 'MEDIUM') && (
                          <span
                            className={
                              app.keywordStuffingRisk === 'HIGH' ? 'badge-stuffing-high' : 'badge-stuffing-medium'
                            }
                            title={app.verificationNote || 'Skills listed without strong project context'}
                          >
                            <ShieldAlert size={10} /> Verify Claimed Skills
                          </span>
                        )}
                        {app.quizScore != null && (
                          <span className={app.quizScore >= 60 ? 'badge-quiz-pass' : 'badge-quiz-low'}>
                            Quiz: {app.quizScore.toFixed(0)}% ({app.quizCorrectCount}/{app.quizTotalQuestions})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="criteria-box rounded p-2 px-3 small mb-2">
                      <div className="d-flex justify-content-between mb-1">
                        <span className="text-muted">Role</span>
                        <span className="fw-semibold text-truncate ms-2">{app.jobTitle}</span>
                      </div>
                      <div className="d-flex justify-content-between mb-1">
                        <span className="text-muted">Experience</span>
                        <span className="fw-semibold">{app.yearsOfExperience} yrs</span>
                      </div>
                      <div className="d-flex justify-content-between">
                        <span className="text-muted">Education</span>
                        <span className="ts-mono fw-semibold text-truncate ms-2">
                          {app.highestEducation || 'Not Specified'}
                        </span>
                      </div>
                    </div>

                    <div className="mb-2">
                      <div className="d-flex justify-content-between small mb-1">
                        <span className="fw-semibold">Match Score</span>
                        <span className="fw-bold text-primary">{app.totalScore.toFixed(1)} / 100</span>
                      </div>
                      <ProgressBar
                        now={app.totalScore}
                        variant={app.totalScore >= 75 ? 'success' : app.totalScore >= 50 ? 'primary' : 'warning'}
                        style={{ height: 6 }}
                      />
                    </div>

                    <div className="d-flex flex-wrap gap-1 mb-3">
                      {app.matchedSkills.slice(0, 4).map((skill) => (
                        <span key={skill} className="skill-chip skill-chip-matched">
                          {skill}
                        </span>
                      ))}
                      {app.matchedSkills.length > 4 && (
                        <span className="skill-chip">+{app.matchedSkills.length - 4}</span>
                      )}
                    </div>

                    <div
                      className="d-flex align-items-center justify-content-between gap-2 mt-auto pt-2 border-top"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        variant="outline-primary"
                        size="sm"
                        className="d-inline-flex align-items-center gap-1"
                        onClick={() => handleInspectCandidate(app)}
                      >
                        <Eye size={14} /> Inspect
                      </Button>
                      <div className="d-flex gap-1">
                        <Button
                          variant={app.status === 'SHORTLISTED' ? 'secondary' : 'outline-success'}
                          size="sm"
                          className="ts-decision-btn"
                          disabled={busy || app.status === 'SHORTLISTED'}
                          aria-disabled={busy || app.status === 'SHORTLISTED'}
                          onClick={() => setStatusConfirmTarget({ app, nextStatus: 'SHORTLISTED' })}
                          title={
                            app.status === 'SHORTLISTED' ? 'Already shortlisted' : 'Shortlist candidate'
                          }
                          aria-label={`Shortlist ${app.candidateName}`}
                        >
                          <Check size={14} />
                        </Button>
                        <Button
                          variant={app.status === 'REJECTED' ? 'secondary' : 'outline-danger'}
                          size="sm"
                          className="ts-decision-btn"
                          disabled={busy || app.status === 'REJECTED'}
                          aria-disabled={busy || app.status === 'REJECTED'}
                          onClick={() => setStatusConfirmTarget({ app, nextStatus: 'REJECTED' })}
                          title={app.status === 'REJECTED' ? 'Already rejected' : 'Reject candidate'}
                          aria-label={`Reject ${app.candidateName}`}
                        >
                          <X size={14} />
                        </Button>
                      </div>
                    </div>
                  </article>
                </Col>
              ))}
            </Row>
          ) : (
            <div className="ts-table-wrap">
              <Table responsive hover className="ts-table mb-0 align-middle small">
                <thead className="table-light">
                  <tr>
                    <th>Rank</th>
                    <th>Candidate</th>
                    <th>Job Position</th>
                    <th>Matched Skills</th>
                    <th>Score</th>
                    <th>Experience</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((app, index) => (
                    <tr
                      key={app.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleInspectCandidate(app)}
                    >
                      <td className="ts-mono fw-bold text-primary">#{index + 1}</td>
                      <td>
                        <div className="fw-semibold d-flex align-items-center flex-wrap gap-1">
                          <span>{app.candidateName}</span>
                          {app.submissionSource === 'RECRUITER' && (
                            <span className="badge-recruiter-upload">
                              <ShieldAlert size={10} /> Recruiter
                            </span>
                          )}
                          {(app.keywordStuffingRisk === 'HIGH' || app.keywordStuffingRisk === 'MEDIUM') && (
                            <span
                              className={
                                app.keywordStuffingRisk === 'HIGH' ? 'badge-stuffing-high' : 'badge-stuffing-medium'
                              }
                            >
                              Verify Skills
                            </span>
                          )}
                          {app.quizScore != null && (
                            <span className={app.quizScore >= 60 ? 'badge-quiz-pass' : 'badge-quiz-low'}>
                              Quiz {app.quizScore.toFixed(0)}%
                            </span>
                          )}
                        </div>
                        <div className="text-muted">{app.candidateEmail}</div>
                      </td>
                      <td>{app.jobTitle}</td>
                      <td>
                        <div className="d-flex flex-wrap gap-1">
                          {app.matchedSkills.slice(0, 3).map((s) => (
                            <span key={s} className="skill-chip skill-chip-matched">
                              {s}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <Badge bg={app.totalScore >= 75 ? 'success' : app.totalScore >= 50 ? 'primary' : 'warning'}>
                          {app.totalScore.toFixed(1)}
                        </Badge>
                      </td>
                      <td className="ts-mono">{app.yearsOfExperience} yrs</td>
                      <td>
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
                      </td>
                      <td className="text-end" onClick={(e) => e.stopPropagation()}>
                        <div className="d-inline-flex gap-1">
                          <Button variant="outline-primary" size="sm" onClick={() => handleInspectCandidate(app)}>
                            <Eye size={14} />
                          </Button>
                          <Button
                            variant={app.status === 'SHORTLISTED' ? 'secondary' : 'outline-success'}
                            size="sm"
                            className="ts-decision-btn"
                            disabled={busy || app.status === 'SHORTLISTED'}
                            aria-disabled={busy || app.status === 'SHORTLISTED'}
                            onClick={() => setStatusConfirmTarget({ app, nextStatus: 'SHORTLISTED' })}
                            title={
                              app.status === 'SHORTLISTED' ? 'Already shortlisted' : 'Shortlist candidate'
                            }
                            aria-label={`Shortlist ${app.candidateName}`}
                          >
                            <Check size={14} />
                          </Button>
                          <Button
                            variant={app.status === 'REJECTED' ? 'secondary' : 'outline-danger'}
                            size="sm"
                            className="ts-decision-btn"
                            disabled={busy || app.status === 'REJECTED'}
                            aria-disabled={busy || app.status === 'REJECTED'}
                            onClick={() => setStatusConfirmTarget({ app, nextStatus: 'REJECTED' })}
                            title={app.status === 'REJECTED' ? 'Already rejected' : 'Reject candidate'}
                            aria-label={`Reject ${app.candidateName}`}
                          >
                            <X size={14} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </>
      )}

      {/* Sample Image 1 Inspired Candidate Detail Inspection Modal */}
      <CandidateDetailModal
        application={detailApp}
        show={detailApp !== null}
        onHide={() => setDetailApp(null)}
        canModerate
        busy={busy}
        onStatusChange={(app, nextStatus) => setStatusConfirmTarget({ app, nextStatus })}
      />

      {/* Review Uploaded Resumes Modal (Target Job -> Candidate Applied for Job -> Document(s) -> Open Resume to Review) */}
      <Modal show={showReviewModal} onHide={() => setShowReviewModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fs-6 fw-semibold d-flex align-items-center gap-2">
            <FileText size={17} className="text-primary" /> Review Uploaded Resumes
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {(() => {
            const chosenCandidate =
              reviewOptions.find(
                (opt) => opt.candidateEmail.toLowerCase() === reviewCandidateEmail.toLowerCase()
              ) ?? reviewOptions[0];
            const docs = chosenCandidate?.documents ?? [];
            const activeDoc = docs.find((d) => d.applicationId === reviewAppId) ?? docs[0];

            return (
              <div className="d-flex flex-column gap-3">
                <Form.Group controlId="review-job-select">
                  <Form.Label className="small fw-semibold">Target Job Position</Form.Label>
                  <Form.Select
                    name="reviewJobId"
                    value={reviewJobId}
                    onChange={(e) => setReviewJobId(Number(e.target.value))}
                  >
                    {jobs.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title} ({job.location})
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>

                {reviewLoading ? (
                  <div className="text-muted small py-2">
                    <Spinner animation="border" size="sm" className="me-2" />
                    Loading applicants for this role...
                  </div>
                ) : reviewOptions.length === 0 ? (
                  <div className="criteria-box rounded p-3 text-muted small">
                    No candidates have applied under this job position yet.
                  </div>
                ) : (
                  <>
                    <Form.Group controlId="review-candidate-select">
                      <Form.Label className="small fw-semibold">
                        Candidate (Applied Under Role)
                      </Form.Label>
                      <Form.Select
                        name="reviewCandidateEmail"
                        value={chosenCandidate?.candidateEmail ?? ''}
                        onChange={(e) => {
                          const email = e.target.value;
                          setReviewCandidateEmail(email);
                          const match = reviewOptions.find(
                            (opt) => opt.candidateEmail.toLowerCase() === email.toLowerCase()
                          );
                          setReviewAppId(match?.documents[0]?.applicationId ?? 0);
                        }}
                      >
                        {reviewOptions.map((opt) => (
                          <option key={opt.candidateEmail} value={opt.candidateEmail}>
                            {opt.candidateName} ({opt.candidateEmail})
                            {opt.documents.length > 1 ? ` - ${opt.documents.length} files` : ''}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>

                    <Form.Group controlId="review-document-select">
                      <Form.Label className="small fw-semibold">
                        {docs.length > 1
                          ? `Uploaded Resume Documents (${docs.length})`
                          : 'Uploaded Resume Document'}
                      </Form.Label>

                      {docs.length > 1 ? (
                        <Form.Select
                          name="reviewDocumentId"
                          value={activeDoc?.applicationId ?? 0}
                          onChange={(e) => setReviewAppId(Number(e.target.value))}
                        >
                          {docs.map((doc) => (
                            <option key={doc.applicationId} value={doc.applicationId}>
                              {doc.resumeFilename} ({doc.pageCount} pg | {doc.totalScore.toFixed(1)}%
                              {doc.submissionSource === 'RECRUITER' ? ' | Added by Recruiter' : ''})
                            </option>
                          ))}
                        </Form.Select>
                      ) : (
                        activeDoc && (
                          <div className="criteria-box rounded p-2 px-3 small d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <span className="ts-mono fw-semibold">{activeDoc.resumeFilename}</span>
                            <span className="text-muted">({activeDoc.pageCount} pg)</span>
                          </div>
                        )
                      )}
                    </Form.Group>

                    {activeDoc && (
                      <div className="criteria-box rounded p-3 small">
                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-1 mb-1">
                          <span className="fw-bold">{chosenCandidate?.candidateName}</span>
                          <div className="d-flex align-items-center gap-1 flex-wrap">
                            {activeDoc.submissionSource === 'RECRUITER' && (
                              <span className="badge-recruiter-upload">
                                <ShieldAlert size={10} /> Added by Recruiter
                              </span>
                            )}
                            <Badge
                              bg={
                                activeDoc.status === 'SHORTLISTED'
                                  ? 'success'
                                  : activeDoc.status === 'REJECTED'
                                    ? 'danger'
                                    : 'primary'
                              }
                            >
                              {activeDoc.status} ({activeDoc.totalScore.toFixed(1)}%)
                            </Badge>
                          </div>
                        </div>
                        <div className="text-muted mb-1">{chosenCandidate?.candidateEmail}</div>
                        <div>
                          <strong>Selected File:</strong>{' '}
                          <span className="ts-mono">{activeDoc.resumeFilename}</span> ({activeDoc.pageCount} pg)
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })()}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowReviewModal(false)}>
            Cancel
          </Button>
          <Button
            className="btn-brand"
            disabled={reviewLoading || reviewAppId <= 0}
            onClick={() => {
              if (reviewAppId > 0) {
                setShowReviewModal(false);
                navigate(`/resumes/${reviewAppId}`);
              }
            }}
          >
            <Eye size={14} className="me-1" /> Open Resume to Review
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Screen Resume Modal */}
      <Modal
        show={showScreenModal}
        onHide={() => setShowScreenModal(false)}
        centered
        fullscreen="sm-down"
        className="screen-resume-modal"
      >
        <Modal.Header closeButton>
          <Modal.Title className="fs-6 fw-semibold d-flex align-items-center gap-2">
            <Upload size={17} className="text-primary" /> Screen Candidate Resume
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>{renderScreeningForm()}</Modal.Body>
      </Modal>

      {/* Create / Edit Job Modal */}
      <Modal show={showJobModal} onHide={() => setShowJobModal(false)} size="lg" centered fullscreen="sm-down">
        <Form onSubmit={handleSaveJob}>
          <Modal.Header closeButton>
            <Modal.Title>{editingJobId ? 'Edit Job Posting' : 'Create Job Posting'}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row className="g-2">
              <Col md={6}>
                <Form.Group className="mb-2" controlId="job-title">
                  <Form.Label className="small fw-semibold">Job Title</Form.Label>
                  <Form.Control
                    name="title"
                    required
                    value={jobForm.title}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, title: e.target.value }))}
                  />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group className="mb-2" controlId="job-department">
                  <Form.Label className="small fw-semibold">Department</Form.Label>
                  <Form.Control
                    name="department"
                    required
                    value={jobForm.department}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, department: e.target.value }))}
                  />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group className="mb-2" controlId="job-location">
                  <Form.Label className="small fw-semibold">Location</Form.Label>
                  <Form.Control
                    name="location"
                    required
                    value={jobForm.location}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, location: e.target.value }))}
                  />
                </Form.Group>
              </Col>
            </Row>
            <Form.Group className="mb-2" controlId="job-description">
              <Form.Label className="small fw-semibold">Description</Form.Label>
              <Form.Control
                name="description"
                as="textarea"
                rows={2}
                required
                value={jobForm.description}
                onChange={(e) => setJobForm((prev) => ({ ...prev, description: e.target.value }))}
              />
            </Form.Group>
            <Row className="g-2">
              <Col md={6}>
                <Form.Group className="mb-2" controlId="job-required-skills">
                  <Form.Label className="small fw-semibold">Required Skills (comma-separated)</Form.Label>
                  <Form.Control
                    name="requiredSkills"
                    required
                    value={jobForm.requiredSkills}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, requiredSkills: e.target.value }))}
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-2" controlId="job-preferred-skills">
                  <Form.Label className="small fw-semibold">Preferred Skills</Form.Label>
                  <Form.Control
                    name="preferredSkills"
                    value={jobForm.preferredSkills}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, preferredSkills: e.target.value }))}
                  />
                </Form.Group>
              </Col>
            </Row>
            <Row className="g-2">
              <Col md={4}>
                <Form.Group controlId="job-min-experience">
                  <Form.Label className="small fw-semibold">Min Experience (Years)</Form.Label>
                  <Form.Control
                    name="minExperienceYears"
                    type="number"
                    min={0}
                    max={50}
                    step={0.5}
                    value={jobForm.minExperienceYears}
                    onChange={(e) => {
                      const parsed = Number.parseFloat(e.target.value);
                      setJobForm((prev) => ({
                        ...prev,
                        minExperienceYears: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
                      }));
                    }}
                  />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group controlId="job-required-education">
                  <Form.Label className="small fw-semibold">Required Education</Form.Label>
                  <Form.Select
                    name="requiredEducation"
                    value={jobForm.requiredEducation}
                    onChange={(e) => setJobForm((prev) => ({ ...prev, requiredEducation: e.target.value }))}
                  >
                    <option value="Diploma">Diploma</option>
                    <option value="Bachelor's Degree">Bachelor's Degree</option>
                    <option value="Master's Degree">Master's Degree</option>
                    <option value="PhD">PhD</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group controlId="job-preferred-certifications">
                  <Form.Label className="small fw-semibold">Preferred Certifications</Form.Label>
                  <Form.Control
                    name="preferredCertifications"
                    value={jobForm.preferredCertifications}
                    onChange={(e) =>
                      setJobForm((prev) => ({ ...prev, preferredCertifications: e.target.value }))
                    }
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowJobModal(false)}>
              Cancel
            </Button>
            <Button type="submit" className="btn-brand" disabled={busy}>
              {editingJobId ? 'Update Job Posting' : 'Save Job Posting'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Delete Job Confirmation Modal */}
      <Modal show={deleteJobTarget !== null} onHide={() => setDeleteJobTarget(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Confirm Job Deletion</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Delete job posting <strong>{deleteJobTarget?.title}</strong>? Jobs with screened applications cannot be deleted.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setDeleteJobTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirmDeleteJob}>
            Delete Job
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Status Confirmation Modal */}
      <Modal show={statusConfirmTarget !== null} onHide={() => setStatusConfirmTarget(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Confirm Decision</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Mark <strong>{statusConfirmTarget?.app.candidateName}</strong> as{' '}
          <strong>{statusConfirmTarget?.nextStatus}</strong> and send a notification email to{' '}
          <code>{statusConfirmTarget?.app.candidateEmail}</code>?
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setStatusConfirmTarget(null)}>
            Cancel
          </Button>
            <Button
              variant={statusConfirmTarget?.nextStatus === 'SHORTLISTED' ? 'success' : 'danger'}
              onClick={confirmStatusChange}
            >
              Confirm &amp; Notify
            </Button>
          </Modal.Footer>
        </Modal>

      <JobQuizConfigModal
        job={quizConfigJob}
        show={quizConfigJob !== null}
        onHide={() => setQuizConfigJob(null)}
        onSaved={(detail) => {
          setAlertInfo({
            variant: 'success',
            title: 'Job Assessment Configured',
            detail,
          });
          void loadWorkspace();
        }}
      />
    </div>
  );
}
