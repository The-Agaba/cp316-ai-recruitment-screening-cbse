interface ScoreGaugeProps {
  score: number;
  label?: string;
}

export default function ScoreGauge({ score, label = 'Match Score' }: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 56;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 75 ? '#10b981' : clamped >= 50 ? '#3b82f6' : '#f59e0b';
  const tierLabel =
    clamped >= 75 ? 'Strong Match' : clamped >= 50 ? 'Moderate Match' : 'Low Match';

  return (
    <div className="d-flex flex-column align-items-center text-center py-2 gap-1">
      <div className="fw-semibold small text-muted">{label}</div>
      <svg
        width="176"
        height="88"
        viewBox="0 0 176 88"
        aria-label={`${label}: ${clamped.toFixed(1)} out of 100`}
      >
        {/* Background track semicircle */}
        <path
          d="M 32 76 A 56 56 0 0 1 144 76"
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Active progress semicircle */}
        <path
          d="M 32 76 A 56 56 0 0 1 144 76"
          fill="none"
          stroke={strokeColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
        <text
          x="88"
          y="70"
          textAnchor="middle"
          fontSize="30"
          fontWeight="700"
          fontFamily="var(--font-mono)"
          fill="var(--text-primary)"
        >
          {Math.round(clamped)}
        </text>
      </svg>

      {/* Separate HTML pill cleanly below arc so there is zero overlap */}
      <div
        className="ts-mono px-3 py-1 rounded-pill fw-semibold"
        style={{
          fontSize: '0.76rem',
          color: strokeColor,
          backgroundColor: 'var(--surface-card)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {tierLabel} ({clamped.toFixed(1)}%)
      </div>
    </div>
  );
}
