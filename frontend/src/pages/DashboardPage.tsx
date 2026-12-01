import { Fragment, useCallback, useEffect, useState, type FormEvent } from 'react';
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
  Table,
} from 'react-bootstrap';
import {
  AlertOctagon,
  Briefcase,
  Check,
  Edit3,
  FileText,
  Info,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import axios from 'axios';
import { applicationsApi, demoApi, jobsApi } from '../api';
import ComponentTracePanel from '../components/ComponentTracePanel';
import type {
  CandidateApplication,
  CapturedEmail,
  ComponentTraceEntry,
  FaultStates,
  JobPosting,
  SampleResumeDescriptor,
} from '../types';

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

export default function DashboardPage() {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<number>(0);
  const [applications, setApplications] = useState<CandidateApplication[]>([]);
  const [samples, setSamples] = useState<SampleResumeDescriptor[]>([]);
  const [faults, setFaults] = useState<FaultStates>({
    simulateOcrFailure: false,
    simulateEmailFailure: false,
  });
  const [emails, setEmails] = useState<CapturedEmail[]>([]);
  const [trace, setTrace] = useState<ComponentTraceEntry[]>([]);

  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [sendEmailOnScreen, setSendEmailOnScreen] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [expandedAppId, setExpandedAppId] = useState<number | null>(null);

  const [loadingList, setLoadingList] = useState(false);
  const [busy, setBusy] = useState(false);
  const [alertInfo, setAlertInfo] = useState<{ variant: string; title: string; detail: string } | null>(null);

  const [showJobModal, setShowJobModal] = useState(false);
  const [editingJobId, setEditingJobId] = useState<number | null>(null);
  const [jobForm, setJobForm] = useState(EMPTY_JOB_FORM);

  const [deleteJobTarget, setDeleteJobTarget] = useState<JobPosting | null>(null);
  const [statusConfirmTarget, setStatusConfirmTarget] = useState<{
    app: CandidateApplication;
    nextStatus: 'SHORTLISTED' | 'REJECTED';
  } | null>(null);
  const [showOutboxModal, setShowOutboxModal] = useState(false);

  const loadWorkspace = useCallback(async () => {
    try {
      const [jobList, sampleList, faultData, emailData] = await Promise.all([
        jobsApi.list(),
        demoApi.listSamples(),
        demoApi.getFaults(),
        demoApi.listEmails(),
      ]);
      setJobs(jobList);
      setSamples(sampleList);
      setFaults(faultData);
      setEmails(emailData);
      if (jobList.length > 0) {
        setSelectedJobId((prev) => (prev === 0 || !jobList.some((j) => j.id === prev) ? jobList[0].id : prev));
      } else {
        setSelectedJobId(0);
      }
    } catch {
      setAlertInfo({
        variant: 'danger',
        title: 'Backend Connection Error',
        detail: 'Could not reach Spring Boot API on http://localhost:8080.',
      });
    }
  }, []);

  const loadApplications = useCallback(async () => {
    setLoadingList(true);
    try {
      const list = await applicationsApi.search({
        jobId: selectedJobId > 0 ? selectedJobId : undefined,
        status: statusFilter,
        query: searchQuery,
      });
      setApplications(list);
    } catch {
      // Handled by workspace error if backend unavailable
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

  const handleApiError = (err: unknown, fallbackTitle: string) => {
    if (axios.isAxiosError(err) && err.response?.data) {
      const d = err.response.data as {
        component?: string;
        errorCode?: string;
        message?: string;
        status?: number;
        componentTrace?: ComponentTraceEntry[];
      };
      if (d.componentTrace && d.componentTrace.length > 0) {
        setTrace(d.componentTrace);
      }
      setAlertInfo({
        variant: 'danger',
        title: `${d.component || 'Component'} Error (${d.errorCode || d.status || 'ERROR'})`,
        detail: d.message || 'An unexpected component error occurred.',
      });
    } else {
      setAlertInfo({
        variant: 'danger',
        title: fallbackTitle,
        detail: 'Request failed. Please check backend connectivity.',
      });
    }
  };

  const handleUploadScreen = async (e: FormEvent) => {
    e.preventDefault();
    if (!resumeFile || !selectedJobId) return;
    if (resumeFile.size > 10 * 1024 * 1024) {
      setAlertInfo({
        variant: 'danger',
        title: 'File Validation Error',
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
      setTrace(res.componentTrace);
      const degraded = res.application.notificationStatus === 'FAILED';
      setAlertInfo({
        variant: degraded ? 'warning' : 'success',
        title: degraded ? 'Resume Screened (SMTP Degraded Safely)' : 'Resume Screened Successfully',
        detail: `${res.application.candidateName} scored ${res.application.totalScore.toFixed(1)}/100 (${res.application.recommendation}) via ${res.application.extractionMethod}.`,
      });
      setCandidateName('');
      setCandidateEmail('');
      setResumeFile(null);
      await loadApplications();
      setEmails(await demoApi.listEmails());
    } catch (err) {
      handleApiError(err, 'Resume Screening Failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSampleScreen = async (sampleFilename: string) => {
    if (!selectedJobId) return;
    setBusy(true);
    setAlertInfo(null);
    try {
      const res = await demoApi.screenSample(sampleFilename, selectedJobId, sendEmailOnScreen);
      setTrace(res.componentTrace);
      const degraded = res.application.notificationStatus === 'FAILED';
      setAlertInfo({
        variant: degraded ? 'warning' : 'success',
        title: degraded
          ? `Sample Screened with Recoverable SMTP Failure: ${res.application.candidateName}`
          : `Sample Screened: ${res.application.candidateName}`,
        detail: `Score: ${res.application.totalScore.toFixed(1)}/100 | Method: ${res.application.extractionMethod} | Email: ${res.application.notificationStatus}`,
      });
      await loadApplications();
      setEmails(await demoApi.listEmails());
    } catch (err) {
      handleApiError(err, 'Sample Screening Exception Caught');
    } finally {
      setBusy(false);
    }
  };

  const confirmStatusChange = async () => {
    if (!statusConfirmTarget) return;
    const { app, nextStatus } = statusConfirmTarget;
    setStatusConfirmTarget(null);
    setBusy(true);
    setAlertInfo(null);
    try {
      const res = await applicationsApi.updateStatus(app.id, nextStatus);
      setTrace(res.componentTrace);
      const degraded = res.application.notificationStatus === 'FAILED';
      setAlertInfo({
        variant: degraded ? 'warning' : 'success',
        title: degraded
          ? `Status Updated (${nextStatus}) with Recoverable SMTP Failure`
          : `Candidate ${nextStatus} and Notified via SMTP`,
        detail: res.application.notificationDetail,
      });
      await loadApplications();
      setEmails(await demoApi.listEmails());
    } catch (err) {
      handleApiError(err, 'Status Update Failed');
    } finally {
      setBusy(false);
    }
  };

  const toggleFault = async (field: keyof FaultStates, value: boolean) => {
    try {
      const updated = await demoApi.setFaults({ [field]: value });
      setFaults(updated);
    } catch (err) {
      handleApiError(err, 'Fault Simulator Error');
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
        detail: `${editingJobId ? 'Updated' : 'Created'} '${saved.title}' (ID ${saved.id}).`,
      });
    } catch (err) {
      handleApiError(err, 'Save Job Failed');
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
        detail: `Removed '${target.title}'.`,
      });
    } catch (err) {
      handleApiError(err, 'Delete Job Failed');
    } finally {
      setBusy(false);
    }
  };

  const selectedJob = jobs.find((j) => j.id === selectedJobId);
  const shortlistedCount = applications.filter((a) => a.status === 'SHORTLISTED').length;
  const avgScore =
    applications.length > 0
      ? applications.reduce((sum, a) => sum + a.totalScore, 0) / applications.length
      : 0;

  return (
    <div className="d-flex flex-column gap-3">
      {alertInfo && (
        <Alert variant={alertInfo.variant} dismissible onClose={() => setAlertInfo(null)} className="mb-0 shadow-sm">
          <div className="fw-bold">{alertInfo.title}</div>
          <div className="small">{alertInfo.detail}</div>
        </Alert>
      )}

      {/* KPI Metrics Strip */}
      <Row className="g-3">
        <Col xs={6} md={3}>
          <Card className="card-shadow kpi-card h-100">
            <Card.Body className="py-2 px-3">
              <div className="text-muted small">Active Job Postings</div>
              <div className="fs-4 fw-bold text-dark">{jobs.length}</div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3}>
          <Card className="card-shadow kpi-card teal h-100">
            <Card.Body className="py-2 px-3">
              <div className="text-muted small">Screened Candidates</div>
              <div className="fs-4 fw-bold text-dark">{applications.length}</div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3}>
          <Card className="card-shadow kpi-card h-100">
            <Card.Body className="py-2 px-3">
              <div className="text-muted small">Shortlisted / Avg Score</div>
              <div className="fs-4 fw-bold text-dark">
                {shortlistedCount} <span className="fs-6 fw-normal text-muted">/ {avgScore.toFixed(1)}</span>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3}>
          <Card className="card-shadow kpi-card amber h-100">
            <Card.Body className="py-2 px-3 d-flex justify-content-between align-items-center">
              <div>
                <div className="text-muted small">SMTP Outbox</div>
                <div className="fs-4 fw-bold text-dark">{emails.length}</div>
              </div>
              <Button size="sm" variant="outline-dark" onClick={() => setShowOutboxModal(true)}>
                <Mail size={14} className="me-1" /> View
              </Button>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <div className="decision-banner p-2 px-3 small d-flex align-items-center gap-2">
        <Info size={16} className="text-primary flex-shrink-0" />
        <span>
          <strong>Decision-Support Notice:</strong> CandidateRankingEngine computes deterministic, rule-based NLP-assisted
          scores (Skills 50%, Experience 25%, Education 15%, Certifications 10%) to assist human recruiters. Final hiring decisions require human review.
        </span>
      </div>

      {/* Top Row: Job Management + Fault Simulator */}
      <Row className="g-3">
        <Col lg={7}>
          <Card className="card-shadow h-100">
            <Card.Header className="bg-white d-flex justify-content-between align-items-center flex-wrap gap-2">
              <span className="fw-semibold d-flex align-items-center gap-2">
                <Briefcase size={17} /> Job Posting Management
              </span>
              <div className="d-flex gap-2">
                {selectedJob && (
                  <>
                    <Button size="sm" variant="outline-secondary" onClick={() => openEditJobModal(selectedJob)}>
                      <Edit3 size={14} className="me-1" /> Edit
                    </Button>
                    <Button size="sm" variant="outline-danger" onClick={() => setDeleteJobTarget(selectedJob)}>
                      <Trash2 size={14} className="me-1" /> Delete
                    </Button>
                  </>
                )}
                <Button size="sm" variant="primary" onClick={openCreateJobModal}>
                  <Plus size={14} className="me-1" /> New Job
                </Button>
              </div>
            </Card.Header>
            <Card.Body>
              <Form.Select
                className="mb-3 fw-semibold"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(Number(e.target.value))}
              >
                <option value={0}>All Job Postings</option>
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title} ({job.department} - {job.location})
                  </option>
                ))}
              </Form.Select>
              {selectedJob ? (
                <div className="small bg-light p-3 rounded border">
                  <div className="mb-1">
                    <strong>Description:</strong> {selectedJob.description}
                  </div>
                  <div className="mb-1">
                    <strong>Required Skills (50%):</strong> {selectedJob.requiredSkills}
                  </div>
                  <div className="mb-1">
                    <strong>Min Experience (25%):</strong> {selectedJob.minExperienceYears} yrs |{' '}
                    <strong>Education (15%):</strong> {selectedJob.requiredEducation}
                  </div>
                  <div>
                    <strong>Preferred Certs (10%):</strong> {selectedJob.preferredCertifications || 'Any recognized certification'}
                  </div>
                </div>
              ) : (
                <div className="text-muted small">
                  Viewing candidates across all jobs. Select a specific job above to screen a new resume or edit job criteria.
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={5}>
          <Card className="card-shadow h-100">
            <Card.Header className="bg-white d-flex justify-content-between align-items-center">
              <span className="fw-semibold d-flex align-items-center gap-2">
                <AlertOctagon size={17} className="text-warning" /> Task 5 Fault Injection Simulator
              </span>
              <Button
                size="sm"
                variant="outline-secondary"
                onClick={async () => {
                  const reset = await demoApi.setFaults({ simulateOcrFailure: false, simulateEmailFailure: false });
                  setFaults(reset);
                }}
              >
                Reset
              </Button>
            </Card.Header>
            <Card.Body className="d-flex flex-column justify-content-between gap-2">
              <div className="small text-muted">
                Simulate real component faults to verify typed exception propagation and graceful degradation:
              </div>
              <Form.Check
                type="switch"
                id="fault-ocr"
                className="small fw-semibold"
                label="Simulate Tesseract OCR Failure (HTTP 502 OcrProcessingException)"
                checked={faults.simulateOcrFailure}
                onChange={(e) => toggleFault('simulateOcrFailure', e.target.checked)}
              />
              <Form.Check
                type="switch"
                id="fault-smtp"
                className="small fw-semibold"
                label="Simulate Spring Mail SMTP Failure (Recoverable Degradation)"
                checked={faults.simulateEmailFailure}
                onChange={(e) => toggleFault('simulateEmailFailure', e.target.checked)}
              />
              <div className="d-flex justify-content-between align-items-center pt-2 border-top small">
                <span>
                  Local SMTP Relay: <Badge bg={faults.simulateEmailFailure ? 'danger' : 'success'}>
                    {faults.simulateEmailFailure ? 'Fault Injected' : 'GreenMail Active'}
                  </Badge>
                </span>
                <Button
                  size="sm"
                  variant="link"
                  className="p-0"
                  onClick={async () => setEmails(await demoApi.listEmails())}
                >
                  <RefreshCw size={13} className="me-1" /> Refresh Outbox ({emails.length})
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Middle Row: Resume Screening Input + Visual CBSE Pipeline Trace */}
      <Row className="g-3">
        <Col lg={5}>
          <Card className="card-shadow h-100">
            <Card.Header className="bg-white fw-semibold d-flex align-items-center gap-2">
              <Upload size={17} /> Screen Candidate Resume (PDF / Scanned OCR)
            </Card.Header>
            <Card.Body>
              <Form onSubmit={handleUploadScreen}>
                <Row className="g-2 mb-2">
                  <Col sm={6}>
                    <Form.Label className="small fw-semibold">Candidate Name</Form.Label>
                    <Form.Control
                      size="sm"
                      required
                      placeholder="e.g. Asha Salim"
                      value={candidateName}
                      onChange={(e) => setCandidateName(e.target.value)}
                    />
                  </Col>
                  <Col sm={6}>
                    <Form.Label className="small fw-semibold">Candidate Email</Form.Label>
                    <Form.Control
                      size="sm"
                      type="email"
                      required
                      placeholder="asha@example.com"
                      value={candidateEmail}
                      onChange={(e) => setCandidateEmail(e.target.value)}
                    />
                  </Col>
                </Row>
                <Form.Group className="mb-2">
                  <Form.Label className="small fw-semibold">Resume File (PDF, max 10 MB)</Form.Label>
                  <Form.Control
                    size="sm"
                    type="file"
                    required
                    accept=".pdf,.txt"
                    onChange={(e) => {
                      const target = e.target as HTMLInputElement;
                      setResumeFile(target.files?.[0] || null);
                    }}
                  />
                </Form.Group>
                <Form.Check
                  type="checkbox"
                  id="send-email-screen"
                  className="small mb-3"
                  label="Dispatch initial screening confirmation email via Spring Mail"
                  checked={sendEmailOnScreen}
                  onChange={(e) => setSendEmailOnScreen(e.target.checked)}
                />
                <Button type="submit" variant="primary" size="sm" disabled={busy || selectedJobId === 0}>
                  {busy ? (
                    <>
                      <Spinner size="sm" animation="border" className="me-1" /> Executing Pipeline...
                    </>
                  ) : (
                    'Run CBSE Screening Pipeline'
                  )}
                </Button>
              </Form>

              <hr className="my-3" />
              <div className="small fw-semibold mb-2 d-flex align-items-center gap-1">
                <Sparkles size={14} /> Built-in Sample Resume Demos
              </div>
              <div className="d-flex flex-column gap-2">
                {samples.map((sample) => (
                  <div
                    key={sample.filename}
                    className="d-flex justify-content-between align-items-center bg-light p-2 rounded border gap-2"
                  >
                    <div className="small">
                      <div className="fw-semibold">
                        <FileText size={13} className="me-1" />
                        {sample.candidateName}
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                        {sample.description}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant={sample.filename.includes('invalid') ? 'outline-danger' : 'outline-primary'}
                      disabled={busy || selectedJobId === 0}
                      onClick={() => handleSampleScreen(sample.filename)}
                      style={{ whiteSpace: 'nowrap' }}
                    >
                      Run Demo
                    </Button>
                  </div>
                ))}
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={7}>
          <ComponentTracePanel trace={trace} />
        </Col>
      </Row>

      {/* Bottom Row: Ranked Candidate Leaderboard */}
      <Card className="card-shadow">
        <Card.Header className="bg-white d-flex justify-content-between align-items-center flex-wrap gap-2">
          <span className="fw-semibold">
            Ranked Candidate Leaderboard (Click a row for breakdown)
          </span>
          <div className="d-flex gap-2 align-items-center flex-wrap">
            <div className="input-group input-group-sm" style={{ width: '230px' }}>
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <Form.Control
                placeholder="Search skill, name, degree..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Form.Select
              size="sm"
              style={{ width: '150px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="SCREENED">Screened</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="REJECTED">Rejected</option>
            </Form.Select>
          </div>
        </Card.Header>
        <Card.Body className="p-0">
          <Table responsive hover className="mb-0 align-middle">
            <thead className="table-light small">
              <tr>
                <th>Rank</th>
                <th>Candidate</th>
                <th>Job Title</th>
                <th>Extraction</th>
                <th>Score</th>
                <th>Advisory</th>
                <th>Status & Email</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="small">
              {loadingList ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-4">
                    <Spinner size="sm" animation="border" className="me-2" /> Loading candidates...
                  </td>
                </tr>
              ) : applications.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-4">
                    No screened applications match the current filter. Upload a PDF or click "Run Demo" above.
                  </td>
                </tr>
              ) : (
                applications.map((app, index) => (
                  <Fragment key={app.id}>
                    <tr
                      style={{ cursor: 'pointer' }}
                      onClick={() => setExpandedAppId(expandedAppId === app.id ? null : app.id)}
                    >
                      <td className="fw-bold">#{index + 1}</td>
                      <td>
                        <div className="fw-semibold">{app.candidateName}</div>
                        <div className="text-muted">{app.candidateEmail}</div>
                      </td>
                      <td>{app.jobTitle}</td>
                      <td>
                        <Badge bg={app.extractionMethod === 'TESSERACT_OCR' ? 'warning' : 'info'} text="dark">
                          {app.extractionMethod}
                        </Badge>
                      </td>
                      <td>
                        <Badge
                          bg={app.totalScore >= 72 ? 'success' : app.totalScore >= 45 ? 'primary' : 'secondary'}
                          className="score-pill fs-6"
                        >
                          {app.totalScore.toFixed(1)}
                        </Badge>
                      </td>
                      <td>
                        <Badge
                          bg={
                            app.recommendation === 'SHORTLIST'
                              ? 'success'
                              : app.recommendation === 'REVIEW'
                                ? 'warning'
                                : 'danger'
                          }
                          text={app.recommendation === 'REVIEW' ? 'dark' : 'light'}
                        >
                          {app.recommendation}
                        </Badge>
                      </td>
                      <td>
                        <Badge
                          bg={
                            app.status === 'SHORTLISTED'
                              ? 'success'
                              : app.status === 'REJECTED'
                                ? 'danger'
                                : 'secondary'
                          }
                          className="me-1"
                        >
                          {app.status}
                        </Badge>
                        <Badge
                          bg={
                            app.notificationStatus === 'SENT'
                              ? 'success'
                              : app.notificationStatus === 'FAILED'
                                ? 'danger'
                                : 'light'
                          }
                          text={app.notificationStatus === 'SKIPPED' ? 'dark' : 'light'}
                        >
                          Mail: {app.notificationStatus}
                        </Badge>
                      </td>
                      <td className="text-end" onClick={(e) => e.stopPropagation()}>
                        <div className="d-inline-flex gap-1">
                          <Button
                            size="sm"
                            variant="outline-success"
                            disabled={busy}
                            onClick={() => setStatusConfirmTarget({ app, nextStatus: 'SHORTLISTED' })}
                          >
                            <Check size={14} /> Shortlist
                          </Button>
                          <Button
                            size="sm"
                            variant="outline-danger"
                            disabled={busy}
                            onClick={() => setStatusConfirmTarget({ app, nextStatus: 'REJECTED' })}
                          >
                            <X size={14} /> Reject
                          </Button>
                        </div>
                      </td>
                    </tr>
                    {expandedAppId === app.id && (
                      <tr className="bg-light">
                        <td colSpan={8} className="p-3">
                          <Row className="g-3">
                            <Col md={6}>
                              <div className="fw-semibold mb-2">Multi-Factor Score Breakdown</div>
                              <div className="mb-1">
                                Skills ({app.skillsScore.toFixed(1)} / 50)
                                <ProgressBar now={(app.skillsScore / 50) * 100} variant="primary" style={{ height: 8 }} />
                              </div>
                              <div className="mb-1">
                                Experience ({app.experienceScore.toFixed(1)} / 25 - {app.yearsOfExperience} yrs)
                                <ProgressBar now={(app.experienceScore / 25) * 100} variant="info" style={{ height: 8 }} />
                              </div>
                              <div className="mb-1">
                                Education ({app.educationScore.toFixed(1)} / 15 - {app.highestEducation})
                                <ProgressBar now={(app.educationScore / 15) * 100} variant="success" style={{ height: 8 }} />
                              </div>
                              <div>
                                Certifications ({app.certificationsScore.toFixed(1)} / 10)
                                <ProgressBar now={(app.certificationsScore / 10) * 100} variant="warning" style={{ height: 8 }} />
                              </div>
                            </Col>
                            <Col md={6}>
                              <div className="fw-semibold mb-1">Apache OpenNLP Extracted Signals</div>
                              <div className="mb-1">
                                <strong>Skills:</strong> {app.extractedSkills.join(', ') || 'None'}
                              </div>
                              <div className="mb-1">
                                <strong>Matched Required:</strong> {app.matchedSkills.join(', ') || 'None'} |{' '}
                                <strong>Missing:</strong> {app.missingSkills.join(', ') || 'None'}
                              </div>
                              <div className="mb-1">
                                <strong>Certifications:</strong> {app.certifications.join(', ') || 'None'}
                              </div>
                              <div className="text-muted">
                                <strong>Explanation:</strong> {app.rankingExplanation}
                              </div>
                            </Col>
                          </Row>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))
              )}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      {/* Create / Edit Job Modal */}
      <Modal show={showJobModal} onHide={() => setShowJobModal(false)} size="lg">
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
                    onChange={(e) => setJobForm((prev) => ({ ...prev, preferredCertifications: e.target.value }))}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowJobModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={busy}>
              {editingJobId ? 'Update Job Posting' : 'Save Job Posting'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Delete Job Confirmation Modal */}
      <Modal show={deleteJobTarget !== null} onHide={() => setDeleteJobTarget(null)}>
        <Modal.Header closeButton>
          <Modal.Title>Confirm Job Deletion</Modal.Title>
        </Modal.Header>
        <Modal.Body className="small">
          Are you sure you want to delete job posting <strong>{deleteJobTarget?.title}</strong>?
          Jobs with existing screened applications cannot be deleted to preserve audit history.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" size="sm" onClick={() => setDeleteJobTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" onClick={confirmDeleteJob} disabled={busy}>
            Delete Job
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Shortlist / Reject Confirmation Modal */}
      <Modal show={statusConfirmTarget !== null} onHide={() => setStatusConfirmTarget(null)}>
        <Modal.Header closeButton>
          <Modal.Title>Confirm Decision & SMTP Notification</Modal.Title>
        </Modal.Header>
        <Modal.Body className="small">
          Update <strong>{statusConfirmTarget?.app.candidateName}</strong> ({statusConfirmTarget?.app.totalScore.toFixed(1)}/100)
          to status <strong>{statusConfirmTarget?.nextStatus}</strong> and dispatch an email via Spring Mail to{' '}
          <code>{statusConfirmTarget?.app.candidateEmail}</code>?
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" size="sm" onClick={() => setStatusConfirmTarget(null)}>
            Cancel
          </Button>
          <Button
            variant={statusConfirmTarget?.nextStatus === 'SHORTLISTED' ? 'success' : 'danger'}
            size="sm"
            onClick={confirmStatusChange}
          >
            Confirm & Send Email
          </Button>
        </Modal.Footer>
      </Modal>

      {/* GreenMail SMTP Outbox Modal */}
      <Modal show={showOutboxModal} onHide={() => setShowOutboxModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>GreenMail Local SMTP Outbox ({emails.length})</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {emails.length === 0 ? (
            <p className="text-muted mb-0">
              No emails sent yet. Shortlist or reject a candidate (or enable initial notification on screening) to inspect real SMTP messages here.
            </p>
          ) : (
            <div className="d-flex flex-column gap-3">
              {emails.map((mail) => (
                <Card key={mail.sequence} className="border">
                  <Card.Header className="bg-light small">
                    <div>
                      <strong>To:</strong> {mail.to} | <strong>From:</strong> {mail.from}
                    </div>
                    <div>
                      <strong>Subject:</strong> {mail.subject}
                    </div>
                  </Card.Header>
                  <Card.Body className="small">
                    <pre className="mb-0" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                      {mail.body}
                    </pre>
                  </Card.Body>
                </Card>
              ))}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="outline-danger"
            size="sm"
            onClick={async () => {
              await demoApi.clearEmails();
              setEmails([]);
            }}
          >
            Clear Outbox
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setShowOutboxModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
