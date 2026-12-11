interface DonutChartProps {
  principalRatio: number;
  interestRatio: number;
}

export function DonutChart({ principalRatio, interestRatio }: DonutChartProps) {
  const size = 96;
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const clampedPrincipal = Math.min(100, Math.max(0, principalRatio));
  const principalLength = (clampedPrincipal / 100) * circumference;
  const interestLength = circumference - principalLength;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`Principal ${principalRatio.toFixed(1)}% vs Interest ${interestRatio.toFixed(1)}%`}
      style={{ flexShrink: 0 }}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--emi-interest)"
        strokeWidth={strokeWidth}
        strokeDasharray={`${interestLength} ${circumference}`}
        strokeDashoffset={-principalLength}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        strokeLinecap="butt"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--emi-accent)"
        strokeWidth={strokeWidth}
        strokeDasharray={`${principalLength} ${circumference}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        strokeLinecap="butt"
      />
      <text
        x="50%"
        y="48%"
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--emi-text)"
        fontSize="13"
        fontWeight="700"
        fontFamily="JetBrains Mono, ui-monospace, monospace"
      >
        {Math.round(clampedPrincipal)}%
      </text>
      <text
        x="50%"
        y="65%"
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--emi-text-subtle)"
        fontSize="8.5"
        fontWeight="600"
      >
        PRINCIPAL
      </text>
    </svg>
  );
}
