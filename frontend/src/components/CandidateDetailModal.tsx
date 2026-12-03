import { Modal } from 'react-bootstrap';
import CandidateProfileView from './CandidateProfileView';
import type { CandidateApplication } from '../types';

/**
 * Only open the popup modal when the desktop viewport can fit the entire
 * 3-column candidate overview without vertical cutoff or inner scrolling.
 */
export function shouldUseCandidatePopup(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= 1200 && window.innerHeight >= 820;
}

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
    <Modal
      show={show}
      onHide={onHide}
      dialogClassName="ts-candidate-modal-xl"
      centered
    >
      <Modal.Header closeButton className="border-bottom py-2 px-3">
        <Modal.Title className="fs-6 fw-semibold d-flex align-items-center gap-2">
          <span>Candidates</span>
          <span className="text-muted">&gt;</span>
          <span className="badge bg-primary-subtle text-primary-emphasis fw-semibold">
            {application.candidateName}
          </span>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="p-3">
        <CandidateProfileView
          application={application}
          canModerate={canModerate}
          busy={busy}
          compactLayout
          onStatusChange={onStatusChange}
          onBeforeNavigateToResume={onHide}
        />
      </Modal.Body>
    </Modal>
  );
}
