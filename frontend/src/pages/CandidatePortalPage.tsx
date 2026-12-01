import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import { Upload } from 'lucide-react';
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
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ variant: string; text: string } | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [jobList, appList] = await Promise.all([jobsApi.list(), applicationsApi.myApplications()]);
      setJobs(jobList);
      setMyApps(appList);
      if (jobList.length > 0 && selectedJobId === 0) {
        setSelectedJobId(jobList[0].id);
      }
    } catch {
      setFeedback({ variant: 'danger', text: 'Failed to load open jobs and applications.' });
    }
  }, [selectedJobId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApply = async (e: FormEvent) => {
    e.preventDefault();
    if (!file || !selectedJobId) return;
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
        text: `Application submitted! Composite score: ${res.application.totalScore.toFixed(1)}/100 (${res.application.recommendation}).`,
      });
      setFile(null);
      await loadData();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        const d = err.response.data as { component?: string; message?: string };
        setFeedback({ variant: 'danger', text: `[${d.component || 'Error'}] ${d.message}` });
      } else {
        setFeedback({ variant: 'danger', text: 'Resume submission failed.' });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      {feedback && (
        <Alert variant={feedback.variant} dismissible onClose={() => setFeedback(null)} className="mb-0">
          {feedback.text}
        </Alert>
      )}

      <Row className="g-3">
        <Col lg={6}>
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
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-semibold">Upload PDF Resume (Digital or Scanned)</Form.Label>
                  <Form.Control
                    type="file"
                    required
                    accept=".pdf,.txt"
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

        <Col lg={6}>
          <ComponentTracePanel trace={trace} title="Your Submission Component Trace" />
        </Col>
      </Row>

      <Card className="card-shadow">
        <Card.Header className="bg-white fw-semibold">My Applications ({user.email})</Card.Header>
        <Card.Body className="p-0">
          <Table responsive hover className="mb-0 align-middle small">
            <thead className="table-light">
              <tr>
                <th>Job Position</th>
                <th>Resume File</th>
                <th>Parser Used</th>
                <th>Score</th>
                <th>Status</th>
                <th>Summary</th>
              </tr>
            </thead>
            <tbody>
              {myApps.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    You have not submitted any applications yet.
                  </td>
                </tr>
              ) : (
                myApps.map((app) => (
                  <tr key={app.id}>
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
                    <td className="text-muted">{app.rankingExplanation}</td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </Card.Body>
      </Card>
    </div>
  );
}
