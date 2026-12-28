import { motion } from 'framer-motion';
import { ArrowLeft, CalendarClock, Cpu, FileSearch, History, LayoutDashboard, Printer, RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useLocation, useParams } from 'react-router-dom';
import ProbabilityGauge from '../components/prediction/ProbabilityGauge';
import { Button, Card, Disclaimer, EmptyState, Page, Skeleton } from '../components/ui';
import { useAsync, useModelInfo } from '../hooks/useApi';
import { predictionApi } from '../services/api';
import { cx, errorMessage, fmtDateTime, fmtNumber, isPositiveOutcome, pct } from '../utils/format';
import { DISEASE_META } from '../utils/project';

function explanation(p, meta) {
  const prob = pct(p.positiveProbability);
  if (isPositiveOutcome(p.prediction)) {
    return `The model estimated a ${prob} probability for the ${meta.positive.toLowerCase()} class, which is above its 50% decision threshold, so it classified this input as ${p.prediction.toLowerCase()}.`;
  }
  return `The model estimated a ${prob} probability for the ${meta.positive.toLowerCase()} class, which is below its 50% decision threshold, so it classified this input as ${p.prediction.toLowerCase()}.`;
}

export function InputSummary({ prediction, model }) {
  const features = model?.features ?? Object.keys(prediction.inputs || {});
  const spec = model?.input_spec ?? {};
  const groups = model?.groups;
  const rows = (fs) =>
    fs.map((f) => (
      <div key={f} className="flex items-baseline justify-between gap-3 border-b border-line py-2.5 text-sm last:border-0">
        <dt className="text-slate-500">{spec[f]?.label ?? f}</dt>
        <dd className="num text-right font-semibold text-navy-900">
          {prediction.inputs[f] == null ? <span className="font-normal text-slate-400">Not provided (imputed)</span> : fmtNumber(prediction.inputs[f])}
          {prediction.inputs[f] != null && spec[f]?.unit && !spec[f].unit.includes('ratio') && <span className="ml-1 text-xs font-normal text-slate-500">{spec[f].unit}</span>}
        </dd>
      </div>
    ));
  if (groups) {
    return (
      <div className="grid gap-x-8 md:grid-cols-3">
        {Object.entries(groups).map(([k, title]) => (
          <div key={k}>
            <p className="pt-2 pb-1 text-xs font-semibold text-medblue-600">{title}</p>
            <dl>{rows(features.filter((f) => spec[f]?.group === k))}</dl>
          </div>
        ))}
      </div>
    );
  }
  return <dl className="grid gap-x-10 sm:grid-cols-2">{rows(features)}</dl>;
}

export default function Result() {
  const { id } = useParams();
  const { state } = useLocation();
  const initial = state?.prediction?.id === id ? state.prediction : null;
  const { data, loading, error } = useAsync(() => (initial ? Promise.resolve(initial) : predictionApi.get(id)), [id]);
  const { data: info } = useModelInfo();

  if (loading) {
    return (
      <Page className="space-y-5">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-72 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </Page>
    );
  }
  if (error || !data) {
    return (
      <Card>
        <EmptyState
          icon={FileSearch}
          title="Prediction not found"
          text={error?.response?.status === 404 ? 'This prediction does not exist. It may have been deleted.' : errorMessage(error)}
          action={<Button to="/history" size="sm">Go to history</Button>}
        />
      </Card>
    );
  }

  const p = data;
  const meta = DISEASE_META[p.disease];
  const positive = isPositiveOutcome(p.prediction);
  const model = info?.models?.[p.disease];
  const Icon = positive ? ShieldAlert : ShieldCheck;

  return (
    <Page>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button to="/history" variant="ghost" size="sm"><ArrowLeft className="size-4" />All predictions</Button>
        <Button variant="secondary" size="sm" onClick={() => window.print()}><Printer className="size-4" />Print</Button>
      </div>

      <Card className="overflow-hidden rounded-3xl">
        <div className="grid lg:grid-cols-[1.25fr_1fr]">
          <div className="p-6 sm:p-9">
            <p className="text-sm font-semibold text-medblue-600">{meta.label} prediction</p>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.4 }}
              className="mt-4 flex items-center gap-4"
            >
              <span className={cx('grid size-14 shrink-0 place-items-center rounded-2xl', positive ? 'bg-risk-50 text-risk-500' : 'bg-safe-50 text-safe-500')}>
                <Icon className="size-7" />
              </span>
              <div>
                <p className="text-sm text-slate-500">Model classification</p>
                <p className={cx('text-[34px] leading-tight font-extrabold tracking-tight sm:text-[40px]', positive ? 'text-risk-600' : 'text-safe-600')}>{p.prediction}</p>
              </div>
            </motion.div>
            <p className="mt-5 max-w-xl leading-relaxed text-slate-600">{explanation(p, meta)}</p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-500">
              This is a statistical classification of the values entered, not a diagnosis. It says nothing definitive about whether a person has or does not have {meta.label.toLowerCase()}.
            </p>
            <dl className="mt-7 grid gap-4 border-t border-line pt-6 text-sm sm:grid-cols-3">
              <div>
                <dt className="flex items-center gap-1.5 text-slate-500"><CalendarClock className="size-3.5" />Date and time</dt>
                <dd className="mt-1 font-semibold text-navy-900">{fmtDateTime(p.createdAt)}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-slate-500"><Cpu className="size-3.5" />Model</dt>
                <dd className="mt-1 font-semibold text-navy-900">{p.model?.algorithm} v{p.model?.version}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Confidence in this class</dt>
                <dd className="num mt-1 font-semibold text-navy-900">{pct(p.probability)}</dd>
              </div>
            </dl>
          </div>
          <div className="flex flex-col items-center justify-center gap-4 border-t border-line bg-mist/60 p-6 sm:p-9 lg:border-t-0 lg:border-l">
            {p.positiveProbability != null ? (
              <ProbabilityGauge value={p.positiveProbability} positiveLabel={meta.positive} negativeLabel={meta.negative} />
            ) : (
              <p className="text-sm text-slate-500">This model does not report probabilities.</p>
            )}
            <p className="max-w-xs text-center text-xs leading-relaxed text-slate-500">
              The marker shows the model's estimated probability of the {meta.positive.toLowerCase()} class. Values past the 50% line are classified as {meta.positive.toLowerCase()}.
            </p>
          </div>
        </div>
      </Card>

      <Disclaimer className="mt-5" />

      <Card className="mt-5 p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold text-navy-900">Submitted inputs</h2>
          <p className="text-sm text-slate-500">{Object.keys(p.inputs || {}).length} values sent to the model</p>
        </div>
        <div className="mt-4">
          <InputSummary prediction={p} model={model} />
        </div>
      </Card>

      <div className="mt-6 flex flex-wrap gap-2 print:hidden">
        <Button to="/dashboard" variant="dark"><LayoutDashboard className="size-4" />Return to dashboard</Button>
        <Button to="/history" variant="secondary"><History className="size-4" />View prediction history</Button>
        <Button to={meta.path} variant="ghost"><RotateCcw className="size-4" />New {meta.label.toLowerCase()} prediction</Button>
      </div>
    </Page>
  );
}
