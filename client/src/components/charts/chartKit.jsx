/**
 * Chart colours (validated with the dataviz palette validator: CVD ΔE ≥ 15 for all pairs).
 * Colour follows the entity, never its rank.
 */
export const SERIES = {
  diabetes: '#1E6FD9',
  cancer: '#19B5C7',
};
export const ALGO_COLORS = {
  'Logistic Regression': '#1E6FD9',
  'Random Forest': '#19B5C7',
  'Support Vector Machine': '#E0912F',
};
export const OUTCOME_COLORS = { Positive: '#D9485F', Malignant: '#D9485F', Negative: '#0E9F7E', Benign: '#0E9F7E' };

export const AXIS = { stroke: '#94A3B8', fontSize: 12, tickLine: false, axisLine: false };
export const GRID = { stroke: '#E3E9F1', strokeDasharray: '0', vertical: false };

export function ChartTooltip({ active, payload, label, labelFormatter, valueFormatter = (v) => v }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 text-xs shadow-lift">
      {label != null && <p className="mb-1.5 font-semibold text-navy-900">{labelFormatter ? labelFormatter(label) : label}</p>}
      <ul className="space-y-1">
        {payload.map((p) => (
          <li key={p.dataKey ?? p.name} className="flex items-center gap-2 text-slate-600">
            <span className="size-2 rounded-full" style={{ background: p.color || p.payload?.fill }} />
            <span className="flex-1">{p.name}</span>
            <span className="num pl-3 font-semibold text-navy-900">{valueFormatter(p.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Legend({ items }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px]" style={{ background: i.color }} />
          {i.label}
        </li>
      ))}
    </ul>
  );
}
