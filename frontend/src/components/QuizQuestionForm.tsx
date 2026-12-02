import { useState, type FormEvent } from 'react';
import { Alert, Button, Col, Form, Row, Spinner } from 'react-bootstrap';
import type { CreateQuizQuestionPayload, QuizBankQuestion } from '../types';

export const QUIZ_BANK_CATEGORIES = [
  'Backend & Java',
  'Frontend & Web',
  'Databases & SQL',
  'Cloud & DevOps',
  'Data Science & AI',
  'Cybersecurity & Networking',
  'Software Architecture & QA',
  'Product & Project Management',
  'Business, Finance & Operations',
  'HR, Leadership & Workplace',
];

interface QuizQuestionFormProps {
  initial?: QuizBankQuestion | null;
  categories?: string[];
  busy?: boolean;
  submitLabel?: string;
  showPinOption?: boolean;
  onCancel?: () => void;
  onSubmit: (payload: CreateQuizQuestionPayload, pinToJob: boolean) => Promise<void>;
}

export default function QuizQuestionForm({
  initial = null,
  categories = QUIZ_BANK_CATEGORIES,
  busy = false,
  submitLabel = 'Save Custom Question',
  showPinOption = false,
  onCancel,
  onSubmit,
}: QuizQuestionFormProps) {
  const mergedCategories = Array.from(new Set([...QUIZ_BANK_CATEGORIES, ...categories]));

  const [category, setCategory] = useState(initial?.category || mergedCategories[0]);
  const [skillLabel, setSkillLabel] = useState(initial?.skillLabel || '');
  const [tags, setTags] = useState(initial?.tags || '');
  const [difficulty, setDifficulty] = useState<'EASY' | 'MEDIUM' | 'HARD'>(
    (initial?.difficulty === 'EASY' || initial?.difficulty === 'HARD'
      ? initial.difficulty
      : 'MEDIUM')
  );
  const [prompt, setPrompt] = useState(initial?.prompt || '');
  const [optionA, setOptionA] = useState(initial?.options[0] || '');
  const [optionB, setOptionB] = useState(initial?.options[1] || '');
  const [optionC, setOptionC] = useState(initial?.options[2] || '');
  const [optionD, setOptionD] = useState(initial?.options[3] || '');
  const [correctIndex, setCorrectIndex] = useState<number>(initial?.correctIndex ?? 0);
  const [explanation, setExplanation] = useState(initial?.explanation || '');
  const [pinToJob, setPinToJob] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const options = [optionA.trim(), optionB.trim(), optionC.trim(), optionD.trim()];
    if (options.some((opt) => !opt)) {
      setErrorMsg('All four answer choices (A, B, C, D) are required.');
      return;
    }
    try {
      await onSubmit(
        {
          category: category.trim(),
          skillLabel: skillLabel.trim(),
          tags: tags.trim() || skillLabel.trim().toLowerCase(),
          difficulty,
          prompt: prompt.trim(),
          options,
          correctIndex,
          explanation: explanation.trim(),
        },
        pinToJob
      );
    } catch {
      setErrorMsg('Failed to save question. Please verify all fields.');
    }
  };

  const optionInputs = [
    { label: 'Option A', val: optionA, set: setOptionA },
    { label: 'Option B', val: optionB, set: setOptionB },
    { label: 'Option C', val: optionC, set: setOptionC },
    { label: 'Option D', val: optionD, set: setOptionD },
  ];

  return (
    <Form onSubmit={handleSubmit}>
      {errorMsg && (
        <Alert variant="danger" dismissible onClose={() => setErrorMsg(null)} className="small py-2">
          {errorMsg}
        </Alert>
      )}

      <Row className="g-2 mb-2">
        <Col md={5}>
          <Form.Group controlId="qb-category">
            <Form.Label className="small fw-semibold">Domain Category</Form.Label>
            <Form.Select
              name="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {mergedCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
        </Col>
        <Col md={4}>
          <Form.Group controlId="qb-skill-label">
            <Form.Label className="small fw-semibold">Skill Label</Form.Label>
            <Form.Control
              name="skillLabel"
              required
              placeholder="e.g. Spring Boot"
              value={skillLabel}
              onChange={(e) => setSkillLabel(e.target.value)}
            />
          </Form.Group>
        </Col>
        <Col md={3}>
          <Form.Group controlId="qb-difficulty">
            <Form.Label className="small fw-semibold">Difficulty</Form.Label>
            <Form.Select
              name="difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'EASY' | 'MEDIUM' | 'HARD')}
            >
              <option value="EASY">EASY</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HARD">HARD</option>
            </Form.Select>
          </Form.Group>
        </Col>
      </Row>

      <Form.Group className="mb-2" controlId="qb-tags">
        <Form.Label className="small fw-semibold">Matching Skill Tags (comma-separated)</Form.Label>
        <Form.Control
          name="tags"
          placeholder="e.g. spring boot, java, rest apis"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
        />
      </Form.Group>

      <Form.Group className="mb-3" controlId="qb-prompt">
        <Form.Label className="small fw-semibold">Question Prompt</Form.Label>
        <Form.Control
          name="prompt"
          as="textarea"
          rows={2}
          required
          placeholder="Ask a realistic scenario or concept question..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
      </Form.Group>

      <div className="criteria-box rounded p-3 mb-3">
        <div className="small fw-semibold mb-2">
          Answer Choices (Select the radio button beside the correct answer)
        </div>
        <div className="d-flex flex-column gap-2">
          {optionInputs.map((opt, idx) => (
            <div key={opt.label} className="d-flex align-items-center gap-2">
              <Form.Check
                type="radio"
                id={`qb-correct-${idx}`}
                name="correctOption"
                checked={correctIndex === idx}
                onChange={() => setCorrectIndex(idx)}
                aria-label={`Mark ${opt.label} as correct`}
              />
              <Form.Control
                size="sm"
                required
                placeholder={opt.label}
                value={opt.val}
                onChange={(e) => opt.set(e.target.value)}
              />
            </div>
          ))}
        </div>
      </div>

      <Form.Group className="mb-3" controlId="qb-explanation">
        <Form.Label className="small fw-semibold">Grading Explanation (Shown after submission)</Form.Label>
        <Form.Control
          name="explanation"
          as="textarea"
          rows={2}
          required
          placeholder="Explain why the selected answer is correct..."
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
        />
      </Form.Group>

      {showPinOption && (
        <Form.Check
          id="qb-pin-immediately"
          type="switch"
          className="mb-3 small fw-semibold"
          label="Pin this custom question immediately to this job's quiz"
          checked={pinToJob}
          onChange={(e) => setPinToJob(e.target.checked)}
        />
      )}

      <div className="d-flex justify-content-end gap-2">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        )}
        <Button type="submit" className="btn-brand" disabled={busy}>
          {busy ? (
            <>
              <Spinner animation="border" size="sm" className="me-1" /> Saving...
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </Form>
  );
}
