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
    <div className="d-flex flex-column align-items-center text-center py-2">
      <div className="fw-semibold small text-muted mb-1">{label}</div>
      <svg
        width="180"
        height="110"
        viewBox="0 0 180 110"
        aria-label={`${label}: ${clamped.toFixed(1)} out of 100`}
      >
        {/* Background track semicircle */}
        <path
          d="M 34 78 A 56 56 0 0 1 146 78"
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Active progress semicircle */}
        <path
          d="M 34 78 A 56 56 0 0 1 146 78"
          fill="none"
          stroke={strokeColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
        <text
          x="90"
          y="68"
          textAnchor="middle"
          fontSize="30"
          fontWeight="700"
          fill="var(--text-primary)"
        >
          {Math.round(clamped)}
        </text>
        <text
          x="90"
          y="102"
          textAnchor="middle"
          fontSize="12"
          fontWeight="600"
          fill={strokeColor}
        >
          {tierLabel} ({clamped.toFixed(1)}%)
        </text>
      </svg>
    </div>
  );
}
