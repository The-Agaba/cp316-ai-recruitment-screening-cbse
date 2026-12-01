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
  FileText,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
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

  const [busy, setBusy] = useState(false);
  const [alertInfo, setAlertInfo] = useState<{ variant: string; title: string; detail: string } | null>(null);

  const [showJobModal, setShowJobModal] = useState(false);
  const [showOutboxModal, setShowOutboxModal] = useState(false);
  const [newJob, setNewJob] = useState({
    title: '',
    department: 'Software Engineering',
    location: 'Dodoma',
    description: '',
    requiredSkills: 'Java, Spring Boot, PostgreSQL, Docker',
    preferredSkills: 'React, AWS, JUnit',
    minExperienceYears: 2,
    requiredEducation: "Bachelor's Degree",
    preferredCertifications: 'AWS Certified',
  });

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
        setSelectedJobId((prev) => (prev === 0 ? jobList[0].id : prev));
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
    try {
      const list = await applicationsApi.search({
        jobId: selectedJobId > 0 ? selectedJobId : undefined,
        status: statusFilter,
        query: searchQuery,
      });
      setApplications(list);
    } catch {
      // Handled by parent alert if needed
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
      const d = err.response.data as { component?: string; errorCode?: string; message?: string; status?: number };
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
      setAlertInfo({
        variant: 'success',
        title: 'Resume Screened Successfully',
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
      setAlertInfo({
        variant: res.application.notificationStatus === 'FAILED' ? 'warning' : 'success',
        title: `Sample Screened: ${res.application.candidateName}`,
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

  const handleStatusChange = async (appId: number, status: 'SHORTLISTED' | 'REJECTED') => {
    setBusy(true);
    setAlertInfo(null);
    try {
      const res = await applicationsApi.updateStatus(appId, status);
      setTrace(res.componentTrace);
      const degraded = res.application.notificationStatus === 'FAILED';
      setAlertInfo({
        variant: degraded ? 'warning' : 'success',
        title: degraded
          ? `Status Updated (${status}) with Graceful Email Degradation`
          : `Candidate ${status} and Notified via SMTP`,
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

  const handleCreateJob = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const created = await jobsApi.create(newJob);
      setShowJobModal(false);
      await loadWorkspace();
      setSelectedJobId(created.id);
      setAlertInfo({
        variant: 'success',
        title: 'Job Posting Created',
        detail: `Created '${created.title}' (ID ${created.id}).`,
      });
    } catch (err) {
      handleApiError(err, 'Create Job Failed');
    } finally {
      setBusy(false);
    }
  };

  const selectedJob = jobs.find((j) => j.id === selectedJobId);

  return (
    <div className="d-flex flex-column gap-4">
      {alertInfo && (
        <Alert variant={alertInfo.variant} dismissible onClose={() => setAlertInfo(null)} className="mb-0 shadow-sm">
          <div className="fw-bold">{alertInfo.title}</div>
          <div className="small">{alertInfo.detail}</div>
        </Alert>
      )}

      {/* Top Row: Job Context + Fault Simulator + Email Outbox */}
      <Row className="g-3">
        <Col lg={7}>
          <Card className="card-shadow h-100">
            <Card.Header className="bg-white d-flex justify-content-between align-items-center">
              <span className="fw-semibold d-flex align-items-center gap-2">
                <Briefcase size={17} /> Active Job Position
              </span>
              <Button size="sm" variant="outline-primary" onClick={() => setShowJobModal(true)}>
                <Plus size={14} className="me-1" /> New Job Posting
              </Button>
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
                    <strong>Required Skills (50% weight):</strong> {selectedJob.requiredSkills}
                  </div>
                  <div className="mb-1">
                    <strong>Min Experience (25% weight):</strong> {selectedJob.minExperienceYears} yrs |{' '}
                    <strong>Education (15% weight):</strong> {selectedJob.requiredEducation}
                  </div>
                  <div>
                    <strong>Preferred Certs (10% weight):</strong> {selectedJob.preferredCertifications || 'Any industry cert'}
                  </div>
                </div>
              ) : (
                <div className="text-muted small">
                  Showing candidates across all jobs. Select a specific job above to screen a new resume.
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={5}>
          <Card className="card-shadow h-100">
            <Card.Header className="bg-white d-flex justify-content-between align-items-center">
              <span className="fw-semibold d-flex align-items-center gap-2">
                <AlertOctagon size={17} /> Task 5 Fault Simulator & SMTP Outbox
              </span>
              <Button size="sm" variant="outline-dark" onClick={() => setShowOutboxModal(true)}>
                <Mail size={14} className="me-1" /> Outbox ({emails.length})
              </Button>
            </Card.Header>
            <Card.Body className="d-flex flex-column justify-content-between gap-2">
              <div className="small text-muted">
                Toggle simulated component faults to demonstrate CBSE exception handling and graceful degradation live:
              </div>
              <Form.Check
                type="switch"
                id="fault-ocr"
                label="Simulate Tesseract OCR Failure (OcrProcessingException -> HTTP 502)"
                checked={faults.simulateOcrFailure}
                onChange={(e) => toggleFault('simulateOcrFailure', e.target.checked)}
              />
              <Form.Check
                type="switch"
                id="fault-smtp"
                label="Simulate Spring Mail SMTP Failure (Graceful Degradation)"
                checked={faults.simulateEmailFailure}
                onChange={(e) => toggleFault('simulateEmailFailure', e.target.checked)}
              />
              <div className="d-flex justify-content-between align-items-center pt-2 border-top small">
                <span>
                  Local SMTP Server: <Badge bg="success">GreenMail Active</Badge>
                </span>
                <Button
                  size="sm"
                  variant="link"
                  className="p-0"
                  onClick={async () => setEmails(await demoApi.listEmails())}
                >
                  <RefreshCw size={13} className="me-1" /> Refresh Outbox
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Middle Row: Resume Screening Input + Live Component Trace */}
      <Row className="g-3">
        <Col lg={6}>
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
                  <Form.Label className="small fw-semibold">Resume File (PDF)</Form.Label>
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
                  label="Send initial screening email via Spring Mail (SMTP)"
                  checked={sendEmailOnScreen}
                  onChange={(e) => setSendEmailOnScreen(e.target.checked)}
                />
                <Button type="submit" variant="primary" size="sm" disabled={busy || selectedJobId === 0}>
                  {busy ? (
                    <>
                      <Spinner size="sm" animation="border" className="me-1" /> Running Pipeline...
                    </>
                  ) : (
                    'Run Screening Pipeline'
                  )}
                </Button>
              </Form>

              <hr className="my-3" />
              <div className="small fw-semibold mb-2 d-flex align-items-center gap-1">
                <Sparkles size={14} /> One-Click Sample Resume Demos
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

        <Col lg={6}>
          <ComponentTracePanel trace={trace} />
        </Col>
      </Row>

      {/* Bottom Row: Ranked Candidate Leaderboard */}
      <Card className="card-shadow">
        <Card.Header className="bg-white d-flex justify-content-between align-items-center flex-wrap gap-2">
          <span className="fw-semibold">
            Ranked Candidate Leaderboard (CandidateRankingEngine)
          </span>
          <div className="d-flex gap-2 align-items-center flex-wrap">
            <div className="input-group input-group-sm" style={{ width: '230px' }}>
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <Form.Control
                placeholder="Search skill or name..."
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
                <th>Recommendation</th>
                <th>Status & Email</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="small">
              {applications.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-4">
                    No screened applications yet. Upload a PDF or click "Run Demo" on a sample resume above.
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
                            onClick={() => handleStatusChange(app.id, 'SHORTLISTED')}
                            title="Shortlist & Send SMTP Email"
                          >
                            <Check size={14} /> Shortlist
                          </Button>
                          <Button
                            size="sm"
                            variant="outline-danger"
                            disabled={busy}
                            onClick={() => handleStatusChange(app.id, 'REJECTED')}
                            title="Reject & Send SMTP Email"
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
                              <div className="fw-semibold mb-1">OpenNLP Extracted Signals</div>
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

      {/* New Job Modal */}
      <Modal show={showJobModal} onHide={() => setShowJobModal(false)} size="lg">
        <Form onSubmit={handleCreateJob}>
          <Modal.Header closeButton>
            <Modal.Title>Create Job Posting</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row className="g-2">
              <Col md={6}>
                <Form.Group className="mb-2">
                  <Form.Label className="small fw-semibold">Job Title</Form.Label>
                  <Form.Control
                    required
                    value={newJob.title}
                    onChange={(e) => setNewJob({ ...newJob, title: e.target.value })}
                  />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group className="mb-2">
                  <Form.Label className="small fw-semibold">Department</Form.Label>
                  <Form.Control
                    required
                    value={newJob.department}
                    onChange={(e) => setNewJob({ ...newJob, department: e.target.value })}
                  />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group className="mb-2">
                  <Form.Label className="small fw-semibold">Location</Form.Label>
                  <Form.Control
                    required
                    value={newJob.location}
                    onChange={(e) => setNewJob({ ...newJob, location: e.target.value })}
                  />
                </Form.Group>
              </Col>
            </Row>
            <Form.Group className="mb-2">
              <Form.Label className="small fw-semibold">Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                required
                value={newJob.description}
                onChange={(e) => setNewJob({ ...newJob, description: e.target.value })}
              />
            </Form.Group>
            <Row className="g-2">
              <Col md={6}>
                <Form.Group className="mb-2">
                  <Form.Label className="small fw-semibold">Required Skills (comma-separated)</Form.Label>
                  <Form.Control
                    required
                    value={newJob.requiredSkills}
                    onChange={(e) => setNewJob({ ...newJob, requiredSkills: e.target.value })}
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-2">
                  <Form.Label className="small fw-semibold">Preferred Skills</Form.Label>
                  <Form.Control
                    value={newJob.preferredSkills}
                    onChange={(e) => setNewJob({ ...newJob, preferredSkills: e.target.value })}
                  />
                </Form.Group>
              </Col>
            </Row>
            <Row className="g-2">
              <Col md={4}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">Min Experience (Years)</Form.Label>
                  <Form.Control
                    type="number"
                    min={0}
                    step={0.5}
                    value={newJob.minExperienceYears}
                    onChange={(e) => setNewJob({ ...newJob, minExperienceYears: Number(e.target.value) })}
                  />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">Required Education</Form.Label>
                  <Form.Select
                    value={newJob.requiredEducation}
                    onChange={(e) => setNewJob({ ...newJob, requiredEducation: e.target.value })}
                  >
                    <option value="Diploma">Diploma</option>
                    <option value="Bachelor's Degree">Bachelor's Degree</option>
                    <option value="Master's Degree">Master's Degree</option>
                    <option value="PhD">PhD</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">Preferred Certifications</Form.Label>
                  <Form.Control
                    value={newJob.preferredCertifications}
                    onChange={(e) => setNewJob({ ...newJob, preferredCertifications: e.target.value })}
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
              Save Job Posting
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* GreenMail SMTP Outbox Modal */}
      <Modal show={showOutboxModal} onHide={() => setShowOutboxModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>GreenMail Local SMTP Outbox ({emails.length})</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {emails.length === 0 ? (
            <p className="text-muted mb-0">
              No emails sent yet. Shortlist or reject a candidate (or enable initial notification on screening) to see live SMTP messages here.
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
