import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Col,
  Form,
  Modal,
  Row,
  Spinner,
} from 'react-bootstrap';
import { CheckSquare, Clock, PlusCircle, Search, Sliders, Square } from 'lucide-react';
import { jobsApi, quizBankApi } from '../api';
import QuizQuestionForm from './QuizQuestionForm';
import type {
  CreateQuizQuestionPayload,
  JobPosting,
  QuizBankQuestion,
} from '../types';

interface JobQuizConfigModalProps {
  job: JobPosting | null;
  show: boolean;
  onHide: () => void;
  onSaved: (message: string) => void;
}

const TIME_OPTIONS = [
  { label: '3 minutes', seconds: 180 },
  { label: '5 minutes (Recommended)', seconds: 300 },
  { label: '8 minutes', seconds: 480 },
  { label: '10 minutes', seconds: 600 },
  { label: '15 minutes', seconds: 900 },
  { label: '20 minutes', seconds: 1200 },
];

export default function JobQuizConfigModal({
  job,
  show,
  onHide,
  onSaved,
}: JobQuizConfigModalProps) {
  const [activeMode, setActiveMode] = useState<'bank' | 'create'>('bank');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [bankQuestions, setBankQuestions] = useState<QuizBankQuestion[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [timeLimitSeconds, setTimeLimitSeconds] = useState<number>(300);

  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [diffFilter, setDiffFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const loadConfigAndBank = useCallback(async () => {
    if (!job || !show) return;
    setLoading(true);
    setErrorMsg(null);
    setActiveMode('bank');
    try {
      const [configRes, bankRes] = await Promise.all([
        jobsApi.getQuizConfig(job.id),
        quizBankApi.list(),
      ]);
      setSelectedIds(configRes.questionIds ?? []);
      setQuestionCount(configRes.questionCount || 5);
      setTimeLimitSeconds(configRes.timeLimitSeconds || 300);
      setBankQuestions(bankRes.questions);
      setCategories(bankRes.categories);
    } catch {
      setErrorMsg('Unable to load job quiz configuration and question bank.');
    } finally {
      setLoading(false);
    }
  }, [job, show]);

  useEffect(() => {
    void loadConfigAndBank();
  }, [loadConfigAndBank]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bankQuestions.filter((item) => {
      if (catFilter !== 'ALL' && item.category !== catFilter) return false;
      if (diffFilter !== 'ALL' && item.difficulty !== diffFilter) return false;
      if (
        q &&
        !item.prompt.toLowerCase().includes(q) &&
        !item.skillLabel.toLowerCase().includes(q) &&
        !item.tags.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [bankQuestions, catFilter, diffFilter, searchQuery]);

  const toggleQuestion = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSaveConfig = async () => {
    if (!job) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await jobsApi.updateQuizConfig(job.id, {
        questionIds: selectedIds,
        questionCount,
        timeLimitSeconds,
      });
      onSaved(
        `Updated assessment settings for "${job.title}": ${questionCount} questions (${Math.round(
          timeLimitSeconds / 60
        )} min, ${selectedIds.length} pinned from bank).`
      );
      onHide();
    } catch {
      setErrorMsg('Failed to save job quiz configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCustomQuestion = async (
    payload: CreateQuizQuestionPayload,
    pinToJob: boolean
  ) => {
    setSaving(true);
    try {
      const created = await quizBankApi.create(payload);
      setBankQuestions((prev) => [created, ...prev]);
      if (!categories.includes(created.category)) {
        setCategories((prev) => [...prev, created.category].sort());
      }
      if (pinToJob) {
        setSelectedIds((prev) => (prev.includes(created.id) ? prev : [created.id, ...prev]));
      }
      setActiveMode('bank');
    } finally {
      setSaving(false);
    }
  };

  if (!job) return null;

  const autoFillCount = Math.max(0, questionCount - selectedIds.length);

  return (
    <Modal show={show} onHide={onHide} size="xl" centered fullscreen="md-down">
      <Modal.Header closeButton>
        <Modal.Title className="fs-6 fw-semibold d-flex align-items-center gap-2 flex-wrap">
          <Sliders size={17} className="text-primary" />
          <span>Skill Assessment Configurator</span>
          <Badge bg="primary-subtle" text="primary-emphasis">
            {job.title}
          </Badge>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="p-3 p-md-4">
        {errorMsg && (
          <Alert variant="danger" dismissible onClose={() => setErrorMsg(null)} className="small">
            {errorMsg}
          </Alert>
        )}

        {loading ? (
          <div className="text-center py-5 text-muted">
            <Spinner animation="border" size="sm" className="me-2" />
            Loading question bank and job settings...
          </div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {/* Timing & Question Count Settings */}
            <div className="criteria-box rounded p-3">
              <Row className="g-2 align-items-end">
                <Col sm={6} md={4}>
                  <Form.Group controlId="job-quiz-count">
                    <Form.Label className="small fw-semibold">Questions Per Candidate</Form.Label>
                    <Form.Select
                      size="sm"
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value))}
                    >
                      {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n}>
                          {n} questions
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col sm={6} md={4}>
                  <Form.Group controlId="job-quiz-timer">
                    <Form.Label className="small fw-semibold d-flex align-items-center gap-1">
                      <Clock size={13} className="text-primary" /> Countdown Timer
                    </Form.Label>
                    <Form.Select
                      size="sm"
                      value={timeLimitSeconds}
                      onChange={(e) => setTimeLimitSeconds(Number(e.target.value))}
                    >
                      {TIME_OPTIONS.map((t) => (
                        <option key={t.seconds} value={t.seconds}>
                          {t.label}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <div className="small text-muted">
                    <strong>{selectedIds.length}</strong> pinned from bank;{' '}
                    <strong>{autoFillCount}</strong> randomly matched to role skills &amp; resume.
                  </div>
                </Col>
              </Row>
            </div>

            {/* Mode Switcher */}
            <div className="filter-pill-row">
              <button
                type="button"
                className={`filter-pill-btn ${activeMode === 'bank' ? 'active' : ''}`}
                onClick={() => setActiveMode('bank')}
              >
                Select From Question Bank ({bankQuestions.length})
              </button>
              <button
                type="button"
                className={`filter-pill-btn ${activeMode === 'create' ? 'active' : ''}`}
                onClick={() => setActiveMode('create')}
              >
                <PlusCircle size={13} className="me-1" />
                Create Custom Question
              </button>
            </div>

            {activeMode === 'create' ? (
              <div className="criteria-box rounded p-3">
                <QuizQuestionForm
                  categories={categories}
                  busy={saving}
                  showPinOption
                  submitLabel="Create & Save to Bank"
                  onCancel={() => setActiveMode('bank')}
                  onSubmit={handleCreateCustomQuestion}
                />
              </div>
            ) : (
              <>
                <Row className="g-2">
                  <Col md={5}>
                    <div className="input-group input-group-sm">
                      <span className="input-group-text criteria-box">
                        <Search size={13} />
                      </span>
                      <Form.Control
                        placeholder="Search prompt, skill, or tag..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                  </Col>
                  <Col sm={6} md={4}>
                    <Form.Select
                      size="sm"
                      value={catFilter}
                      onChange={(e) => setCatFilter(e.target.value)}
                      aria-label="Filter by category"
                    >
                      <option value="ALL">All Categories ({categories.length})</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </Form.Select>
                  </Col>
                  <Col sm={6} md={3}>
                    <Form.Select
                      size="sm"
                      value={diffFilter}
                      onChange={(e) => setDiffFilter(e.target.value)}
                      aria-label="Filter by difficulty"
                    >
                      <option value="ALL">All Difficulties</option>
                      <option value="EASY">EASY</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HARD">HARD</option>
                    </Form.Select>
                  </Col>
                </Row>

                {selectedIds.length > 0 && (
                  <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 small">
                    <span className="fw-semibold text-primary">
                      {selectedIds.length} question(s) pinned for this job (order is randomized per candidate)
                    </span>
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      onClick={() => setSelectedIds([])}
                    >
                      Clear Pinned
                    </Button>
                  </div>
                )}

                <div className="quiz-bank-scroll d-flex flex-column gap-2">
                  {filteredQuestions.map((q) => {
                    const checked = selectedIds.includes(q.id);
                    return (
                      <div
                        key={q.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => toggleQuestion(q.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleQuestion(q.id);
                          }
                        }}
                        className={`quiz-bank-item rounded p-2 px-3 small ${checked ? 'selected' : ''}`}
                      >
                        <div className="d-flex align-items-start gap-2">
                          <span className="mt-1 text-primary flex-shrink-0">
                            {checked ? <CheckSquare size={16} /> : <Square size={16} />}
                          </span>
                          <div className="flex-grow-1 min-w-0">
                            <div className="d-flex justify-content-between align-items-center flex-wrap gap-1 mb-1">
                              <span className="fw-semibold">{q.prompt}</span>
                              <div className="d-flex align-items-center gap-1 flex-shrink-0">
                                <Badge bg="primary-subtle" text="primary-emphasis">
                                  {q.skillLabel}
                                </Badge>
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
                                {q.sourceType === 'RECRUITER' && (
                                  <span className="badge-recruiter-upload">Custom</span>
                                )}
                              </div>
                            </div>
                            <div className="text-muted" style={{ fontSize: '0.76rem' }}>
                              {q.category} | Answer: <strong>{q.options[q.correctIndex]}</strong>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </Modal.Body>

      <Modal.Footer>
        <Button variant="secondary" onClick={onHide} disabled={saving}>
          Close
        </Button>
        <Button className="btn-brand" disabled={loading || saving} onClick={handleSaveConfig}>
          {saving ? 'Saving...' : 'Save Assessment Settings'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
