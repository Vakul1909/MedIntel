import { motion } from 'framer-motion';
import { Database, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { ALGO_COLORS, AXIS, ChartTooltip, GRID, Legend } from '../components/charts/chartKit';
import { Button, Card, Counter, EmptyState, Page, PageHeader, Skeleton } from '../components/ui';
import { selectedMetrics, useReports } from '../hooks/useApi';
import { cx, errorMessage, fmtDateTime, pct } from '../utils/format';

const METRICS = [
  { key: 'accuracy', label: 'Accuracy', hint: 'Share of all test samples classified correctly.' },
  { key: 'precision', label: 'Precision', hint: 'Of the samples predicted positive, the share that really were positive.' },
  { key: 'recall', label: 'Recall', hint: 'Of the truly positive samples, the share the model found (sensitivity).' },
  { key: 'f1', label: 'F1-score', hint: 'Harmonic mean of precision and recall.' },
  { key: 'roc_auc', label: 'ROC-AUC', hint: 'Probability the model ranks a random positive above a random negative.' },
];

function MetricCard({ m, value, i }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
      <Card className="h-full p-5">
        <p className="text-sm font-medium text-slate-500">{m.label}</p>
        <p className="mt-1.5 text-[30px] leading-tight font-bold tracking-tight text-navy-900">
          {m.key === 'roc_auc' ? <Counter value={value} decimals={3} /> : <Counter value={value * 100} decimals={1} suffix="%" />}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">{m.hint}</p>
      </Card>
    </motion.div>
  );
}

function ConfusionMatrix({ model, labels }) {
  const [[tn, fp], [fn, tp]] = model.confusion_matrix;
  const max = Math.max(tn, fp, fn, tp);
  const cells = [
    { v: tn, name: 'True negative', correct: true },
    { v: fp, name: 'False positive', correct: false },
    { v: fn, name: 'False negative', correct: false },
    { v: tp, name: 'True positive', correct: true },
  ];
  return (
    <figure>
      <figcaption className="mb-3 flex items-center gap-2 text-sm font-semibold text-navy-900">
        <span className="size-2.5 rounded-[3px]" style={{ background: ALGO_COLORS[model.name] }} />
        {model.name}
      </figcaption>
      <div className="grid grid-cols-[auto_1fr_1fr] gap-1 text-xs">
        <span />
        <span className="pb-1 text-center text-slate-500">Predicted {labels[0]}</span>
        <span className="pb-1 text-center text-slate-500">Predicted {labels[1]}</span>
        {[0, 1].map((row) => (
          <div key={row} className="contents">
            <span className="flex items-center pr-2 text-right text-slate-500">Actual {labels[row]}</span>
            {cells.slice(row * 2, row * 2 + 2).map((c) => {
              const t = c.v / max;
              return (
                <div
                  key={c.name}
                  title={`${c.name}: ${c.v}`}
                  className="flex aspect-[1.5] flex-col items-center justify-center rounded-lg"
                  style={{ background: `rgb(30 111 217 / ${0.06 + t * 0.84})`, color: t > 0.5 ? '#fff' : '#0A1A33' }}
                >
                  <span className="num text-xl font-bold">{c.v}</span>
                  <span className={cx('text-[10px]', t > 0.5 ? 'text-white/80' : 'text-slate-500')}>{c.name}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </figure>
  );
}
function DiseaseReport({ report }) {
  const deployed = selectedMetrics(report);
  const labels = [report.labels['0'], report.labels['1']];
  const algos = report.models.map((m) => m.name);
  const legend = algos.map((a) => ({ label: a, color: ALGO_COLORS[a] }));
  const comparison = METRICS.map((m) => ({ metric: m.label, ...Object.fromEntries(report.models.map((x) => [x.name, x.test[m.key]])) }));
  const importance = report.feature_importance.values.slice(0, 10).map((v) => ({ ...v, importance: v.importance }));
  return (
    <div className="space-y-5">
      <Card className="p-6 sm:p-7">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]"> 
          <div>
            <p className="flex items-center gap-2 text-sm text-slate-500"><Database className="size-4" />Dataset</p>
            <p className="mt-1 text-lg font-bold text-navy-900">{report.dataset.name}</p>
            <p className="mt-1 text-sm text-slate-500">{report.dataset.source}</p>
            <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
              <div><dt className="text-slate-500">Samples</dt><dd className="num font-semibold text-navy-900">{report.dataset.samples}</dd></div>
              <div><dt className="text-slate-500">Train / test</dt><dd className="num font-semibold text-navy-900">{report.split.train_samples} / {report.split.test_samples}</dd></div>
              <div><dt className="text-slate-500">Features</dt><dd className="num font-semibold text-navy-900">{report.dataset.features}</dd></div>
            </dl>
            <p className="mt-4 text-sm text-slate-500">
              Class balance: {Object.entries(report.eda.class_distribution).map(([k, v]) => `${k} ${v}`).join(', ')}
            </p>
          </div>
          <div className="rounded-2xl bg-mist p-5">
            <p className="text-sm text-slate-500">Deployed model</p>
            <p className="mt-1 text-lg font-bold text-navy-900">{report.selected_model}</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{report.selection_reason}</p>
            <p className="mt-3 text-xs text-slate-500">Report generated {fmtDateTime(report.generated_at)} with scikit-learn {report.sklearn_version}.</p>
          </div>
        </div>
      </Card>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-600">Test-set performance of the deployed {report.selected_model} model</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {METRICS.map((m, i) => <MetricCard key={m.key} m={m} value={deployed.test[m.key]} i={i} />)}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-navy-900">Algorithm comparison</h3>
              <p className="text-sm text-slate-500">Held-out test set</p>
            </div>
            <Legend items={legend} />
          </div>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparison} barCategoryGap="22%" barGap={2} margin={{ left: 0, right: 4, top: 6 }}>
                <CartesianGrid {...GRID} />
                <XAxis dataKey="metric" {...AXIS} />
                <YAxis {...AXIS} domain={[0, 1]} tickFormatter={(v) => `${Math.round(v * 100)}%`} width={46} />
                <Tooltip cursor={{ fill: 'rgb(30 111 217 / 0.06)' }} content={<ChartTooltip valueFormatter={(v) => v.toFixed(3)} />} />
                {algos.map((a) => (
                  <Bar key={a} dataKey={a} name={a} fill={ALGO_COLORS[a]} radius={[4, 4, 0, 0]} animationDuration={700} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-navy-900">ROC curves</h3>
              <p className="text-sm text-slate-500">True vs false positive rate at every threshold</p>
            </div>
            <Legend items={report.models.map((m) => ({ label: `${m.name} (AUC ${m.test.roc_auc.toFixed(3)})`, color: ALGO_COLORS[m.name] }))} />
          </div>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart margin={{ left: 0, right: 12, top: 6, bottom: 10 }}>
                <CartesianGrid {...GRID} vertical />
                <XAxis type="number" dataKey="fpr" domain={[0, 1]} {...AXIS} ticks={[0, 0.25, 0.5, 0.75, 1]} label={{ value: 'False positive rate', position: 'insideBottom', offset: -2, fontSize: 11, fill: '#64748B' }} height={36} />
                <YAxis type="number" domain={[0, 1]} {...AXIS} ticks={[0, 0.25, 0.5, 0.75, 1]} width={46} />
                <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke="#94A3B8" strokeDasharray="4 4" />
                <Tooltip content={<ChartTooltip labelFormatter={(v) => `FPR ${Number(v).toFixed(3)}`} valueFormatter={(v) => `TPR ${Number(v).toFixed(3)}`} />} />
                {report.models.map((m) => (
                  <Line key={m.name} data={m.roc_curve} dataKey="tpr" name={m.name} type="stepAfter" stroke={ALGO_COLORS[m.name]} strokeWidth={2} dot={false} animationDuration={900} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <h3 className="font-bold text-navy-900">Confusion matrices</h3>
        <p className="text-sm text-slate-500">Counts on the {report.split.test_samples} held-out test samples. Darker cells hold more samples.</p>
        <div className={cx('mt-5 grid gap-8', report.models.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2')}>
          {report.models.map((m) => <ConfusionMatrix key={m.name} model={m} labels={labels} />)}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card className="overflow-hidden">
          <div className="px-5 pt-5 sm:px-6">
            <h3 className="font-bold text-navy-900">All metrics</h3>
            <p className="text-sm text-slate-500">Test set, with 5-fold cross-validation (training set) for comparison</p>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-y border-line bg-mist/60 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Algorithm</th>
                  {METRICS.map((m) => <th key={m.key} className="px-2 py-2.5 font-medium">{m.label}</th>)}
                </tr>
              </thead>
              <tbody className="num divide-y divide-line">
                {report.models.map((m) => (
                  <tr key={m.name}>
                    <th scope="row" className="px-5 py-3 font-semibold text-navy-900">
                      {m.name}
                      <span className="block text-xs font-normal text-slate-500">CV ROC-AUC {m.cv.roc_auc.mean.toFixed(3)} ± {m.cv.roc_auc.std.toFixed(3)}</span>
                    </th>
                    {METRICS.map((x) => (
                      <td key={x.key} className={cx('px-2 py-3', m.name === report.selected_model ? 'font-semibold text-navy-900' : 'text-slate-600')}>
                        {x.key === 'roc_auc' || x.key === 'f1' ? m.test[x.key].toFixed(3) : pct(m.test[x.key])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h3 className="font-bold text-navy-900">Most influential features</h3>
          <p className="text-sm text-slate-500">Random Forest impurity importance, top {importance.length}</p>
          <div className="mt-4" style={{ height: importance.length * 26 + 20 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={importance} layout="vertical" margin={{ left: 0, right: 44 }} barCategoryGap="22%">
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="feature" {...AXIS} width={170} tick={{ fontSize: 11.5, fill: '#475569' }} interval={0} />
                <Tooltip cursor={{ fill: 'rgb(30 111 217 / 0.06)' }} content={<ChartTooltip valueFormatter={(v) => v.toFixed(3)} />} />
                <Bar dataKey="importance" name="Importance" fill="#1E6FD9" radius={[0, 4, 4, 0]} isAnimationActive={false} label={{ position: 'right', fontSize: 11, fill: '#475569', formatter: (v) => v.toFixed(3) }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <h3 className="font-bold text-navy-900">Preprocessing and method</h3>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600">
          {report.preprocessing.map((p) => (
            <li key={p} className="flex gap-3"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-medblue-500" />{p}</li>
          ))}
          <li className="flex gap-3"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-medblue-500" />Model selection: {report.cv.folds}-fold {report.cv.strategy}.</li>
        </ul>
        {report.eda.zero_values_treated_as_missing && (
          <p className="mt-4 rounded-xl bg-mist p-4 text-sm text-slate-600">
            Zero readings replaced as missing:{' '}
            {Object.entries(report.eda.zero_values_treated_as_missing).map(([k, v]) => `${k} ${v}`).join(', ')}.
          </p>
        )}
      </Card>
    </div>
  );
}

export default function ModelPerformance() {
  const [tab, setTab] = useState('diabetes');
  const { data, loading, error, reload } = useReports();
  const tabs = [
    { key: 'diabetes', label: 'Diabetes' },
    { key: 'cancer', label: 'Breast cancer' },
  ];
  return (
    <Page>
      <PageHeader
        title="Model performance"
        text="Every figure on this page is read from the evaluation reports written by the training scripts. Test-set numbers come from data the models never saw during training or model selection."
      />
      <div role="tablist" aria-label="Disease" className="mb-6 inline-flex rounded-xl border border-line bg-white p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cx('relative rounded-lg px-4 py-2 text-sm font-semibold transition-colors', tab === t.key ? 'text-white' : 'text-slate-600 hover:text-navy-900')}
          >
            {tab === t.key && <motion.span layoutId="perf-tab" className="absolute inset-0 rounded-lg bg-navy-900" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
            <span className="relative">{t.label}</span>
          </button>
        ))}
      </div>
      {loading ? (
        <div className="space-y-5"><Skeleton className="h-40 w-full" /><div className="grid gap-4 sm:grid-cols-5">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32" />)}</div><Skeleton className="h-72 w-full" /></div>
      ) : error ? (
        <Card><EmptyState icon={RefreshCw} title="Evaluation reports are unavailable" text={errorMessage(error)} action={<Button size="sm" variant="secondary" onClick={reload}>Try again</Button>} /></Card>
      ) : (
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          <DiseaseReport report={data[tab]} />
        </motion.div>
      )}
    </Page>
  );
}
