import { motion, useReducedMotion } from 'framer-motion';
import { LogoMark } from '../brand/Logo';

/**
 * Illustration of what happens on submit: clinical inputs flow into the trained
 * pipeline (impute → scale → classify), which returns a class and a probability.
 * It is a diagram, not a live prediction.
 */
const INPUTS = [
  { label: 'Glucose', unit: 'mg/dL' },
  { label: 'BMI', unit: 'kg/m²' },
  { label: 'Blood pressure', unit: 'mm Hg' },
  { label: 'Insulin', unit: 'µU/mL' },
  { label: 'Age', unit: 'years' },
];
const ROW = 52;
const TOP = 34;
const CENTER = { x: 300, y: TOP + ROW * 2 + 2 };

export default function HeroPipeline() {
  const reduce = useReducedMotion();
  const paths = INPUTS.map((_, i) => {
    const y = TOP + i * ROW + 2;
    return `M162 ${y} C 226 ${y}, 230 ${CENTER.y}, ${CENTER.x - 52} ${CENTER.y}`;
  });
  const outA = `M${CENTER.x + 52} ${CENTER.y} C 400 ${CENTER.y}, 400 ${CENTER.y - 46}, 452 ${CENTER.y - 46}`;
  const outB = `M${CENTER.x + 52} ${CENTER.y} C 400 ${CENTER.y}, 400 ${CENTER.y + 46}, 452 ${CENTER.y + 46}`;

  return (
    <div className="grid-dots relative overflow-hidden rounded-[28px] bg-navy-900 p-5 shadow-lift sm:p-7">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full opacity-50 blur-3xl"
        style={{ background: 'radial-gradient(circle, #1E6FD9, transparent 65%)' }}
      />
      <div className="relative flex items-center justify-between text-xs text-slate-400">
        <span className="font-medium text-slate-300">How a prediction is made</span>
        <span className="rounded-full border border-white/10 px-2.5 py-1">Diagram</span>
      </div>

      <svg viewBox="0 0 600 300" className="relative mt-3 w-full" role="img" aria-label="Clinical inputs flow into the trained model pipeline, which outputs a classification and probability.">
        {/* connection lines */}
        {paths.map((d, i) => (
          <g key={d}>
            <motion.path
              d={d}
              fill="none"
              stroke="rgb(255 255 255 / 0.16)"
              strokeWidth="1.5"
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.7, delay: 0.25 + i * 0.07, ease: 'easeOut' }}
            />
            {!reduce && (
              <circle r="3" fill="#2CC6D6">
                <animateMotion dur="2.6s" begin={`${1.2 + i * 0.35}s`} repeatCount="indefinite" path={d} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.4 0 0.2 1" />
              </circle>
            )}
          </g>
        ))}
        {[outA, outB].map((d, i) => (
          <motion.path
            key={d}
            d={d}
            fill="none"
            stroke={i === 0 ? 'rgb(217 72 95 / 0.55)' : 'rgb(14 159 126 / 0.6)'}
            strokeWidth="1.5"
            strokeDasharray="4 5"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.05 }}
          />
        ))}

        {/* input chips */}
        {INPUTS.map((inp, i) => {
          const y = TOP + i * ROW - 16;
          return (
            <motion.g key={inp.label} initial={reduce ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.06 }}>
              <rect x="6" y={y} width="156" height="36" rx="10" fill="rgb(255 255 255 / 0.06)" stroke="rgb(255 255 255 / 0.12)" />
              <text x="18" y={y + 22.5} fill="#fff" fontSize="12.5" fontWeight="600">{inp.label}</text>
              <text x="152" y={y + 22.5} fill="#94A3B8" fontSize="10.5" textAnchor="end">{inp.unit}</text>
            </motion.g>
          );
        })}

        {/* model node */}
        <motion.g initial={reduce ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.75, type: 'spring', stiffness: 260, damping: 22 }} style={{ transformOrigin: `${CENTER.x}px ${CENTER.y}px` }}>
          <circle cx={CENTER.x} cy={CENTER.y} r="62" fill="none" stroke="rgb(44 198 214 / 0.18)" />
          {!reduce && (
            <circle cx={CENTER.x} cy={CENTER.y} r="52" fill="none" stroke="rgb(44 198 214 / 0.45)">
              <animate attributeName="r" values="52;64;52" dur="3.2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.8;0;0.8" dur="3.2s" repeatCount="indefinite" />
            </circle>
          )}
          <circle cx={CENTER.x} cy={CENTER.y} r="52" fill="#0F2747" stroke="#19B5C7" strokeWidth="1.5" />
          <foreignObject x={CENTER.x - 18} y={CENTER.y - 30} width="36" height="36">
            <LogoMark className="size-9" />
          </foreignObject>
          <text x={CENTER.x} y={CENTER.y + 22} fill="#fff" fontSize="11.5" fontWeight="600" textAnchor="middle">Trained model</text>
        </motion.g>
        <text x={CENTER.x} y={CENTER.y + 84} fill="#94A3B8" fontSize="11" textAnchor="middle">impute, scale, classify</text>
        <text x="522" y={CENTER.y + 100} fill="#94A3B8" fontSize="11" textAnchor="middle">+ probability score</text>

        {/* outputs */}
        {[
          { y: CENTER.y - 64, label: 'Positive', sub: 'class', color: '#D9485F' },
          { y: CENTER.y + 28, label: 'Negative', sub: 'class', color: '#0E9F7E' },
        ].map((o, i) => (
          <motion.g key={o.label} initial={reduce ? false : { opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.1 + i * 0.08 }}>
            <rect x="452" y={o.y} width="140" height="36" rx="10" fill="rgb(255 255 255 / 0.06)" stroke="rgb(255 255 255 / 0.12)" />
            <circle cx="470" cy={o.y + 18} r="4.5" fill={o.color} />
            <text x="484" y={o.y + 22.5} fill="#fff" fontSize="13" fontWeight="600">{o.label}</text>
            <text x="582" y={o.y + 22.5} fill="#94A3B8" fontSize="11" textAnchor="end">{o.sub}</text>
          </motion.g>
        ))}
      </svg>
    </div>
  );
}
