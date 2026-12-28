import { motion, useReducedMotion } from 'framer-motion';

/**
 * Semicircular gauge of the probability of the POSITIVE class (Positive / Malignant).
 * The 50 % mark is the model's decision threshold.
 */
export default function ProbabilityGauge({ value, positiveLabel, negativeLabel }) {
  const reduce = useReducedMotion();
  const r = 80;
  const c = Math.PI * r; // half circumference
  const v = Math.min(1, Math.max(0, value ?? 0));
  const positive = v >= 0.5;
  const color = positive ? '#D9485F' : '#0E9F7E';
  const angle = Math.PI * (1 - v);
  const nx = 100 + (r - 2) * Math.cos(angle);
  const ny = 100 - (r - 2) * Math.sin(angle);

  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 200 118" className="w-full max-w-[260px]" role="img" aria-label={`Probability of ${positiveLabel}: ${(v * 100).toFixed(1)} percent`}>
        <path d={`M20 100 A ${r} ${r} 0 0 1 180 100`} fill="none" stroke="#E3E9F1" strokeWidth="14" strokeLinecap="round" />
        <motion.path
          d={`M20 100 A ${r} ${r} 0 0 1 180 100`}
          fill="none"
          stroke={color}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: reduce ? c * (1 - v) : c }}
          animate={{ strokeDashoffset: c * (1 - v) }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        />
        {/* decision threshold */}
        <line x1="100" y1="12" x2="100" y2="30" stroke="#0A1A33" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
        <text x="100" y="9" textAnchor="middle" fontSize="8" fill="#64748B">50%</text>
        <motion.circle
          r="6"
          fill="#fff"
          stroke={color}
          strokeWidth="3"
          initial={reduce ? { cx: nx, cy: ny } : { cx: 22, cy: 100 }}
          animate={{ cx: nx, cy: ny }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        />
        <text x="100" y="92" textAnchor="middle" fontSize="28" fontWeight="800" fill="#0A1A33" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {(v * 100).toFixed(1)}%
        </text>
        <text x="100" y="110" textAnchor="middle" fontSize="9.5" fill="#64748B">probability of {positiveLabel.toLowerCase()}</text>
      </svg>
      <figcaption className="mt-1 flex w-full max-w-[260px] justify-between text-xs text-slate-500">
        <span>{negativeLabel}</span>
        <span>{positiveLabel}</span>
      </figcaption>
    </figure>
  );
}
