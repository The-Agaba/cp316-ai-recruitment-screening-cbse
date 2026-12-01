import { Fragment, useCallback, useEffect, useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Card, Col, Form, ProgressBar, Row, Spinner, Table } from 'react-bootstrap';
import { Briefcase, Upload } from 'lucide-react';
import axios from 'axios';
import { applicationsApi, jobsApi } from '../api';
import ComponentTracePanel from '../components/ComponentTracePanel';
import type { AuthUser, CandidateApplication, ComponentTraceEntry, JobPosting } from '../types';

interface CandidatePortalPageProps {
  user: AuthUser;
}

export default function CandidatePortalPage({ user }: CandidatePortalPageProps) {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<number>(0);
  const [myApps, setMyApps] = useState<CandidateApplication[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [trace, setTrace] = useState<ComponentTraceEntry[]>([]);
  const [expandedAppId, setExpandedAppId] = useState<number | null>(null);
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
        setSelectedJobId((prev) => (prev === 0 ? jobList[0].id : prev));
      }
    } catch {
      setFeedback({ variant: 'danger', text: 'Failed to load open jobs and personal applications.' });
    } finally {
      setLoading(false);
    }
  }, []);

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
      setTrace(res.componentTrace);
      setFeedback({
        variant: 'success',
        text: `Application submitted! Advisory score: ${res.application.totalScore.toFixed(1)}/100 (${res.application.recommendation}).`,
      });
      setFile(null);
      await loadData();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        const d = err.response.data as {
          component?: string;
          message?: string;
          componentTrace?: ComponentTraceEntry[];
        };
        if (d.componentTrace && d.componentTrace.length > 0) {
          setTrace(d.componentTrace);
        }
        setFeedback({ variant: 'danger', text: `[${d.component || 'Error'}] ${d.message || 'Submission failed.'}` });
      } else {
        setFeedback({ variant: 'danger', text: 'Resume submission failed.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const selectedJob = jobs.find((j) => j.id === selectedJobId);

  return (
    <div className="d-flex flex-column gap-4">
      {feedback && (
        <Alert variant={feedback.variant} dismissible onClose={() => setFeedback(null)} className="mb-0">
          {feedback.text}
        </Alert>
      )}

      <Row className="g-3">
        <Col lg={5}>
          <Card className="card-shadow h-100">
            <Card.Header className="bg-white fw-semibold d-flex align-items-center gap-2">
              <Upload size={17} /> Apply for an Open Position
            </Card.Header>
            <Card.Body>
              <Form onSubmit={handleApply}>
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-semibold">Select Job Position</Form.Label>
                  <Form.Select value={selectedJobId} onChange={(e) => setSelectedJobId(Number(e.target.value))}>
                    {jobs.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title} ({job.location})
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>

                {selectedJob && (
                  <div className="bg-light p-2 px-3 rounded border small mb-3">
                    <div className="fw-semibold d-flex align-items-center gap-1 mb-1">
                      <Briefcase size={13} /> Role Requirements
                    </div>
                    <div><strong>Skills:</strong> {selectedJob.requiredSkills}</div>
                    <div><strong>Min Experience:</strong> {selectedJob.minExperienceYears} yrs | <strong>Education:</strong> {selectedJob.requiredEducation}</div>
                  </div>
                )}

                <Form.Group className="mb-3">
                  <Form.Label className="small fw-semibold">Upload PDF Resume (Digital or Scanned, max 10 MB)</Form.Label>
                  <Form.Control
                    type="file"
                    required
                    accept=".pdf"
                    onChange={(e) => {
                      const target = e.target as HTMLInputElement;
                      setFile(target.files?.[0] || null);
                    }}
                  />
                </Form.Group>
                <Button type="submit" variant="primary" disabled={busy || !selectedJobId}>
                  {busy ? (
                    <>
                      <Spinner size="sm" animation="border" className="me-1" /> Submitting...
                    </>
                  ) : (
                    'Submit & Screen Resume'
                  )}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={7}>
          <ComponentTracePanel trace={trace} title="Your Submission Component Trace" />
        </Col>
      </Row>

      <Card className="card-shadow">
        <Card.Header className="bg-white fw-semibold d-flex justify-content-between align-items-center">
          <span>My Applications ({user.email})</span>
          <span className="small text-muted fw-normal">Click a row to view score breakdown</span>
        </Card.Header>
        <Card.Body className="p-0">
          <Table responsive hover className="mb-0 align-middle small">
            <thead className="table-light">
              <tr>
                <th>Job Position</th>
                <th>Resume File</th>
                <th>Parser Used</th>
                <th>Score</th>
                <th>Status</th>
                <th>Email Notification</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    <Spinner size="sm" animation="border" className="me-2" /> Loading your applications...
                  </td>
                </tr>
              ) : myApps.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    You have not submitted any applications yet.
                  </td>
                </tr>
              ) : (
                myApps.map((app) => (
                  <Fragment key={app.id}>
                    <tr
                      style={{ cursor: 'pointer' }}
                      onClick={() => setExpandedAppId(expandedAppId === app.id ? null : app.id)}
                    >
                      <td className="fw-semibold">{app.jobTitle}</td>
                      <td>{app.resumeFilename}</td>
                      <td>
                        <Badge bg="info" text="dark">
                          {app.extractionMethod}
                        </Badge>
                      </td>
                      <td>
                        <Badge bg="primary">{app.totalScore.toFixed(1)} / 100</Badge>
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
                      <td>
                        <Badge bg={app.notificationStatus === 'SENT' ? 'success' : 'secondary'}>
                          {app.notificationStatus}
                        </Badge>
                      </td>
                    </tr>
                    {expandedAppId === app.id && (
                      <tr className="bg-light">
                        <td colSpan={6} className="p-3">
                          <Row className="g-2">
                            <Col md={6}>
                              <div className="mb-1">
                                Skills ({app.skillsScore.toFixed(1)} / 50)
                                <ProgressBar now={(app.skillsScore / 50) * 100} variant="primary" style={{ height: 7 }} />
                              </div>
                              <div className="mb-1">
                                Experience ({app.experienceScore.toFixed(1)} / 25)
                                <ProgressBar now={(app.experienceScore / 25) * 100} variant="info" style={{ height: 7 }} />
                              </div>
                              <div className="mb-1">
                                Education ({app.educationScore.toFixed(1)} / 15)
                                <ProgressBar now={(app.educationScore / 15) * 100} variant="success" style={{ height: 7 }} />
                              </div>
                              <div>
                                Certifications ({app.certificationsScore.toFixed(1)} / 10)
                                <ProgressBar now={(app.certificationsScore / 10) * 100} variant="warning" style={{ height: 7 }} />
                              </div>
                            </Col>
                            <Col md={6}>
                              <div className="mb-1"><strong>Matched Skills:</strong> {app.matchedSkills.join(', ') || 'None'}</div>
                              <div className="mb-1"><strong>Missing Required:</strong> {app.missingSkills.join(', ') || 'None'}</div>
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
    </div>
  );
}
