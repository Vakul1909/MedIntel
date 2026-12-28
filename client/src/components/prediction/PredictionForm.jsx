import { FlaskConical, RefreshCw, RotateCcw, Send } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
import { useModelInfo } from '../../hooks/useApi';
import { predictionApi } from '../../services/api';
import { errorDetails, errorMessage } from '../../utils/format';
import { AccordionItem, Button, Card, Disclaimer, EmptyState, Field, Skeleton } from '../ui';
import FormError from '../ui/FormError';
import ProcessingOverlay from './ProcessingOverlay';

const MIN_PROCESSING_MS = 650; // keeps the processing state readable on very fast responses

function decimalsOf(step) {
  if (typeof step !== 'number') return null;
  const s = String(step);
  return s.includes('.') ? s.split('.')[1].length : 0;
}

function rulesFor(spec) {
  const label = spec.label;
  return {
    required: spec.required ? `${label} is required.` : false,
    validate: (raw) => {
      if (raw === '' || raw == null) return spec.required ? `${label} is required.` : true;
      const v = Number(raw);
      if (!Number.isFinite(v)) return `${label} must be a number.`;
      if (spec.integer && !Number.isInteger(v)) return `${label} must be a whole number.`;
      if (spec.min != null && v < spec.min) return `Must be at least ${spec.min}.`;
      if (spec.max != null && v > spec.max) return `Must be at most ${spec.max}.`;
      return true;
    },
  };
}

function placeholderFor(spec) {
  if (spec.typical) {
    const d = Math.max(decimalsOf(spec.step) ?? 3, spec.typical[0] < 1 ? 4 : 2);
    const mid = (spec.typical[0] + spec.typical[1]) / 2;
    return `e.g. ${Number(mid.toFixed(d))}`;
  }
  return spec.placeholder || `${spec.min}–${spec.max}`;
}

function InputGrid({ features, spec, register, errors, cols = 'sm:grid-cols-2' }) {
  return (
    <div className={`grid gap-x-5 gap-y-5 ${cols}`}>
      {features.map((f) => {
        const s = spec[f];
        const tip = [s.description, s.typical ? `Typical range in the dataset: ${s.typical[0]} – ${s.typical[1]}.` : null, `Accepted range: ${s.min} – ${s.max}.`]
          .filter(Boolean)
          .join(' ');
        return (
          <Field
            key={f}
            label={s.label}
            unit={s.unit}
            type="number"
            inputMode="decimal"
            step={s.step ?? 'any'}
            placeholder={placeholderFor(s)}
            optional={!s.required}
            tooltip={s.typical ? tip : undefined}
            help={s.typical ? undefined : s.description}
            error={errors[f]?.message}
            {...register(f, rulesFor(s))}
          />
        );
      })}
    </div>
  );
}

/**
 * Generic prediction form driven by the model's own metadata (feature order, labels,
 * units and accepted ranges come from the ML service via Express).
 */
export default function PredictionForm({ disease, layout = 'flat' }) {
  const toast = useToast();
  const navigate = useNavigate();
  const { data: info, loading, error, reload } = useModelInfo();
  const model = info?.models?.[disease];
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [openGroups, setOpenGroups] = useState({ mean: true, se: false, worst: false });

  const defaults = useMemo(() => Object.fromEntries((model?.features ?? []).map((f) => [f, ''])), [model]);
  const { register, handleSubmit, reset, setError, watch, formState: { errors } } = useForm({ mode: 'onTouched', values: defaults });
  const values = watch();

  const groups = useMemo(() => {
    if (!model?.groups) return null;
    return Object.entries(model.groups).map(([key, title]) => ({ key, title, features: model.features.filter((f) => model.input_spec[f].group === key) }));
  }, [model]);

  if (loading) {
    return (
      <Card className="p-6">
        <div className="grid gap-5 sm:grid-cols-2">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-16" />)}</div>
      </Card>
    );
  }
  if (error || !model) {
    return (
      <Card>
        <EmptyState
          icon={FlaskConical}
          title="The prediction model is not available"
          text={error ? errorMessage(error) : 'This model could not be loaded by the ML service. Check that the training scripts have been run.'}
          action={<Button size="sm" variant="secondary" onClick={reload}><RefreshCw className="size-4" />Try again</Button>}
        />
      </Card>
    );
  }

  const spec = model.input_spec;

  const fillExample = (ex) => {
    reset(Object.fromEntries(model.features.map((f) => [f, ex.values[f] ?? ''])));
    setServerError('');
    toast.info('Filled with a real sample from the held-out test set.');
  };

  const onInvalid = (errs) => {
    if (groups) {
      const bad = new Set(Object.keys(errs).map((f) => spec[f]?.group));
      setOpenGroups((g) => ({ ...g, ...Object.fromEntries([...bad].map((k) => [k, true])) }));
    }
    toast.error(`Please correct ${Object.keys(errs).length} highlighted field${Object.keys(errs).length > 1 ? 's' : ''}.`);
  };

  const onSubmit = async (form) => {
    setServerError('');
    setBusy(true);
    const started = Date.now();
    // Send the exact feature names expected by the model; blank optional fields become null.
    const features = Object.fromEntries(model.features.map((f) => [f, form[f] === '' || form[f] == null ? null : Number(form[f])]));
    try {
      const result = await predictionApi.predict(disease, features);
      const wait = MIN_PROCESSING_MS - (Date.now() - started);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      toast.success('Prediction complete and saved to the history.');
      navigate(`/results/${result.prediction.id}`, { state: { prediction: result.prediction, probabilities: result.probabilities, fresh: true } });
    } catch (err) {
      const details = errorDetails(err);
      if (details) {
        Object.entries(details).forEach(([k, v]) => spec[k] && setError(k, { message: v }));
        if (groups) onInvalid(details);
      }
      const msg = errorMessage(err, 'The prediction could not be completed.');
      setServerError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  const filled = (fs) => fs.filter((f) => values?.[f] !== '' && values?.[f] != null).length;

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate>
      <ProcessingOverlay open={busy} algorithm={model.algorithm} />
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-600">
          Model: <strong className="font-semibold text-navy-900">{model.algorithm}</strong> (v{model.model_version}). Want to try it quickly? Load a real sample from the test set.
        </p>
        <div className="flex shrink-0 flex-wrap gap-2">
          {model.examples.map((ex) => (
            <Button key={ex.label} type="button" size="sm" variant="secondary" onClick={() => fillExample(ex)} title={ex.label}>
              {ex.label.match(/: (\w+)\)/)?.[1] ?? 'Sample'} sample
            </Button>
          ))}
        </div>
      </div>

      <FormError message={serverError} />
      <div className={serverError ? 'mt-4' : ''} />

      {groups ? (
        <div className="space-y-3">
          {groups.map((g) => (
            <AccordionItem
              key={g.key}
              title={g.title}
              subtitle={`${g.features.length} features`}
              open={openGroups[g.key]}
              onToggle={() => setOpenGroups((o) => ({ ...o, [g.key]: !o[g.key] }))}
              badge={
                <span className={`num rounded-full px-2.5 py-1 text-xs font-semibold ${g.features.some((f) => errors[f]) ? 'bg-risk-50 text-risk-600' : filled(g.features) === g.features.length ? 'bg-safe-50 text-safe-600' : 'bg-mist text-slate-500'}`}>
                  {filled(g.features)}/{g.features.length}
                </span>
              }
            >
              <InputGrid features={g.features} spec={spec} register={register} errors={errors} cols="sm:grid-cols-2 xl:grid-cols-3" />
            </AccordionItem>
          ))}
          {model.unit_note && <p className="px-1 text-xs text-slate-500">{model.unit_note}</p>}
        </div>
      ) : (
        <Card className="p-5 sm:p-7">
          <InputGrid features={model.features} spec={spec} register={register} errors={errors} />
        </Card>
      )}

      <Disclaimer compact className="mt-5" />

      <div className="sticky bottom-0 z-10 -mx-4 mt-5 flex flex-col-reverse gap-2 border-t border-line bg-mist/90 px-4 py-4 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:justify-end sm:border-0 sm:bg-transparent sm:p-0">
        <Button type="button" variant="ghost" onClick={() => { reset(defaults); setServerError(''); }}>
          <RotateCcw className="size-4" />Clear form
        </Button>
        <Button type="submit" loading={busy} size="lg">
          {!busy && <Send className="size-4" />}
          {busy ? 'Running prediction' : 'Run prediction'}
        </Button>
      </div>
      {layout === 'flat' && <span className="sr-only">{model.features.length} inputs</span>}
    </form>
  );
}
