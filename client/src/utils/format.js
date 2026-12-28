export const pct = (v, digits = 1) => (v == null ? '—' : `${(v * 100).toFixed(digits)}%`);

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export const fmtDateTime = (d) =>
  new Date(d).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const fmtNumber = (v) => {
  if (v == null) return 'Not provided';
  if (Number.isInteger(v)) return String(v);
  return Math.abs(v) < 1 ? v.toFixed(4).replace(/0+$/, '').replace(/\.$/, '') : v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
};

/** Positive class = Positive (diabetes) or Malignant (cancer) */
export const isPositiveOutcome = (prediction) => prediction === 'Positive' || prediction === 'Malignant';

export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.error?.message || (err?.request && !err?.response ? 'Cannot reach the MedIntel server. Check that the backend is running.' : null) || fallback;
}

export const errorDetails = (err) => err?.response?.data?.error?.details || null;

export const cx = (...c) => c.filter(Boolean).join(' ');
