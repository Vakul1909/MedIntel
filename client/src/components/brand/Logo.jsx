import { cx } from '../../utils/format';

/**
 * MedIntel mark: a medical cross drawn as an outline, with a small neural network
 * (four nodes, five synapses) inside it.
 */
export function LogoMark({ className = 'size-9', dark = false }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="13" fill={dark ? '#ffffff' : '#0A1A33'} />
      <path
        d="M19.5 10.5h9v9h9v9h-9v9h-9v-9h-9v-9h9z"
        fill="none"
        stroke="#19B5C7"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <g stroke={dark ? '#0A1A33' : '#ffffff'} strokeWidth="1.5" opacity="0.8" fill="none">
        <path d="M24 17.5 17 24l7 6.5L31 24z" />
        <path d="M17 24h14" />
      </g>
      <g fill={dark ? '#0A1A33' : '#ffffff'}>
        <circle cx="24" cy="17.5" r="2.3" />
        <circle cx="17" cy="24" r="2.3" />
        <circle cx="31" cy="24" r="2.3" />
        <circle cx="24" cy="30.5" r="2.3" />
      </g>
      <circle cx="24" cy="24" r="1.6" fill="#19B5C7" />
    </svg>
  );
}

export default function Logo({ className, light = false, size = 'md' }) {
  const text = size === 'lg' ? 'text-2xl' : 'text-lg';
  const mark = size === 'lg' ? 'size-11' : 'size-9';
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <LogoMark className={mark} dark={light} />
      <span className={cx('font-bold tracking-tight', text, light ? 'text-white' : 'text-navy-900')}>MedIntel</span>
    </span>
  );
}
