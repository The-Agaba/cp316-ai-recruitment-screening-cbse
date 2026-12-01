import { Fragment } from 'react';
import { Badge, Card } from 'react-bootstrap';
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, MinusCircle, XCircle } from 'lucide-react';
import type { ComponentTraceEntry } from '../types';

interface ComponentTracePanelProps {
  trace: ComponentTraceEntry[];
  title?: string;
}

export default function ComponentTracePanel({
  trace,
  title = 'Live CBSE Component Interaction Trace',
}: ComponentTracePanelProps) {
  if (trace.length === 0) {
    return (
      <Card className="card-shadow h-100">
        <Card.Header className="bg-white fw-semibold d-flex align-items-center gap-2">
          <Activity size={17} className="text-primary" /> {title}
        </Card.Header>
        <Card.Body className="text-muted small d-flex flex-column justify-content-center">
          <div className="mb-2">
            Run a resume screening, sample demo, or status notification to inspect real component execution across the CBSE pipeline:
          </div>
          <div className="pipeline-stepper">
            <span className="pipeline-node">PDF Upload</span>
            <ArrowRight size={13} className="text-muted" />
            <span className="pipeline-node">Apache PDFBox</span>
            <ArrowRight size={13} className="text-muted" />
            <span className="pipeline-node">Tesseract OCR [Conditional]</span>
            <ArrowRight size={13} className="text-muted" />
            <span className="pipeline-node">Apache OpenNLP</span>
            <ArrowRight size={13} className="text-muted" />
            <span className="pipeline-node">CandidateRankingEngine</span>
            <ArrowRight size={13} className="text-muted" />
            <span className="pipeline-node">Spring Data JPA</span>
            <ArrowRight size={13} className="text-muted" />
            <span className="pipeline-node">Spring Mail</span>
          </div>
        </Card.Body>
      </Card>
    );
  }

  const getStatusBadge = (status: string) => {
    if (status === 'SUCCESS') {
      return (
        <Badge bg="success" className="d-inline-flex align-items-center gap-1">
          <CheckCircle2 size={12} /> SUCCESS
        </Badge>
      );
    }
    if (status === 'SKIPPED') {
      return (
        <Badge bg="secondary" className="d-inline-flex align-items-center gap-1">
          <MinusCircle size={12} /> SKIPPED
        </Badge>
      );
    }
    if (status === 'DEGRADED_FAILURE') {
      return (
        <Badge bg="warning" text="dark" className="d-inline-flex align-items-center gap-1">
          <AlertTriangle size={12} /> RECOVERABLE FAILURE
        </Badge>
      );
    }
    return (
      <Badge bg="danger" className="d-inline-flex align-items-center gap-1">
        <XCircle size={12} /> FAILED
      </Badge>
    );
  };

  const getCardClass = (item: ComponentTraceEntry) => {
    if (item.status === 'FAILED') return 'failed-comp';
    if (item.status === 'DEGRADED_FAILURE') return 'degraded-comp';
    if (item.status === 'SKIPPED') return 'skipped-comp';
    if (item.componentType === 'CUSTOM') return 'custom-comp';
    return '';
  };

  return (
    <Card className="card-shadow h-100">
      <Card.Header className="bg-white fw-semibold d-flex justify-content-between align-items-center flex-wrap gap-2">
        <span className="d-flex align-items-center gap-2">
          <Activity size={17} className="text-primary" /> {title}
        </span>
        <Badge bg="dark">{trace.length} Recorded Handoff(s)</Badge>
      </Card.Header>
      <Card.Body className="d-flex flex-column gap-2">
        <div className="pipeline-stepper mb-1" aria-label="Component execution flow">
          {trace.map((item, idx) => (
            <Fragment key={`node-${item.stepOrder}-${item.componentName}`}>
              {idx > 0 && <ArrowRight size={13} className="text-muted flex-shrink-0" />}
              <span className={`pipeline-node status-${item.status}`}>
                {item.stepOrder}. {item.componentName.replace(' (Group 5)', '').replace(' (Tess4J 5.13.0)', ' (Tess4J)')}
              </span>
            </Fragment>
          ))}
        </div>

        <div className="d-flex flex-column gap-2" style={{ maxHeight: '420px', overflowY: 'auto' }}>
          {trace.map((item) => (
            <div
              key={`${item.stepOrder}-${item.componentName}-${item.interfaceInvoked}`}
              className={`p-2 bg-light trace-step-card ${getCardClass(item)}`}
            >
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-1 mb-1">
                <div className="fw-semibold small">
                  {item.stepOrder}. {item.componentName}{' '}
                  <Badge bg={item.componentType === 'CUSTOM' ? 'success' : 'primary'} className="ms-1">
                    {item.componentType}
                  </Badge>
                  <Badge bg="secondary" className="ms-1">
                    {item.compositionType}
                  </Badge>
                </div>
                <div className="d-flex align-items-center gap-2 small">
                  <span className="text-muted">{item.durationMs} ms</span>
                  {getStatusBadge(item.status)}
                </div>
              </div>
              <div className="small text-primary mb-1">
                <code>{item.interfaceInvoked}</code>
              </div>
              <div className="row g-1 small mb-1">
                <div className="col-sm-6">
                  <span className="fw-semibold text-dark">Input:</span>{' '}
                  <span className="text-muted">{item.inputSummary || 'N/A'}</span>
                </div>
                <div className="col-sm-6">
                  <span className="fw-semibold text-dark">Output:</span>{' '}
                  <span className="text-muted">{item.outputSummary || 'N/A'}</span>
                </div>
              </div>
              <div className="small text-muted">{item.detail}</div>
            </div>
          ))}
        </div>
      </Card.Body>
    </Card>
  );
}
