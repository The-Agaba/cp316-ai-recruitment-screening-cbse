import { Modal } from 'react-bootstrap';
import CandidateProfileView from './CandidateProfileView';
import type { CandidateApplication } from '../types';

interface CandidateDetailModalProps {
  application: CandidateApplication | null;
  show: boolean;
  onHide: () => void;
  canModerate?: boolean;
  busy?: boolean;
  onStatusChange?: (app: CandidateApplication, nextStatus: 'SHORTLISTED' | 'REJECTED') => void;
}

export default function CandidateDetailModal({
  application,
  show,
  onHide,
  canModerate = false,
  busy = false,
  onStatusChange,
}: CandidateDetailModalProps) {
  if (!application) return null;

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
        <CandidateProfileView
          application={application}
          canModerate={canModerate}
          busy={busy}
          onStatusChange={onStatusChange}
          onBeforeNavigateToResume={onHide}
        />
      </Modal.Body>
    </Modal>
  );
}
