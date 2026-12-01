import { Badge, Card } from 'react-bootstrap';
import { Activity, AlertTriangle, CheckCircle2 } from 'lucide-react';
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
      <Card className="card-shadow">
        <Card.Header className="bg-white fw-semibold d-flex align-items-center gap-2">
          <Activity size={17} /> {title}
        </Card.Header>
        <Card.Body className="text-muted small">
          Run a resume screening or status update to observe each component call, interface, composition type, and execution time in real time.
        </Card.Body>
      </Card>
    );
  }

  return (
    <Card className="card-shadow">
      <Card.Header className="bg-white fw-semibold d-flex justify-content-between align-items-center">
        <span className="d-flex align-items-center gap-2">
          <Activity size={17} /> {title}
        </span>
        <Badge bg="dark">{trace.length} Component Handoffs</Badge>
      </Card.Header>
      <Card.Body className="d-flex flex-column gap-2">
        {trace.map((item) => {
          const isFailed = item.status !== 'SUCCESS';
          const isCustom = item.componentType === 'CUSTOM';
          const extraClass = isFailed ? 'failed-comp' : isCustom ? 'custom-comp' : '';
          return (
            <div key={`${item.stepOrder}-${item.componentName}`} className={`p-2 bg-light rounded trace-step-card ${extraClass}`}>
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-1 mb-1">
                <div className="fw-semibold small">
                  {item.stepOrder}. {item.componentName}{' '}
                  <Badge bg={isCustom ? 'success' : 'primary'} className="ms-1">
                    {item.componentType}
                  </Badge>
                  <Badge bg="secondary" className="ms-1">
                    {item.compositionType}
                  </Badge>
                </div>
                <div className="d-flex align-items-center gap-2 small">
                  <span className="text-muted">{item.durationMs} ms</span>
                  {isFailed ? (
                    <Badge bg="danger" className="d-inline-flex align-items-center gap-1">
                      <AlertTriangle size={12} /> {item.status}
                    </Badge>
                  ) : (
                    <Badge bg="success" className="d-inline-flex align-items-center gap-1">
                      <CheckCircle2 size={12} /> {item.status}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="small text-primary mb-1">
                <code>{item.interfaceInvoked}</code>
              </div>
              <div className="small text-muted">{item.detail}</div>
            </div>
          );
        })}
      </Card.Body>
    </Card>
  );
}
