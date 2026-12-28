import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Eye, FileSearch, History as HistoryIcon, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, DiseaseTag, EmptyState, Modal, OutcomeBadge, Page, PageHeader, Skeleton } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { useAsync, useModelInfo } from '../hooks/useApi';
import { predictionApi } from '../services/api';
import { cx, errorMessage, fmtDateTime, pct } from '../utils/format';
import { InputSummary } from './Result';

const RESULTS = {
  '': ['Positive', 'Negative', 'Benign', 'Malignant'],
  diabetes: ['Positive', 'Negative'],
  cancer: ['Benign', 'Malignant'],
};
const selectCls = 'h-10 rounded-xl border border-line bg-white px-3 text-sm text-navy-900 hover:border-medblue-200 focus:border-medblue-500 focus:outline-none focus:ring-4 focus:ring-medblue-500/15';

function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function HistoryPage() {
  const toast = useToast();
  const { data: info } = useModelInfo();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ disease: '', result: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busyDelete, setBusyDelete] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const q = useDebounced(search);

  useEffect(() => setPage(1), [q, filters]);

  const params = { page, limit: 10, search: q || undefined, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) };
  const key = JSON.stringify(params);
  const { data, loading, error, reload } = useAsync(() => predictionApi.history(params), [key]);
  const details = useAsync(() => (viewing ? predictionApi.get(viewing) : Promise.resolve(null)), [viewing]);

  const setFilter = (k, v) => setFilters((f) => ({ ...f, [k]: v, ...(k === 'disease' ? { result: '' } : {}) }));
  const active = q || Object.values(filters).some(Boolean);
  const clear = () => {
    setSearch('');
    setFilters({ disease: '', result: '', from: '', to: '' });
  };

  const confirmDelete = async () => {
    setBusyDelete(true);
    try {
      await predictionApi.remove(deleting.id);
      toast.success('Prediction deleted.');
      setDeleting(null);
      if (data?.items.length === 1 && page > 1) setPage((p) => p - 1);
      else reload();
    } catch (err) {
      toast.error(errorMessage(err, 'Could not delete the prediction.'));
    } finally {
      setBusyDelete(false);
    }
  };

  const deleteAll = async () => {
    setBusyDelete(true);
    try {
      const r = await predictionApi.removeAll();
      toast.success(`${r.data.deletedCount} prediction${r.data.deletedCount === 1 ? '' : 's'} deleted.`);
      setConfirmAll(false);
      setPage(1);
      reload();
    } catch (err) {
      toast.error(errorMessage(err, 'Could not delete the predictions.'));
    } finally {
      setBusyDelete(false);
    }
  };

  const pg = data?.pagination;

  return (
    <Page>
      <PageHeader
        title="Prediction history"
        text="Every prediction run in MedIntel, newest first."
        actions={
          <Button variant="secondary" size="sm" onClick={() => setConfirmAll(true)} disabled={!pg?.total || active}>
            <Trash2 className="size-4" />Delete all
          </Button>
        }
      />

      <Card className="mb-4 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Search predictions</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by result, disease or algorithm"
              className="h-10 w-full rounded-xl border border-line pr-3 pl-9 text-sm hover:border-medblue-200 focus:border-medblue-500 focus:outline-none focus:ring-4 focus:ring-medblue-500/15"
              maxLength={60}
            />
          </label>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <select aria-label="Filter by disease" value={filters.disease} onChange={(e) => setFilter('disease', e.target.value)} className={selectCls}>
              <option value="">All diseases</option>
              <option value="diabetes">Diabetes</option>
              <option value="cancer">Breast cancer</option>
            </select>
            <select aria-label="Filter by result" value={filters.result} onChange={(e) => setFilter('result', e.target.value)} className={selectCls}>
              <option value="">All results</option>
              {RESULTS[filters.disease].map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm text-slate-500">
              <span className="shrink-0">From</span>
              <input type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => setFilter('from', e.target.value)} className={cx(selectCls, 'w-full')} />
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-500">
              <span className="shrink-0">To</span>
              <input type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => setFilter('to', e.target.value)} className={cx(selectCls, 'w-full')} />
            </label>
            {active && (
              <Button variant="ghost" size="sm" onClick={clear} className="col-span-2 sm:col-span-1"><X className="size-4" />Clear filters</Button>
            )}
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {error ? (
          <EmptyState icon={RefreshCw} title="Could not load the history" text={errorMessage(error)} action={<Button size="sm" variant="secondary" onClick={reload}>Try again</Button>} />
        ) : loading && !data ? (
          <div className="space-y-3 p-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : data?.items.length === 0 ? (
          active ? (
            <EmptyState icon={FileSearch} title="No predictions match these filters" text="Try a different search term or widen the date range." action={<Button size="sm" variant="secondary" onClick={clear}>Clear filters</Button>} />
          ) : (
            <EmptyState icon={HistoryIcon} title="No predictions yet" text="Saved predictions will appear here." action={<Button to="/predict/diabetes" size="sm">Run a prediction</Button>} />
          )
        ) : (
          <div className={cx('transition-opacity', loading && 'opacity-60')}>
            <table className="w-full text-left text-sm">
              <thead className="hidden border-b border-line bg-mist/60 text-xs text-slate-500 md:table-header-group">
                <tr>
                  <th className="px-5 py-3 font-medium">Date and time</th>
                  <th className="px-3 py-3 font-medium">Disease</th>
                  <th className="px-3 py-3 font-medium">Result</th>
                  <th className="px-3 py-3 font-medium">Probability</th>
                  <th className="px-3 py-3 font-medium">Model</th>
                  <th className="px-5 py-3 text-right font-medium"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <AnimatePresence initial={false}>
                  {data?.items.map((p, i) => (
                    <motion.tr
                      key={p.id}
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: i * 0.025 } }}
                      exit={{ opacity: 0, x: -12 }}
                      className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 px-5 py-4 md:table-row md:p-0"
                    >
                      <td className="col-span-2 text-slate-600 md:px-5 md:py-3.5">{fmtDateTime(p.createdAt)}</td>
                      <td className="md:px-3 md:py-3.5"><DiseaseTag disease={p.disease} /></td>
                      <td className="md:px-3 md:py-3.5"><OutcomeBadge prediction={p.prediction} /></td>
                      <td className="num font-semibold text-navy-800 md:px-3 md:py-3.5">
                        <span className="text-xs font-normal text-slate-500 md:hidden">Confidence </span>{pct(p.probability)}
                      </td>
                      <td className="text-slate-500 md:px-3 md:py-3.5">{p.model?.algorithm}</td>
                      <td className="col-span-2 md:px-5 md:py-3.5">
                        <div className="flex gap-1 md:justify-end">
                          <button type="button" onClick={() => setViewing(p.id)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-medblue-600 hover:bg-medblue-50">
                            <Eye className="size-4" />View
                          </button>
                          <button type="button" onClick={() => setDeleting(p)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-500 hover:bg-risk-50 hover:text-risk-600" aria-label={`Delete ${p.diseaseLabel} prediction from ${fmtDateTime(p.createdAt)}`}>
                            <Trash2 className="size-4" />Delete
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
            {pg && (
              <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3.5 text-sm">
                <p className="text-slate-500">
                  <span className="num">{(pg.page - 1) * pg.limit + 1}–{Math.min(pg.page * pg.limit, pg.total)}</span> of <span className="num">{pg.total}</span>
                </p>
                <div className="flex items-center gap-1">
                  <Button variant="secondary" size="sm" disabled={pg.page <= 1} onClick={() => setPage((x) => x - 1)} aria-label="Previous page"><ChevronLeft className="size-4" /></Button>
                  <span className="num px-2 text-slate-600">Page {pg.page} of {pg.totalPages}</span>
                  <Button variant="secondary" size="sm" disabled={pg.page >= pg.totalPages} onClick={() => setPage((x) => x + 1)} aria-label="Next page"><ChevronRight className="size-4" /></Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title="Prediction details"
        size="lg"
        footer={details.data && <Button to={`/results/${details.data.id}`} size="sm">Open full result</Button>}
      >
        {details.loading ? (
          <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
        ) : details.error ? (
          <p className="text-sm text-risk-600">{errorMessage(details.error)}</p>
        ) : details.data ? (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <DiseaseTag disease={details.data.disease} />
              <OutcomeBadge prediction={details.data.prediction} />
              <span className="num text-sm text-slate-600">Confidence {pct(details.data.probability)}</span>
              <span className="text-sm text-slate-500">{fmtDateTime(details.data.createdAt)}</span>
            </div>
            <InputSummary prediction={details.data} model={info?.models?.[details.data.disease]} />
          </>
        ) : null}
      </Modal>

      <Modal
        open={!!deleting}
        onClose={() => !busyDelete && setDeleting(null)}
        title="Delete this prediction?"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setDeleting(null)} disabled={busyDelete}>Keep it</Button>
            <Button variant="danger" size="sm" onClick={confirmDelete} loading={busyDelete}>Delete prediction</Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-slate-600">
          The {deleting?.diseaseLabel.toLowerCase()} prediction from {deleting && fmtDateTime(deleting.createdAt)} ({deleting?.prediction}) will be removed from the history permanently.
        </p>
      </Modal>
      <Modal
        open={confirmAll}
        onClose={() => !busyDelete && setConfirmAll(false)}
        title="Delete all predictions?"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setConfirmAll(false)} disabled={busyDelete}>Keep them</Button>
            <Button variant="danger" size="sm" onClick={deleteAll} loading={busyDelete}>Delete all predictions</Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-slate-600">All {pg?.total} stored predictions will be removed permanently. The dashboard will reset to zero.</p>
      </Modal>
      <p className="mt-4 text-xs text-slate-500">
        Looking for performance figures? See <Link to="/models" className="font-semibold text-medblue-600 hover:underline">model performance</Link>.
      </p>
    </Page>
  );
}
