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
import { Briefcase, Check, Edit3, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import axios from 'axios';
import { applicationsApi, jobsApi } from '../api';
import type { CandidateApplication, JobPosting } from '../types';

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

  const loadWorkspace = useCallback(async () => {
    try {
      const jobList = await jobsApi.list();
      setJobs(jobList);
      if (jobList.length > 0) {
        setSelectedJobId((prev) => (prev === 0 || !jobList.some((j) => j.id === prev) ? jobList[0].id : prev));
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
      // Handled if backend unavailable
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
      await loadApplications();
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
  const shortlistedCount = applications.filter((a) => a.status === 'SHORTLISTED').length;
  const avgScore =
    applications.length > 0
      ? applications.reduce((sum, a) => sum + a.totalScore, 0) / applications.length
      : 0;

  return (
    <div className="d-flex flex-column gap-3">
      {alertInfo && (
        <Alert variant={alertInfo.variant} dismissible onClose={() => setAlertInfo(null)} className="mb-0">
          <div className="fw-semibold">{alertInfo.title}</div>
          <div className="small">{alertInfo.detail}</div>
        </Alert>
      )}

      {/* KPI Metrics Strip */}
      <Row className="g-3">
        <Col xs={6} md={3}>
          <Card className="card-shadow kpi-card kpi-cobalt h-100">
            <Card.Body className="py-2 px-3">
              <div className="text-muted small">Active Jobs</div>
              <div className="fs-4 fw-bold text-primary">{jobs.length}</div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3}>
          <Card className="card-shadow kpi-card kpi-teal h-100">
            <Card.Body className="py-2 px-3">
              <div className="text-muted small">Screened Candidates</div>
              <div className="fs-4 fw-bold text-info-emphasis">{applications.length}</div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3}>
          <Card className="card-shadow kpi-card kpi-emerald h-100">
            <Card.Body className="py-2 px-3">
              <div className="text-muted small">Shortlisted</div>
              <div className="fs-4 fw-bold text-success">{shortlistedCount}</div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3}>
          <Card className="card-shadow kpi-card kpi-indigo h-100">
            <Card.Body className="py-2 px-3">
              <div className="text-muted small">Average Score</div>
              <div className="fs-4 fw-bold text-dark">{avgScore.toFixed(1)}</div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Top Row: Job Postings + Resume Screening */}
      <Row className="g-3">
        <Col lg={6}>
          <Card className="card-shadow h-100">
            <Card.Header className="bg-white d-flex justify-content-between align-items-center flex-wrap gap-2">
              <span className="fw-semibold d-flex align-items-center gap-2">
                <Briefcase size={17} className="text-primary" /> Job Postings
              </span>
              <div className="d-flex gap-2 flex-wrap">
                {selectedJob && (
                  <>
                    <Button size="sm" variant="outline-primary" onClick={() => openEditJobModal(selectedJob)}>
                      <Edit3 size={14} className="me-1" /> Edit
                    </Button>
                    <Button size="sm" variant="outline-danger" onClick={() => setDeleteJobTarget(selectedJob)}>
                      <Trash2 size={14} className="me-1" /> Delete
                    </Button>
                  </>
                )}
                <Button size="sm" className="btn-brand" onClick={openCreateJobModal}>
                  <Plus size={14} className="me-1" /> New Job
                </Button>
              </div>
            </Card.Header>
            <Card.Body>
              <Form.Group controlId="dashboard-job-select" className="mb-3">
                <Form.Label className="visually-hidden">Filter by Job Posting</Form.Label>
                <Form.Select
                  name="selectedJobId"
                  className="fw-semibold"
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
              </Form.Group>
              {selectedJob ? (
                <div className="small bg-light p-3 rounded border">
                  <div className="mb-1">
                    <strong>Description:</strong> {selectedJob.description}
                  </div>
                  <div className="mb-1">
                    <strong>Required Skills:</strong> {selectedJob.requiredSkills}
                  </div>
                  <div className="mb-1">
                    <strong>Minimum Experience:</strong> {selectedJob.minExperienceYears} yrs |{' '}
                    <strong>Education:</strong> {selectedJob.requiredEducation}
                  </div>
                  <div>
                    <strong>Preferred Certifications:</strong> {selectedJob.preferredCertifications || 'None specified'}
                  </div>
                </div>
              ) : (
                <div className="text-muted small">
                  Select a specific job posting above to view criteria or screen a new candidate resume.
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={6}>
          <Card className="card-shadow h-100">
            <Card.Header className="bg-white fw-semibold d-flex align-items-center gap-2">
              <Upload size={17} className="text-primary" /> Screen Candidate Resume
            </Card.Header>
            <Card.Body>
              <Form onSubmit={handleUploadScreen}>
                <Row className="g-2 mb-2">
                  <Col sm={6}>
                    <Form.Group controlId="screen-candidate-name">
                      <Form.Label className="small fw-semibold">Candidate Name</Form.Label>
                      <Form.Control
                        name="candidateName"
                        size="sm"
                        required
                        placeholder="Full name"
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
                        size="sm"
                        type="email"
                        required
                        placeholder="candidate@example.com"
                        value={candidateEmail}
                        onChange={(e) => setCandidateEmail(e.target.value)}
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <Form.Group className="mb-2" controlId="screen-resume-file">
                  <Form.Label className="small fw-semibold">Resume PDF (max 10 MB)</Form.Label>
                  <Form.Control
                    name="file"
                    size="sm"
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
                  type="checkbox"
                  id="send-email-screen"
                  className="small mb-3"
                  label="Send confirmation email to candidate"
                  checked={sendEmailOnScreen}
                  onChange={(e) => setSendEmailOnScreen(e.target.checked)}
                />
                <Button type="submit" className="btn-brand" size="sm" disabled={busy || selectedJobId === 0}>
                  {busy ? (
                    <>
                      <Spinner size="sm" animation="border" className="me-1" /> Screening...
                    </>
                  ) : (
                    'Screen Resume'
                  )}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Bottom Row: Ranked Candidate Leaderboard */}
      <Card className="card-shadow">
        <Card.Header className="bg-white d-flex justify-content-between align-items-center flex-wrap gap-2">
          <span className="fw-semibold">Candidates</span>
          <div className="d-flex gap-2 align-items-center flex-wrap">
            <div className="input-group input-group-sm" style={{ minWidth: '200px', maxWidth: '260px' }}>
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <Form.Control
                name="searchQuery"
                aria-label="Search candidates"
                placeholder="Search name, skill, degree..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Form.Select
              name="statusFilter"
              aria-label="Filter by status"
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
                <th>Score</th>
                <th>Advisory</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="small">
              {loadingList ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    <Spinner size="sm" animation="border" className="me-2" /> Loading candidates...
                  </td>
                </tr>
              ) : applications.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    No applications match the current filter.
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
                        >
                          {app.status}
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
                        <td colSpan={7} className="p-3">
                          <Row className="g-3">
                            <Col md={6}>
                              <div className="fw-semibold mb-2">Score Breakdown</div>
                              <div className="mb-1">
                                Skills ({app.skillsScore.toFixed(1)} / 50)
                                <ProgressBar now={(app.skillsScore / 50) * 100} variant="primary" style={{ height: 7 }} />
                              </div>
                              <div className="mb-1">
                                Experience ({app.experienceScore.toFixed(1)} / 25 - {app.yearsOfExperience} yrs)
                                <ProgressBar now={(app.experienceScore / 25) * 100} variant="info" style={{ height: 7 }} />
                              </div>
                              <div className="mb-1">
                                Education ({app.educationScore.toFixed(1)} / 15 - {app.highestEducation})
                                <ProgressBar now={(app.educationScore / 15) * 100} variant="success" style={{ height: 7 }} />
                              </div>
                              <div>
                                Certifications ({app.certificationsScore.toFixed(1)} / 10)
                                <ProgressBar now={(app.certificationsScore / 10) * 100} variant="warning" style={{ height: 7 }} />
                              </div>
                            </Col>
                            <Col md={6}>
                              <div className="fw-semibold mb-1">Qualifications Summary</div>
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
                              <div className="text-muted">{app.rankingExplanation}</div>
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
            <Button type="submit" className="btn-brand" disabled={busy}>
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
      <Modal show={statusConfirmTarget !== null} onHide={() => setStatusConfirmTarget(null)}>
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
            Confirm & Notify
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
