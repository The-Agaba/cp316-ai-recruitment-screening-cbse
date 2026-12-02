import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Form,
  InputGroup,
  Modal,
  Row,
  Spinner,
} from 'react-bootstrap';
import { ArrowLeft, BookOpen, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { quizBankApi } from '../api';
import QuizQuestionForm from './QuizQuestionForm';
import type { CreateQuizQuestionPayload, QuizBankQuestion } from '../types';

interface QuestionBankPanelProps {
  onBackToPipeline: () => void;
}

export default function QuestionBankPanel({ onBackToPipeline }: QuestionBankPanelProps) {
  const [questions, setQuestions] = useState<QuizBankQuestion[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [catFilter, setCatFilter] = useState('ALL');
  const [diffFilter, setDiffFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [feedback, setFeedback] = useState<{ variant: string; text: string } | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuizBankQuestion | null>(null);

  const loadBank = useCallback(async () => {
    setLoading(true);
    try {
      const res = await quizBankApi.list();
      setQuestions(res.questions);
      setCategories(res.categories);
      setTotalCount(res.totalCount);
    } catch {
      setFeedback({ variant: 'danger', text: 'Failed to load assessment question bank.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBank();
  }, [loadBank]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return questions.filter((item) => {
      if (catFilter !== 'ALL' && item.category !== catFilter) return false;
      if (diffFilter !== 'ALL' && item.difficulty !== diffFilter) return false;
      if (sourceFilter !== 'ALL' && item.sourceType !== sourceFilter) return false;
      if (
        q &&
        !item.prompt.toLowerCase().includes(q) &&
        !item.skillLabel.toLowerCase().includes(q) &&
        !item.tags.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [questions, catFilter, diffFilter, sourceFilter, searchQuery]);

  const customCount = useMemo(
    () => questions.filter((q) => q.sourceType === 'RECRUITER').length,
    [questions]
  );

  const handleSaveQuestion = async (payload: CreateQuizQuestionPayload) => {
    setBusy(true);
    try {
      if (editingQuestion) {
        await quizBankApi.update(editingQuestion.id, payload);
        setFeedback({ variant: 'success', text: `Updated question for "${payload.skillLabel}".` });
      } else {
        await quizBankApi.create(payload);
        setFeedback({
          variant: 'success',
          text: `Added custom "${payload.skillLabel}" question to the bank.`,
        });
      }
      setShowFormModal(false);
      setEditingQuestion(null);
      await loadBank();
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCustom = async (q: QuizBankQuestion) => {
    setBusy(true);
    try {
      await quizBankApi.remove(q.id);
      setFeedback({ variant: 'success', text: `Removed custom question "${q.skillLabel}".` });
      await loadBank();
    } catch {
      setFeedback({ variant: 'danger', text: 'Only recruiter-created custom questions can be deleted.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      {feedback && (
        <Alert variant={feedback.variant} dismissible onClose={() => setFeedback(null)} className="mb-0">
          {feedback.text}
        </Alert>
      )}

      {/* Bank KPI Bar */}
      <section className="pipeline-stage-bar">
        <Row className="g-0">
          <Col xs={4} className="pipeline-stat-cell">
            <div className="small text-muted fw-semibold">Total Questions</div>
            <div className="pipeline-stat-value text-primary">{totalCount}</div>
            <div className="small text-muted">Active bank items</div>
          </Col>
          <Col xs={4} className="pipeline-stat-cell">
            <div className="small text-muted fw-semibold">Skill Categories</div>
            <div className="pipeline-stat-value text-info">{categories.length}</div>
            <div className="small text-muted">Tech &amp; non-tech domains</div>
          </Col>
          <Col xs={4} className="pipeline-stat-cell">
            <div className="small text-muted fw-semibold">Custom Questions</div>
            <div className="pipeline-stat-value text-success">{customCount}</div>
            <div className="small text-muted">Created by recruiters</div>
          </Col>
        </Row>
      </section>

      <Card className="card-shadow">
        <Card.Header className="fw-semibold d-flex justify-content-between align-items-center flex-wrap gap-2">
          <span className="d-flex align-items-center gap-2">
            <BookOpen size={17} className="text-primary" /> Assessment Question Bank ({filteredQuestions.length})
          </span>
          <div className="d-flex gap-2 flex-wrap">
            <Button variant="outline-secondary" size="sm" onClick={onBackToPipeline}>
              <ArrowLeft size={14} className="me-1" /> Pipeline
            </Button>
            <Button
              className="btn-brand"
              size="sm"
              onClick={() => {
                setEditingQuestion(null);
                setShowFormModal(true);
              }}
            >
              <Plus size={15} className="me-1" /> Create Question
            </Button>
          </div>
        </Card.Header>

        <Card.Body className="d-flex flex-column gap-3">
          <Row className="g-2">
            <Col md={4}>
              <InputGroup size="sm">
                <InputGroup.Text className="criteria-box">
                  <Search size={14} />
                </InputGroup.Text>
                <Form.Control
                  placeholder="Search question, skill, or tag..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col sm={4} md={3}>
              <Form.Select
                size="sm"
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                aria-label="Filter by category"
              >
                <option value="ALL">All Categories ({categories.length})</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col sm={4} md={2}>
              <Form.Select
                size="sm"
                value={diffFilter}
                onChange={(e) => setDiffFilter(e.target.value)}
                aria-label="Filter by difficulty"
              >
                <option value="ALL">All Levels</option>
                <option value="EASY">EASY</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HARD">HARD</option>
              </Form.Select>
            </Col>
            <Col sm={4} md={3}>
              <Form.Select
                size="sm"
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                aria-label="Filter by author source"
              >
                <option value="ALL">Built-in + Custom</option>
                <option value="SYSTEM">Built-in Benchmark Bank</option>
                <option value="RECRUITER">Recruiter Custom Only</option>
              </Form.Select>
            </Col>
          </Row>

          {loading ? (
            <div className="text-center py-5 text-muted">
              <Spinner animation="border" size="sm" className="me-2" /> Loading question bank...
            </div>
          ) : filteredQuestions.length === 0 ? (
            <div className="criteria-box rounded p-4 text-center text-muted small">
              No questions match your current filters. Try clearing filters or creating a custom question.
            </div>
          ) : (
            <Row className="g-3">
              {filteredQuestions.map((q) => (
                <Col key={q.id} md={6}>
                  <div className="criteria-box rounded p-3 small h-100 d-flex flex-column gap-2">
                    <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                      <div className="d-flex flex-wrap gap-1">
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
                      <span className="text-muted" style={{ fontSize: '0.74rem' }}>
                        {q.category}
                      </span>
                    </div>

                    <div className="fw-semibold">{q.prompt}</div>

                    <ul className="mb-1 ps-3 text-muted" style={{ fontSize: '0.78rem' }}>
                      {q.options.map((opt, idx) => (
                        <li
                          key={`${q.id}-${idx}`}
                          className={idx === q.correctIndex ? 'fw-semibold text-success' : ''}
                        >
                          {opt}
                          {idx === q.correctIndex ? ' (Correct)' : ''}
                        </li>
                      ))}
                    </ul>

                    <div className="text-muted mt-auto pt-2 border-top d-flex justify-content-between align-items-center gap-2">
                      <span className="ts-mono" style={{ fontSize: '0.72rem' }}>
                        Tags: {q.tags}
                      </span>
                      <div className="d-flex gap-1 flex-shrink-0">
                        <Button
                          variant="outline-primary"
                          size="sm"
                          disabled={busy}
                          onClick={() => {
                            setEditingQuestion(q);
                            setShowFormModal(true);
                          }}
                          title="Edit question"
                        >
                          <Edit3 size={13} />
                        </Button>
                        {q.sourceType === 'RECRUITER' && (
                          <Button
                            variant="outline-danger"
                            size="sm"
                            disabled={busy}
                            onClick={() => void handleDeleteCustom(q)}
                            title="Delete custom question"
                          >
                            <Trash2 size={13} />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </Col>
              ))}
            </Row>
          )}
        </Card.Body>
      </Card>

      <Modal
        show={showFormModal}
        onHide={() => {
          setShowFormModal(false);
          setEditingQuestion(null);
        }}
        size="lg"
        centered
        fullscreen="sm-down"
      >
        <Modal.Header closeButton>
          <Modal.Title className="fs-6 fw-semibold">
            {editingQuestion ? 'Edit Bank Question' : 'Create Custom Assessment Question'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-3 p-md-4">
          <QuizQuestionForm
            initial={editingQuestion}
            categories={categories}
            busy={busy}
            submitLabel={editingQuestion ? 'Update Question' : 'Add to Question Bank'}
            onCancel={() => {
              setShowFormModal(false);
              setEditingQuestion(null);
            }}
            onSubmit={handleSaveQuestion}
          />
        </Modal.Body>
      </Modal>
    </div>
  );
}
