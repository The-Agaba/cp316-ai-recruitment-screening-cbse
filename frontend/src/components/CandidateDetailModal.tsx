import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Col, Modal, ProgressBar, Row, Spinner } from 'react-bootstrap';
import {
  Award,
  Briefcase,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  Mail,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { applicationsApi } from '../api';
import ScoreGauge from './ScoreGauge';
import type { CandidateApplication, GithubVerificationResponse } from '../types';

interface CandidateDetailModalProps {
  application: CandidateApplication | null;
  show: boolean;
  onHide: () => void;
  canModerate?: boolean;
  busy?: boolean;
  onStatusChange?: (app: CandidateApplication, nextStatus: 'SHORTLISTED' | 'REJECTED') => void;
}

interface ParsedField {
  key: string | null;
  value: string;
}

function parseKeyValueLines(raw: string): ParsedField[] {
  if (!raw) return [];
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf(':');
      if (idx > 0 && idx < 28) {
        return {
          key: line.slice(0, idx).trim(),
          value: line.slice(idx + 1).trim(),
        };
      }
      return { key: null, value: line };
    });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'TS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

function statusBadgeVariant(status: CandidateApplication['status']) {
  if (status === 'SHORTLISTED') return 'success';
  if (status === 'REJECTED') return 'danger';
  return 'primary';
}

function formatRecommendationLabel(rec: CandidateApplication['recommendation']): string {
  if (rec === 'SHORTLIST') return 'Top Match';
  if (rec === 'REVIEW') return 'Good Fit';
  return 'Low Fit';
}

export default function CandidateDetailModal({
  application,
  show,
  onHide,
  canModerate = false,
  busy = false,
  onStatusChange,
}: CandidateDetailModalProps) {
  const navigate = useNavigate();
  const [excerptExpanded, setExcerptExpanded] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [githubCheck, setGithubCheck] = useState<GithubVerificationResponse | null>(null);
  const [checkingGithub, setCheckingGithub] = useState(false);

  useEffect(() => {
    setExcerptExpanded(false);
    setDownloadError(null);
    setGithubCheck(null);
  }, [application?.id]);

  const previewRows = useMemo(
    () => parseKeyValueLines(application?.resumeExcerpt ?? ''),
    [application?.resumeExcerpt]
  );

  const summaryRows = useMemo(() => {
    if (!application) return [];
    const totalSkills = application.matchedSkills.length + application.missingSkills.length;
    const skillDetail =
      totalSkills > 0
        ? `${application.skillsScore.toFixed(1)} / 50 (${application.matchedSkills.length} of ${totalSkills} required matched)`
        : `${application.skillsScore.toFixed(1)} / 50`;
    return [
      { key: 'Skills Fit', value: skillDetail },
      {
        key: 'Experience',
        value: `${application.experienceScore.toFixed(1)} / 25 (${application.yearsOfExperience} yrs profile)`,
      },
      {
        key: 'Education',
        value: `${application.educationScore.toFixed(1)} / 15 (${application.highestEducation || 'Not Specified'})`,
      },
      {
        key: 'Certifications',
        value: `${application.certificationsScore.toFixed(1)} / 10 (${application.certifications.length} detected)`,
      },
    ];
  }, [application]);

  if (!application) return null;

  const hasMultipleRows = previewRows.length > 3;
  const visiblePreviewRows =
    excerptExpanded || !hasMultipleRows ? previewRows : previewRows.slice(0, 3);
  const canToggleLongSingle =
    !hasMultipleRows && application.resumeExcerpt.length > 160;

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setDownloadError(null);
    try {
      await applicationsApi.downloadResume(application.id, application.resumeFilename);
    } catch {
      setDownloadError('Unable to download the PDF document for this record.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleVerifyGithub = async () => {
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
        note: 'GitHub verification request failed. Please inspect links manually.',
      });
    } finally {
      setCheckingGithub(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} size="lg" centered fullscreen="sm-down">
      <Modal.Header closeButton className="border-bottom">
        <Modal.Title className="fs-6 fw-semibold d-flex align-items-center gap-2">
          <span>Candidates</span>
          <span className="text-muted">&gt;</span>
          <span className="badge bg-primary-subtle text-primary-emphasis fw-semibold">
            {application.candidateName}
          </span>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="p-3 p-md-4">
        <Row className="g-3">
          {/* Left Profile & Skills Column */}
          <Col lg={7}>
            <div className="detail-banner mb-3">
              <div className="d-flex align-items-center gap-3 min-w-0 flex-grow-1">
                <div
                  className="avatar-circle border border-2 border-white flex-shrink-0"
                  style={{ width: 50, height: 50, fontSize: '1rem' }}
                >
                  {getInitials(application.candidateName)}
                </div>
                <div className="min-w-0">
                  <h5 className="mb-0 fw-bold text-white text-truncate">{application.candidateName}</h5>
                  <div className="small text-white-50 text-truncate">{application.candidateEmail}</div>
                </div>
              </div>
              <Badge
                bg="light"
                text="dark"
                className="d-inline-flex align-items-center gap-1 px-2 py-1 flex-shrink-0"
              >
                <ShieldCheck size={13} className="text-primary" />
                {formatRecommendationLabel(application.recommendation)}
              </Badge>
            </div>

            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <div className="d-flex align-items-center gap-2">
                <Briefcase size={15} className="text-primary" />
                <span className="fw-semibold">{application.jobTitle}</span>
              </div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                {application.submissionSource === 'RECRUITER' && (
                  <span className="badge-recruiter-upload">
                    <ShieldAlert size={11} /> Added by Recruiter
                  </span>
                )}
                <Badge bg={statusBadgeVariant(application.status)}>{application.status}</Badge>
              </div>
            </div>

            <div className="mb-3">
              <div className="small fw-semibold text-muted mb-1">Matched Skills</div>
              <div className="d-flex flex-wrap gap-1">
                {application.matchedSkills.length > 0 ? (
                  application.matchedSkills.map((skill) => (
                    <span key={skill} className="skill-chip skill-chip-matched">
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="small text-muted">No required skills matched yet.</span>
                )}
              </div>
            </div>

            {application.missingSkills.length > 0 && (
              <div className="mb-3">
                <div className="small fw-semibold text-muted mb-1">Missing Skills</div>
                <div className="d-flex flex-wrap gap-1">
                  {application.missingSkills.map((skill) => (
                    <span key={skill} className="skill-chip skill-chip-missing">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Contextual Skill Verification & Keyword-Stuffing Signals */}
            <div className="criteria-box rounded p-2 px-3 small mb-3">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-1">
                <span className="fw-semibold">Skill Authenticity &amp; Context Check</span>
                <div className="d-flex align-items-center gap-1 flex-wrap">
                  {(application.keywordStuffingRisk === 'HIGH' ||
                    application.keywordStuffingRisk === 'MEDIUM') ? (
                    <span
                      className={
                        application.keywordStuffingRisk === 'HIGH'
                          ? 'badge-stuffing-high'
                          : 'badge-stuffing-medium'
                      }
                    >
                      <ShieldAlert size={11} /> Verify Claimed Skills ({application.keywordStuffingRisk})
                    </span>
                  ) : (
                    <span className="badge-quiz-pass">
                      <ShieldCheck size={11} /> Context Verified
                    </span>
                  )}
                  {application.quizScore != null && (
                    <span className={application.quizScore >= 60 ? 'badge-quiz-pass' : 'badge-quiz-low'}>
                      Skill Check: {application.quizScore.toFixed(0)}% ({application.quizCorrectCount}/
                      {application.quizTotalQuestions})
                    </span>
                  )}
                </div>
              </div>

              {application.verificationNote && (
                <div className="text-muted mb-2">{application.verificationNote}</div>
              )}

              {(application.evidenceBackedSkills?.length || 0) > 0 && (
                <div className="mb-1">
                  <span className="structured-kv-key me-1">Backed by Experience:</span>
                  <span className="text-muted">{application.evidenceBackedSkills?.join(', ')}</span>
                </div>
              )}

              {(application.claimedOnlySkills?.length || 0) > 0 && (
                <div className="mb-1">
                  <span className="structured-kv-key me-1">Listed Without Context:</span>
                  <span className="text-muted">{application.claimedOnlySkills?.join(', ')}</span>
                </div>
              )}

              {(application.evidenceLinks?.length || 0) > 0 && (
                <div className="d-flex align-items-center flex-wrap gap-1 mt-2">
                  {application.evidenceLinks?.map((url) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="evidence-link-pill"
                    >
                      <ExternalLink size={11} />
                      <span>{url.replace(/^https?:\/\//i, '')}</span>
                    </a>
                  ))}
                  {canModerate &&
                    application.evidenceLinks?.some((u) => u.toLowerCase().includes('github.com/')) && (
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
                  className="py-2 px-2 small mt-2 mb-0"
                >
                  <div className="fw-semibold">{githubCheck.note}</div>
                  {githubCheck.detectedLanguages.length > 0 && (
                    <div>
                      <strong>Repo Languages:</strong> {githubCheck.detectedLanguages.join(', ')}
                    </div>
                  )}
                  {githubCheck.verifiedClaimedSkills.length > 0 && (
                    <div>
                      <strong>Matched Claimed Skills:</strong>{' '}
                      {githubCheck.verifiedClaimedSkills.join(', ')}
                    </div>
                  )}
                </Alert>
              )}
            </div>

            <Row className="g-2 mb-3">
              <Col sm={6}>
                <div className="criteria-box rounded p-2 px-3 small h-100">
                  <div className="text-muted">Education</div>
                  <div className="fw-semibold">{application.highestEducation || 'Not Specified'}</div>
                </div>
              </Col>
              <Col sm={6}>
                <div className="criteria-box rounded p-2 px-3 small h-100">
                  <div className="text-muted">Experience</div>
                  <div className="fw-semibold">{application.yearsOfExperience} years</div>
                </div>
              </Col>
            </Row>

            <div className="criteria-box rounded p-2 px-3 small mb-3">
              <div className="fw-semibold d-flex align-items-center gap-1 mb-2">
                <Award size={14} className="text-primary" />
                <span>Certifications &amp; Sent Document</span>
              </div>
              <div className="structured-kv-row mb-2">
                <span className="structured-kv-key">Certifications:</span>
                <span className="structured-kv-val">
                  {application.certifications.length > 0
                    ? application.certifications.join(', ')
                    : 'None detected'}
                </span>
              </div>
              <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                <div className="d-flex align-items-center gap-2 text-muted min-w-0">
                  <FileText size={14} className="flex-shrink-0 text-primary" />
                  <span className="ts-mono text-truncate">{application.resumeFilename}</span>
                  <span className="flex-shrink-0">({application.pageCount} pg)</span>
                </div>
                <div className="d-flex align-items-center gap-2 flex-shrink-0">
                  {canModerate && (
                    <Button
                      variant="outline-info"
                      size="sm"
                      onClick={() => {
                        onHide();
                        navigate(`/resumes/${application.id}`);
                      }}
                      className="d-inline-flex align-items-center gap-1"
                    >
                      <ExternalLink size={13} />
                      <span>Full Page</span>
                    </Button>
                  )}
                  <Button
                    variant="outline-primary"
                    size="sm"
                    disabled={downloadingPdf}
                    onClick={handleDownloadPdf}
                    className="d-inline-flex align-items-center gap-1 flex-shrink-0"
                  >
                    {downloadingPdf ? (
                      <Spinner animation="border" size="sm" />
                    ) : (
                      <Download size={13} />
                    )}
                    <span>{downloadingPdf ? 'Downloading...' : 'Download PDF'}</span>
                  </Button>
                </div>
              </div>
              {downloadError && (
                <Alert variant="warning" className="py-1 px-2 small mt-2 mb-0">
                  {downloadError}
                </Alert>
              )}
            </div>

            {previewRows.length > 0 && (
              <div className="criteria-box rounded p-3 small">
                <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <span className="fw-bold">Resume Preview</span>
                  {(hasMultipleRows || canToggleLongSingle) && (
                    <button
                      type="button"
                      className="resume-toggle-btn"
                      aria-expanded={excerptExpanded}
                      onClick={() => setExcerptExpanded((prev) => !prev)}
                    >
                      <span>{excerptExpanded ? 'Show less' : 'Show more'}</span>
                      <ChevronDown
                        size={14}
                        className={`resume-chevron ${excerptExpanded ? 'expanded' : ''}`}
                      />
                    </button>
                  )}
                </div>

                <div
                  className={
                    canToggleLongSingle && !excerptExpanded
                      ? 'resume-preview-clamped'
                      : excerptExpanded
                        ? 'resume-preview-expanded'
                        : ''
                  }
                >
                  <div className="structured-kv-list">
                    {visiblePreviewRows.map((row, idx) => (
                      <div key={idx} className="structured-kv-row">
                        {row.key && <span className="structured-kv-key">{row.key}:</span>}
                        <span className="structured-kv-handwriting">{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </Col>

          {/* Right Score Gauge & Structured Evaluation Summary Column */}
          <Col lg={5}>
            <Row className="g-2 mb-3">
              <Col xs={6}>
                <div className="criteria-box rounded p-2 px-3 text-center">
                  <div className="fs-5 fw-bold text-primary">
                    {application.skillsScore.toFixed(1)}
                    <span className="fs-6 fw-normal text-muted">/50</span>
                  </div>
                  <div className="small text-muted">Skills Score</div>
                </div>
              </Col>
              <Col xs={6}>
                <div className="criteria-box rounded p-2 px-3 text-center">
                  <div className="fs-5 fw-bold text-info">
                    {application.experienceScore.toFixed(1)}
                    <span className="fs-6 fw-normal text-muted">/25</span>
                  </div>
                  <div className="small text-muted">Experience</div>
                </div>
              </Col>
            </Row>

            <div className="criteria-box rounded p-3 mb-3">
              <ScoreGauge score={application.totalScore} label="Overall Match Score" />

              <div className="d-flex flex-column gap-2 mt-2 small">
                <div>
                  <div className="d-flex justify-content-between mb-1">
                    <span>Skills (50%)</span>
                    <span className="fw-semibold">{application.skillsScore.toFixed(1)} / 50</span>
                  </div>
                  <ProgressBar now={(application.skillsScore / 50) * 100} variant="primary" style={{ height: 6 }} />
                </div>
                <div>
                  <div className="d-flex justify-content-between mb-1">
                    <span>Experience (25%)</span>
                    <span className="fw-semibold">{application.experienceScore.toFixed(1)} / 25</span>
                  </div>
                  <ProgressBar now={(application.experienceScore / 25) * 100} variant="info" style={{ height: 6 }} />
                </div>
                <div>
                  <div className="d-flex justify-content-between mb-1">
                    <span>Education (15%)</span>
                    <span className="fw-semibold">{application.educationScore.toFixed(1)} / 15</span>
                  </div>
                  <ProgressBar now={(application.educationScore / 15) * 100} variant="success" style={{ height: 6 }} />
                </div>
                <div>
                  <div className="d-flex justify-content-between mb-1">
                    <span>Certifications (10%)</span>
                    <span className="fw-semibold">{application.certificationsScore.toFixed(1)} / 10</span>
                  </div>
                  <ProgressBar now={(application.certificationsScore / 10) * 100} variant="warning" style={{ height: 6 }} />
                </div>
              </div>
            </div>

            <div className="criteria-box rounded p-3 small mb-3">
              <div className="fw-bold mb-2">Evaluation Summary</div>
              <div className="structured-kv-list mb-2">
                {summaryRows.map((row) => (
                  <div key={row.key} className="structured-kv-row">
                    <span className="structured-kv-key">{row.key}:</span>
                    <span className="structured-kv-val">{row.value}</span>
                  </div>
                ))}
              </div>
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 pt-1">
                <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                  Advisory match score for recruiter review
                </span>
                <Badge
                  bg={application.notificationStatus === 'SENT' ? 'success-subtle' : 'secondary'}
                  text={application.notificationStatus === 'SENT' ? 'success-emphasis' : 'light'}
                  className="d-inline-flex align-items-center gap-1"
                >
                  <Mail size={11} />
                  {application.notificationStatus}
                </Badge>
              </div>
            </div>

            {canModerate && onStatusChange && (
              <div className="d-grid gap-2">
                <Button
                  variant="success"
                  disabled={busy || application.status === 'SHORTLISTED'}
                  onClick={() => onStatusChange(application, 'SHORTLISTED')}
                  className="d-inline-flex align-items-center justify-content-center gap-1"
                >
                  <Check size={16} />
                  {application.status === 'SHORTLISTED' ? 'Already Shortlisted' : 'Shortlist Candidate'}
                </Button>
                <Button
                  variant="outline-danger"
                  disabled={busy || application.status === 'REJECTED'}
                  onClick={() => onStatusChange(application, 'REJECTED')}
                  className="d-inline-flex align-items-center justify-content-center gap-1"
                >
                  <X size={16} />
                  {application.status === 'REJECTED' ? 'Already Rejected' : 'Reject Candidate'}
                </Button>
              </div>
            )}
          </Col>
        </Row>
      </Modal.Body>
    </Modal>
  );
}
