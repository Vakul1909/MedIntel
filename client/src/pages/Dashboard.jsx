import { motion } from 'framer-motion';
import { Activity, Droplet, Gauge, History as HistoryIcon, Microscope, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AXIS, ChartTooltip, GRID, Legend, SERIES } from '../components/charts/chartKit';
import { Button, Card, Counter, DiseaseTag, EmptyState, OutcomeBadge, Page, Skeleton } from '../components/ui';
import { useAsync } from '../hooks/useApi';
import { predictionApi } from '../services/api';
import { errorMessage, fmtDate, fmtDateTime, pct } from '../utils/format';

const stagger = { show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function StatCard({ label, value, icon: Icon, tone, loading, sub }) {
  return (
    <motion.div variants={item}>
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <span className={`grid size-9 place-items-center rounded-xl ${tone}`}>
            <Icon className="size-4.5" />
          </span>
        </div>
        {loading ? <Skeleton className="mt-3 h-9 w-16" /> : <Counter value={value} className="mt-2 block text-[34px] leading-tight font-bold tracking-tight text-navy-900" />}
        <p className="mt-1 text-xs text-slate-500">{sub}</p>
      </Card>
    </motion.div>
  );
}

function Shortcut({ to, icon: Icon, title, text, tone }) {
  return (
    <motion.div variants={item} whileHover={{ y: -3 }}>
      <Link to={to} className="group flex h-full items-start gap-4 rounded-2xl border border-line bg-white p-5 shadow-soft transition-shadow hover:shadow-lift">
        <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone}`}>
          <Icon className="size-5" />
        </span>
        <span>
          <span className="block font-bold text-navy-900 group-hover:text-medblue-600">{title}</span>
          <span className="mt-0.5 block text-sm text-slate-500">{text}</span>
        </span>
      </Link>
    </motion.div>
  );
}

export default function Dashboard() {
  const { data, loading, error, reload } = useAsync(() => predictionApi.stats(14), []);
  const totals = data?.totals ?? { total: 0, diabetes: 0, cancer: 0 };
  const hasData = totals.total > 0;
  const distribution = [
    { name: 'Diabetes', value: totals.diabetes, fill: SERIES.diabetes },
    { name: 'Breast cancer', value: totals.cancer, fill: SERIES.cancer },
  ];
  const positives = (data?.outcomes?.Positive ?? 0) + (data?.outcomes?.Malignant ?? 0);

  return (
    <Page>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-navy-900 sm:text-[32px]">
            {greeting()}.
          </h1>
          <p className="mt-1 text-slate-500">Here is a summary of the predictions run in MedIntel.</p>
        </div>
        <div className="flex gap-2">
          <Button to="/predict/diabetes" size="sm" variant="secondary"><Droplet className="size-4" />Diabetes</Button>
          <Button to="/predict/cancer" size="sm"><Microscope className="size-4" />Breast cancer</Button>
        </div>
      </div>

      {error && (
        <Card className="mb-6 flex items-center justify-between gap-4 p-4 text-sm">
          <p className="text-risk-600">{errorMessage(error, 'Could not load the statistics.')}</p>
          <Button size="sm" variant="secondary" onClick={reload}><RefreshCw className="size-4" />Retry</Button>
        </Card>
      )}

      <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total predictions" value={totals.total} icon={Activity} tone="bg-navy-900 text-white" loading={loading} sub={hasData ? `${positives} classified in the positive class` : 'No predictions yet'} />
        <StatCard label="Diabetes predictions" value={totals.diabetes} icon={Droplet} tone="bg-medblue-50 text-medblue-600" loading={loading} sub={hasData ? `${pct(totals.diabetes / totals.total, 0)} of all predictions` : 'Eight-parameter model'} />
        <StatCard label="Breast cancer predictions" value={totals.cancer} icon={Microscope} tone="bg-cyan-50 text-cyan-600" loading={loading} sub={hasData ? `${pct(totals.cancer / totals.total, 0)} of all predictions` : 'Thirty-feature model'} />
      </motion.div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-bold text-navy-900">Prediction activity</h2>
              <p className="text-sm text-slate-500">Predictions per day, last 14 days</p>
            </div>
            <Legend items={[{ label: 'Diabetes', color: SERIES.diabetes }, { label: 'Breast cancer', color: SERIES.cancer }]} />
          </div>
          <div className="mt-5 h-60">
            {loading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.activity ?? []} barCategoryGap="22%" margin={{ left: 0, right: 4, top: 6 }}>
                  <CartesianGrid {...GRID} />
                  <XAxis dataKey="date" {...AXIS} tickFormatter={(d) => new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} interval="preserveStartEnd" minTickGap={18} />
                  <YAxis {...AXIS} allowDecimals={false} width={32} />
                  <Tooltip cursor={{ fill: 'rgb(30 111 217 / 0.06)' }} content={<ChartTooltip labelFormatter={(d) => fmtDate(`${d}T00:00:00`)} />} />
                  <Bar dataKey="diabetes" name="Diabetes" stackId="a" fill={SERIES.diabetes} stroke="#fff" strokeWidth={2} animationDuration={700} />
                  <Bar dataKey="cancer" name="Breast cancer" stackId="a" fill={SERIES.cancer} stroke="#fff" strokeWidth={2} radius={[4, 4, 0, 0]} animationDuration={700} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="font-bold text-navy-900">Disease-wise distribution</h2>
          <p className="text-sm text-slate-500">Share of all predictions</p>
          {loading ? (
            <Skeleton className="mx-auto mt-6 size-44 rounded-full" />
          ) : hasData ? (
            <>
              <div className="relative mx-auto mt-3 h-48 w-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={distribution} dataKey="value" nameKey="name" innerRadius="66%" outerRadius="96%" stroke="#fff" strokeWidth={2} paddingAngle={0} startAngle={90} endAngle={-270} animationDuration={800}>
                      {distribution.map((d) => <Cell key={d.name} fill={d.fill} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                  <div>
                    <p className="num text-2xl font-bold text-navy-900">{totals.total}</p>
                    <p className="text-xs text-slate-500">total</p>
                  </div>
                </div>
              </div>
              <ul className="mt-4 space-y-2 text-sm">
                {distribution.map((d) => (
                  <li key={d.name} className="flex items-center gap-2.5">
                    <span className="size-2.5 rounded-[3px]" style={{ background: d.fill }} />
                    <span className="flex-1 text-slate-600">{d.name}</span>
                    <span className="num font-semibold text-navy-900">{d.value}</span>
                    <span className="num w-12 text-right text-slate-500">{pct(d.value / totals.total, 0)}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <EmptyState icon={Gauge} title="Nothing to chart yet" text="Run your first prediction to see the split between modules." />
          )}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-5 sm:px-6">
            <h2 className="font-bold text-navy-900">Recent predictions</h2>
            <Link to="/history" className="text-sm font-semibold text-medblue-600 hover:underline">View history</Link>
          </div>
          {loading ? (
            <div className="space-y-3 p-6">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : data?.recent?.length ? (
            <ul className="mt-3 divide-y divide-line">
              {data.recent.map((p) => (
                <li key={p.id}>
                  <Link to={`/results/${p.id}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-mist/70 sm:px-6">
                    <DiseaseTag disease={p.disease} />
                    <span className="hidden flex-1 text-sm text-slate-500 sm:block">{fmtDateTime(p.createdAt)}</span>
                    <span className="flex-1 sm:flex-none"><OutcomeBadge prediction={p.prediction} /></span>
                    <span className="num w-14 text-right text-sm font-semibold text-navy-800">{pct(p.probability, 0)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={HistoryIcon}
              title="No predictions yet"
              text="Choose a module to run your first prediction. Results appear here as soon as they are saved."
              action={<Button to="/predict/diabetes" size="sm">Start with diabetes</Button>}
            />
          )}
        </Card>

        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <h2 className="font-bold text-navy-900">About these numbers</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Every count and chart on this page is calculated from the predictions stored in MongoDB. Delete records from the history page and the dashboard updates.
            </p>
          </Card>
          <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-3">
            <Shortcut to="/predict/diabetes" icon={Droplet} title="New diabetes prediction" text="8 clinical parameters" tone="bg-medblue-50 text-medblue-600" />
            <Shortcut to="/predict/cancer" icon={Microscope} title="New breast cancer prediction" text="30 cell-nucleus features" tone="bg-cyan-50 text-cyan-600" />
            <Shortcut to="/models" icon={Gauge} title="Model performance" text="Accuracy, recall, ROC curves" tone="bg-mist text-navy-700" />
          </motion.div>
        </div>
      </div>
    </Page>
  );
}
