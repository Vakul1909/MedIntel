import { motion } from 'framer-motion';
import { Database, Droplet, FlaskConical, Layers, Microscope, Server } from 'lucide-react';
import { Link } from 'react-router-dom';
import HeroPipeline from '../components/landing/HeroPipeline';
import TeamSection from '../components/landing/TeamSection';
import { Button, Disclaimer, Skeleton } from '../components/ui';
import { selectedMetrics, useReports } from '../hooks/useApi';
import { pct } from '../utils/format';
import { DISEASE_META, PROJECT } from '../utils/project';

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: 0.08 * i, duration: 0.5, ease: [0.22, 1, 0.36, 1] } }),
};

function Metric({ label, value, loading }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="num mt-0.5 text-lg font-bold text-navy-900">{loading ? <Skeleton className="mt-1 h-5 w-14" /> : value}</dd>
    </div>
  );
}

function ModuleCard({ meta, icon: Icon, report, loading, inputs, tone }) {
  const m = selectedMetrics(report);
  return (
    <motion.article
      variants={fadeUp}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-80px' }}
      className="flex flex-col rounded-3xl border border-line bg-white p-7 shadow-soft sm:p-8"
    >
      <div className="flex items-start justify-between">
        <div className={`grid size-12 place-items-center rounded-2xl ${tone}`}>
          <Icon className="size-6" />
        </div>
        <span className="text-sm text-slate-500">{inputs} inputs</span>
      </div>
      <h3 className="mt-6 text-2xl font-bold tracking-tight text-navy-900">{meta.label} prediction</h3>
      <p className="mt-2 leading-relaxed text-slate-600">{meta.blurb}</p>
      <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-5">
        <Metric label="Model" value={<span className="text-sm leading-tight">{report?.selected_model ?? '—'}</span>} loading={loading} />
        <Metric label="Test accuracy" value={pct(m?.test.accuracy)} loading={loading} />
        <Metric label="ROC-AUC" value={m ? m.test.roc_auc.toFixed(3) : '—'} loading={loading} />
      </dl>
      <div className="mt-7 flex flex-wrap gap-2">
        <Button to={meta.path} variant="dark">
          Try {meta.label.toLowerCase()} prediction
        </Button>
      </div>
      <p className="mt-4 text-xs text-slate-500">Classifies input as {meta.positive.toLowerCase()} or {meta.negative.toLowerCase()}, with a probability score.</p>
    </motion.article>
  );
}

const STEPS = [
  { title: 'Enter clinical values', text: 'Fill in the measurements for the module you choose. The form checks units and valid ranges as you type.' },
  { title: 'Express validates and forwards', text: 'The Node.js API checks the request, applies rate limits and passes the values to the ML service.' },
  { title: 'The trained model classifies', text: 'The Flask service runs the saved scikit-learn pipeline and returns a class and its probability.' },
  { title: 'Review and revisit', text: 'The result is shown with your inputs and saved to the prediction history in MongoDB.' },
];

const STACK = [
  { icon: Layers, layer: 'Frontend', items: ['React 19', 'Vite', 'Tailwind CSS', 'Framer Motion', 'React Router', 'React Hook Form', 'Recharts', 'Axios'] },
  { icon: Server, layer: 'Application API', items: ['Node.js', 'Express', 'Axios', 'express-validator', 'Rate limiting', 'Helmet'] },
  { icon: FlaskConical, layer: 'ML service', items: ['Python', 'Flask', 'scikit-learn', 'pandas', 'NumPy', 'Joblib', 'Matplotlib', 'Seaborn'] },
  { icon: Database, layer: 'Database', items: ['MongoDB', 'Mongoose', 'Indexed prediction history'] },
];

export default function Landing() {
  const { data: reports, loading, error } = useReports();

  return (
    <>
      {/* ---------------- Hero ---------------- */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-gradient-to-b from-medblue-50/70 to-transparent" />
        <div className="container-page relative grid items-center gap-12 pt-14 pb-20 lg:grid-cols-[1fr_1.08fr] lg:pt-20 lg:pb-28">
          <div>
            <motion.p variants={fadeUp} initial="hidden" animate="show" custom={0} className="inline-flex items-center gap-2 rounded-full border border-medblue-100 bg-white px-3 py-1.5 text-sm text-medblue-700">
              <span className="size-1.5 rounded-full bg-cyan-500" />
              {PROJECT.tagline}
            </motion.p>
            <motion.h1 variants={fadeUp} initial="hidden" animate="show" custom={1} className="mt-6 text-[42px] leading-[1.05] font-extrabold tracking-[-0.03em] text-navy-900 sm:text-[56px] lg:text-[62px]">
              Smarter Health Insights, Powered by AI.
            </motion.h1>
            <motion.p variants={fadeUp} initial="hidden" animate="show" custom={2} className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
              MedIntel runs two trained machine-learning models. One estimates diabetes risk from eight routine measurements. The other classifies breast-tissue samples as benign or malignant from thirty cell features.
            </motion.p>
            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={3} className="mt-9 flex flex-wrap gap-3">
              <Button to="/dashboard" size="lg">
                Get started
              </Button>
              <Button to="/#how-it-works" variant="secondary" size="lg">
                See how it works
              </Button>
            </motion.div>
            <motion.p variants={fadeUp} initial="hidden" animate="show" custom={4} className="mt-6 text-sm text-slate-500">
              An educational project. Results are preliminary model outputs, not a diagnosis.
            </motion.p>
          </div>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
            <HeroPipeline />
          </motion.div>
        </div>
      </section>

      {/* ---------------- Modules ---------------- */}
      <section id="modules" className="scroll-mt-20 bg-mist py-20 sm:py-24">
        <div className="container-page">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">Two prediction modules</h2>
            <p className="mt-3 text-[17px] leading-relaxed text-slate-500">
              Each module uses a model trained on a public research dataset. The figures below are read live from the saved evaluation reports.
            </p>
          </div>
          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <ModuleCard meta={DISEASE_META.diabetes} icon={Droplet} report={reports?.diabetes} loading={loading} inputs={8} tone="bg-medblue-50 text-medblue-600" />
            <ModuleCard meta={DISEASE_META.cancer} icon={Microscope} report={reports?.cancer} loading={loading} inputs={30} tone="bg-cyan-50 text-cyan-600" />
          </div>
          {error && <p className="mt-4 text-sm text-slate-500">Live metrics are unavailable right now because the backend could not be reached.</p>}
        </div>
      </section>

      {/* ---------------- How it works ---------------- */}
      <section id="how-it-works" className="scroll-mt-20 py-20 sm:py-24">
        <div className="container-page">
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">How it works</h2>
          <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-slate-500">
            Three services work together. The browser only ever talks to the Express API; model inference stays inside the Python service.
          </p>
          <ol className="relative mt-12 grid gap-8 md:grid-cols-4 md:gap-6">
            <div aria-hidden className="absolute top-5 right-[12%] left-[12%] hidden h-px bg-line md:block" />
            {STEPS.map((s, i) => (
              <motion.li key={s.title} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} custom={i} className="relative">
                <span className="num relative grid size-10 place-items-center rounded-full border border-line bg-white text-sm font-bold text-medblue-600 shadow-soft">
                  {i + 1}
                </span>
                <h3 className="mt-5 font-bold text-navy-900">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-500">{s.text}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------- Machine learning overview ---------------- */}
      <section className="bg-navy-900 py-20 text-white sm:py-24">
        <div className="container-page grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">The machine learning behind it</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-slate-300">
              Both models were trained with a stratified 80/20 split and a fixed random seed. Candidate algorithms were compared with 5-fold cross-validation on the training data only. The held-out test set was used once, to report the numbers you see here.
            </p>
            <ul className="mt-7 space-y-3 text-[15px] text-slate-300">
              <li className="flex gap-3"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-cyan-400" />Diabetes: Logistic Regression and Random Forest on the Pima Indians Diabetes Dataset.</li>
              <li className="flex gap-3"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-cyan-400" />Breast cancer: Logistic Regression, Random Forest and SVM on the Wisconsin Diagnostic dataset.</li>
              <li className="flex gap-3"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-cyan-400" />Imputation and scaling sit inside each saved pipeline, so no test data leaks into training.</li>
            </ul>
            <div className="mt-8">
              <Button to="/models" variant="light">View full evaluation</Button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.03]">
            <table className="w-full min-w-[460px] text-left text-sm">
              <caption className="px-5 pt-5 pb-1 text-left text-sm text-slate-400">Held-out test-set results for every algorithm trained</caption>
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="px-5 py-3 font-medium">Algorithm</th>
                  <th className="px-3 py-3 font-medium">Accuracy</th>
                  <th className="px-3 py-3 font-medium">Recall</th>
                  <th className="px-3 py-3 font-medium">F1</th>
                  <th className="px-5 py-3 font-medium">ROC-AUC</th>
                </tr>
              </thead>
              {['diabetes', 'cancer'].map((d) => (
                <tbody key={d} className="border-b border-white/10 last:border-0">
                  <tr>
                    <th colSpan={5} className="px-5 pt-4 pb-1 text-xs font-semibold text-cyan-300">{DISEASE_META[d].label}</th>
                  </tr>
                  {loading &&
                    [0, 1].map((i) => (
                      <tr key={i}><td colSpan={5} className="px-5 py-2.5"><div className="h-4 w-full animate-pulse rounded bg-white/10" /></td></tr>
                    ))}
                  {reports?.[d]?.models.map((m) => (
                    <tr key={m.name} className="num">
                      <td className="px-5 py-2.5 font-medium">
                        {m.name}
                        {m.name === reports[d].selected_model && <span className="ml-2 rounded-md bg-cyan-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-cyan-300">deployed</span>}
                      </td>
                      <td className="px-3 py-2.5 text-slate-300">{pct(m.test.accuracy)}</td>
                      <td className="px-3 py-2.5 text-slate-300">{pct(m.test.recall)}</td>
                      <td className="px-3 py-2.5 text-slate-300">{m.test.f1.toFixed(3)}</td>
                      <td className="px-5 py-2.5 text-slate-300">{m.test.roc_auc.toFixed(3)}</td>
                    </tr>
                  ))}
                  {error && (
                    <tr><td colSpan={5} className="px-5 py-3 text-slate-400">Metrics unavailable (backend offline).</td></tr>
                  )}
                </tbody>
              ))}
            </table>
          </div>
        </div>
      </section>

      {/* ---------------- Technology ---------------- */}
      <section id="technology" className="scroll-mt-20 py-20 sm:py-24">
        <div className="container-page">
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">Technology stack</h2>
          <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-slate-500">
            A MERN application with a separate Python microservice for inference.
          </p>
          <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {STACK.map(({ icon: Icon, layer, items }) => (
              <div key={layer} className="flex gap-4 border-t border-line pt-6">
                <Icon className="mt-0.5 size-5 shrink-0 text-medblue-500" />
                <div>
                  <h3 className="font-bold text-navy-900">{layer}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-slate-500">{items.join(', ')}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="bg-mist">
        <TeamSection />
      </div>

      {/* ---------------- Closing ---------------- */}
      <section className="py-20 sm:py-24">
        <div className="container-page">
          <div className="grid-dots relative overflow-hidden rounded-[28px] bg-navy-900 px-7 py-12 text-white sm:px-12">
            <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-20 size-96 rounded-full opacity-40 blur-3xl" style={{ background: 'radial-gradient(circle, #19B5C7, transparent 65%)' }} />
            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-3xl font-bold tracking-tight sm:text-4xl">{PROJECT.tagline}</p>
                <p className="mt-3 max-w-xl text-slate-300">Run a prediction in under a minute. Every result is saved to the prediction history.</p>
              </div>
              <Button to="/dashboard" variant="light" size="lg">
                Open the dashboard
              </Button>
            </div>
          </div>
          <Disclaimer className="mt-8" />
          <p className="mt-4 text-center text-sm text-slate-500">
            Read more <Link to="/about" className="font-semibold text-medblue-600 hover:underline">about the project</Link> or our{' '}
            <Link to="/privacy" className="font-semibold text-medblue-600 hover:underline">privacy notes</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
