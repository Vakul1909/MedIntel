import { AnimatePresence, animate, motion, useInView, useReducedMotion } from 'framer-motion';
import { ChevronDown, CircleHelp, LoaderCircle, ShieldAlert, X } from 'lucide-react';
import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { cx } from '../../utils/format';
import { DISCLAIMER } from '../../utils/project';

/* ---------------- Button ---------------- */
const BTN = {
  primary: 'bg-medblue-500 text-white hover:bg-medblue-600 shadow-[0_6px_18px_-6px_rgb(30_111_217/0.6)]',
  dark: 'bg-navy-900 text-white hover:bg-navy-800',
  secondary: 'bg-white text-navy-900 border border-line hover:border-medblue-200 hover:bg-medblue-50',
  ghost: 'text-navy-700 hover:bg-mist',
  danger: 'bg-risk-500 text-white hover:bg-risk-600',
  light: 'bg-white text-navy-900 hover:bg-cyan-50',
};
const SIZE = { sm: 'h-9 px-3.5 text-sm gap-1.5', md: 'h-11 px-5 text-[15px] gap-2', lg: 'h-13 px-7 text-base gap-2.5' };

export function Button({ as, to, variant = 'primary', size = 'md', loading, className, children, disabled, ...rest }) {
  const classes = cx(
    'inline-flex select-none items-center justify-center rounded-xl font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60',
    BTN[variant],
    SIZE[size],
    className,
  );
  const content = (
    <>
      {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </>
  );
  if (to) {
    return (
      <motion.span whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }} className="inline-flex">
        <Link to={to} className={classes} {...rest}>
          {content}
        </Link>
      </motion.span>
    );
  }
  const Comp = as || motion.button;
  return (
    <Comp
      whileHover={disabled || loading ? undefined : { y: -1 }}
      whileTap={disabled || loading ? undefined : { scale: 0.98 }}
      className={classes}
      disabled={disabled || loading}
      {...rest}
    >
      {content}
    </Comp>
  );
}

/* ---------------- Card ---------------- */
export function Card({ className, children, ...rest }) {
  return (
    <div className={cx('rounded-2xl border border-line bg-white shadow-soft', className)} {...rest}>
      {children}
    </div>
  );
}

/* ---------------- Tooltip ---------------- */
export function Tooltip({ text, children, className }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span
      className={cx('relative inline-flex', className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children || (
        <button type="button" aria-describedby={id} className="rounded-full text-slate-400 hover:text-medblue-500" aria-label="More information">
          <CircleHelp className="size-3.5" />
        </button>
      )}
      <AnimatePresence>
        {open && (
          <motion.span
            id={id}
            role="tooltip"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.12 }}
            className="absolute bottom-full left-1/2 z-50 mb-2 w-60 -translate-x-1/2 rounded-lg bg-navy-900 px-3 py-2 text-xs leading-relaxed font-normal text-white shadow-lift"
          >
            {text}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/* ---------------- Field (number / text input with label, unit, help, error) ---------------- */
export const Field = forwardRef(function Field(
  { label, unit, help, tooltip, error, optional, className, inputClassName, type = 'text', right, ...rest },
  ref,
) {
  const id = useId();
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="flex items-center gap-1.5 text-sm font-semibold text-navy-800">
        {label}
        {optional && <span className="font-normal text-slate-400">(optional)</span>}
        {tooltip && <Tooltip text={tooltip} />}
      </label>
      <div
        className={cx(
          'flex items-center rounded-xl border bg-white transition-colors focus-within:ring-4',
          error ? 'border-risk-500 focus-within:ring-risk-500/15' : 'border-line hover:border-medblue-200 focus-within:border-medblue-500 focus-within:ring-medblue-500/15',
        )}
      >
        <input
          id={id}
          ref={ref}
          type={type}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : help ? `${id}-help` : undefined}
          className={cx('num h-11 w-full min-w-0 rounded-xl bg-transparent px-3.5 text-[15px] text-navy-900 placeholder:text-slate-400 focus:outline-none', inputClassName)}
          {...rest}
        />
        {unit && <span className="shrink-0 pr-3.5 text-xs font-medium text-slate-500">{unit}</span>}
        {right}
      </div>
      <AnimatePresence initial={false} mode="wait">
        {error ? (
          <motion.p key="e" id={`${id}-err`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="text-xs font-medium text-risk-600">
            {error}
          </motion.p>
        ) : help ? (
          <motion.p key="h" id={`${id}-help`} initial={false} className="text-xs leading-relaxed text-slate-500">
            {help}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
});

/* ---------------- Skeleton ---------------- */
export const Skeleton = ({ className }) => <div className={cx('skeleton', className)} aria-hidden />;

/* ---------------- Badge ---------------- */
export function OutcomeBadge({ prediction, className }) {
  const positive = prediction === 'Positive' || prediction === 'Malignant';
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
        positive ? 'bg-risk-50 text-risk-600' : 'bg-safe-50 text-safe-600',
        className,
      )}
    >
      <span className={cx('size-1.5 rounded-full', positive ? 'bg-risk-500' : 'bg-safe-500')} />
      {prediction}
    </span>
  );
}

export function DiseaseTag({ disease }) {
  return (
    <span className={cx('inline-flex rounded-md px-2 py-0.5 text-xs font-semibold', disease === 'cancer' ? 'bg-cyan-50 text-cyan-600' : 'bg-medblue-50 text-medblue-600')}>
      {disease === 'cancer' ? 'Breast Cancer' : 'Diabetes'}
    </span>
  );
}

/* ---------------- Modal ---------------- */
export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-navy-950/45 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className={cx(
              'relative max-h-[88vh] w-full overflow-hidden rounded-t-2xl bg-white shadow-lift sm:rounded-2xl',
              size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-md',
            )}
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="text-base font-bold text-navy-900">{title}</h2>
              <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-mist hover:text-navy-900" aria-label="Close dialog">
                <X className="size-4.5" />
              </button>
            </div>
            <div className="max-h-[62vh] overflow-y-auto px-6 py-5">{children}</div>
            {footer && <div className="flex justify-end gap-2 border-t border-line bg-mist/60 px-6 py-3.5">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Accordion ---------------- */
export function AccordionItem({ title, subtitle, open, onToggle, children, badge }) {
  const id = useId();
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={id}
        className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-mist/70 sm:px-6"
      >
        <div className="flex-1">
          <p className="font-bold text-navy-900">{title}</p>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {badge}
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }} className="text-slate-500">
          <ChevronDown className="size-5" />
        </motion.span>
      </button>
      {/* Content stays mounted when collapsed so form inputs keep their values and validation. */}
      <motion.div
        id={id}
        initial={false}
        animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="overflow-hidden"
        inert={!open}
        aria-hidden={!open}
      >
        <div className="border-t border-line px-5 py-5 sm:px-6">{children}</div>
      </motion.div>
    </div>
  );
}

/* ---------------- Animated counter ---------------- */
export function Counter({ value, decimals = 0, suffix = '', className }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!ref.current) return undefined;
    const fmt = (v) => `${v.toFixed(decimals)}${suffix}`;
    if (reduce) {
      ref.current.textContent = fmt(value);
      return undefined;
    }
    if (!inView) {
      ref.current.textContent = fmt(0);
      return undefined;
    }
    const controls = animate(0, value, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = fmt(v);
      },
    });
    return () => controls.stop();
  }, [value, decimals, suffix, inView, reduce]);
  return <span ref={ref} className={cx('num', className)} />;
}

/* ---------------- Page wrapper (layouts animate route changes) ---------------- */
export function Page({ children, className }) {
  return <div className={className}>{children}</div>;
}

/* ---------------- Disclaimer ---------------- */
export function Disclaimer({ compact = false, className }) {
  return (
    <div className={cx('flex gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 text-amber-900', compact ? 'p-3.5 text-xs' : 'p-4 text-sm sm:p-5', className)} role="note">
      <ShieldAlert className={cx('shrink-0 text-amber-600', compact ? 'size-4' : 'size-5')} aria-hidden />
      <p className="leading-relaxed">
        <strong className="font-semibold">Medical disclaimer. </strong>
        {DISCLAIMER}
      </p>
    </div>
  );
}

/* ---------------- Empty / error state ---------------- */
export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-medblue-50 text-medblue-500">
          <Icon className="size-6" />
        </div>
      )}
      <p className="font-bold text-navy-900">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, text, actions }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-[28px]">{title}</h1>
        {text && <p className="mt-1.5 max-w-2xl text-[15px] text-slate-500">{text}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
