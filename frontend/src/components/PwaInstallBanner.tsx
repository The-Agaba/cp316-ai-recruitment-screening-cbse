import { useEffect, useState } from 'react';
import { Button } from 'react-bootstrap';
import { Download, X } from 'lucide-react';
import { usePwaInstall } from '../hooks/usePwaInstall';

const BANNER_SHOWN_KEY = 'talentscreen_pwa_banner_shown';
const BANNER_DURATION_MS = 5000;

export default function PwaInstallBanner() {
  const { canInstall, promptInstall } = usePwaInstall();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!canInstall) {
      setVisible(false);
      return;
    }

    let alreadyShown = false;
    try {
      alreadyShown = sessionStorage.getItem(BANNER_SHOWN_KEY) === '1';
      if (!alreadyShown) {
        sessionStorage.setItem(BANNER_SHOWN_KEY, '1');
      }
    } catch {
      // Ignore storage access failures in restricted environments
    }

    if (alreadyShown) return;

    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, BANNER_DURATION_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [canInstall]);

  if (!visible || !canInstall) return null;

  const handleInstall = async () => {
    setVisible(false);
    await promptInstall();
  };

  return (
    <aside
      className="pwa-install-banner"
      role="status"
      aria-live="polite"
      aria-label="Install TalentScreen App"
    >
      <div className="d-flex align-items-start gap-2">
        <img
          src="/icons/icon-192.png"
          alt="TalentScreen"
          width={36}
          height={36}
          className="rounded-2 flex-shrink-0"
        />
        <div className="flex-grow-1 min-w-0">
          <div className="d-flex align-items-center justify-content-between gap-2">
            <span className="fw-semibold small">Install TalentScreen</span>
            <button
              type="button"
              className="btn-close-pwa"
              onClick={() => setVisible(false)}
              aria-label="Dismiss install banner"
              title="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
          <div className="text-muted" style={{ fontSize: '0.76rem' }}>
            Add TalentScreen to your device for quick app access.
          </div>
          <div className="mt-2 d-flex justify-content-end">
            <Button
              size="sm"
              className="btn-brand d-inline-flex align-items-center gap-1 py-1 px-2"
              onClick={() => void handleInstall()}
            >
              <Download size={13} />
              <span>Install App</span>
            </Button>
          </div>
        </div>
      </div>
      <div className="pwa-install-progress" aria-hidden="true" />
    </aside>
  );
}
