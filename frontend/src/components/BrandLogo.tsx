import { useId } from 'react';

interface BrandLogoProps {
  variant?: 'hero' | 'shell' | 'compact';
  showSlogan?: boolean;
  className?: string;
}

const customLogoModules = import.meta.glob('../assets/images/logo.{png,svg,webp,jpg,jpeg}', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const CUSTOM_LOGO_SRC = Object.values(customLogoModules)[0] ?? null;

export const APP_SLOGAN = 'Right Talent. Right Role.';

export default function BrandLogo({
  variant = 'shell',
  showSlogan = false,
  className = '',
}: BrandLogoProps) {
  const gradId = useId();
  const ringId = useId();
  const isCompact = variant === 'compact';
  const size = variant === 'hero' ? 40 : isCompact ? 34 : 36;

  return (
    <span className={`brand-logo-wrap brand-logo-${variant} ${className}`.trim()}>
      <span
        className="brand-logo-badge"
        style={{ width: `${size}px`, height: `${size}px` }}
        aria-hidden="true"
      >
        {CUSTOM_LOGO_SRC ? (
          <img src={CUSTOM_LOGO_SRC} alt="" className="brand-logo-custom-img" />
        ) : (
          <svg
            width={size}
            height={size}
            viewBox="0 0 40 40"
            fill="none"
            className="d-block"
          >
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1d63dc" />
                <stop offset="55%" stopColor="#00b8f4" />
                <stop offset="100%" stopColor="#6366f1" />
              </linearGradient>
              <linearGradient id={ringId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.9" />
              </linearGradient>
            </defs>
            <rect width="40" height="40" rx="11" fill={`url(#${gradId})`} />
            <circle cx="18.5" cy="18.5" r="10.5" stroke={`url(#${ringId})`} strokeWidth="2.4" />
            <path
              d="M26 26L32 32"
              stroke="#67e8f9"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="27.5" cy="11.5" r="2.8" fill="#10b981" />
            <path
              d="M14 15.5H23M18.5 15.5V23.5"
              stroke="#ffffff"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        )}
      </span>

      {!isCompact && (
        <span className="brand-logo-text-group">
          <span className="brand-logo-name">TALENTSCREEN</span>
          {showSlogan && <span className="brand-logo-slogan">{APP_SLOGAN}</span>}
        </span>
      )}
    </span>
  );
}
