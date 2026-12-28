import { motion } from 'framer-motion';
import TeamSection from '../components/landing/TeamSection';
import { Card, Disclaimer, Page } from '../components/ui';
import { PROJECT } from '../utils/project';

export function AdaptiveShell({ children }) {
  return <Page className="container-page py-14 sm:py-20">{children}</Page>;
}

function Section({ title, children }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.35 }}
      className="grid gap-3 border-t border-line py-9 md:grid-cols-[220px_1fr] md:gap-10"
    >
      <h2 className="text-lg font-bold text-navy-900">{title}</h2>
      <div className="max-w-3xl space-y-3 text-[15.5px] leading-relaxed text-slate-600">{children}</div>
    </motion.section>
  );
}

const Bullets = ({ items }) => (
  <ul className="space-y-2">
    {items.map((i) => (
      <li key={i} className="flex gap-3"><span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-medblue-500" />{i}</li>
    ))}
  </ul>
);

const ARCH = [
  { name: 'React client', detail: 'Vite, Tailwind, Framer Motion', port: ':5173' },
  { name: 'Express API', detail: 'Auth, validation, history', port: ':5050' },
  { name: 'Flask ML service', detail: 'scikit-learn inference', port: ':8000' },
];

export default function About() {
  return (
    <AdaptiveShell>
      <div className="max-w-3xl">
        <p className="text-sm font-semibold text-medblue-600">{PROJECT.category}</p>
        <h1 className="mt-2 text-[34px] leading-tight font-extrabold tracking-tight text-navy-900 sm:text-[44px]">{PROJECT.title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-slate-600">
          MedIntel is a full-stack web application that uses machine learning to give preliminary, educational predictions for two conditions: diabetes, and whether a breast mass is benign or malignant. It was built by {PROJECT.team} to show how trained models can be served safely inside a real web product.
        </p>
      </div>

      <div className="mt-10">
        <Section title="Problem statement">
          <p>
            Diabetes and breast cancer are both conditions where early screening matters, yet the data behind screening (blood glucose, BMI, measurements of cell nuclei) is numeric and well suited to statistical learning. Most student ML projects stop at a notebook: the model is never validated honestly, never served behind an API and never used by a person through an interface.
          </p>
          <p>MedIntel asks what it takes to turn two well-known research datasets into a dependable, secure and understandable prediction service.</p>
        </Section>

        <Section title="Objectives">
          <Bullets
            items={[
              'Train and honestly evaluate real classifiers on the Pima Indians Diabetes and Wisconsin Diagnostic Breast Cancer datasets.',
              'Serve the trained pipelines through an independent Flask microservice.',
              'Build a MERN application that stores every prediction in MongoDB with a searchable history and dashboard.',
              'Present results and model evaluation clearly, with the limits of the models stated up front.',
            ]}
          />
        </Section>

        <Section title="Proposed solution">
          <p>
            A user chooses a module and enters clinical values. The React client sends them to the Express API, which validates the payload and forwards it to the Flask service. Flask loads the saved scikit-learn pipeline, returns a class and probability, and Express stores the result in MongoDB before the client shows it.
          </p>
        </Section>

        <Section title="System architecture">
          <div className="flex flex-col items-stretch gap-2 md:flex-row md:items-center">
            {ARCH.map((a, i) => (
              <div key={a.name} className="contents">
                <Card className="flex-1 p-4">
                  <p className="font-bold text-navy-900">{a.name}</p>
                  <p className="text-sm text-slate-500">{a.detail}</p>
                  <p className="num mt-1 text-xs text-slate-400">{a.port}</p>
                </Card>
                {i < ARCH.length - 1 && <span aria-hidden className="self-center text-slate-300">⟷</span>}
              </div>
            ))}
          </div>
          <p>
            Express connects to MongoDB (the predictions collection). The browser never calls Flask: Flask only accepts requests carrying a shared internal key that Express holds.
          </p>
        </Section>

        <Section title="Technologies used">
          <Bullets
            items={[
              'Frontend: React, Vite, Tailwind CSS, Framer Motion, React Router, Axios, Lucide icons, Recharts, React Hook Form.',
              'Backend: Node.js, Express, MongoDB with Mongoose, Axios, express-validator, Helmet, express-rate-limit.',
              'Machine learning: Python, Flask, Flask-CORS, scikit-learn, NumPy, pandas, Joblib, Matplotlib, Seaborn.',
            ]}
          />
        </Section>

        <Section title="Machine learning methodology">
          <Bullets
            items={[
              'Exploratory analysis of class balance, feature distributions and correlations.',
              'Diabetes: physiologically impossible zeros (glucose, blood pressure, skin thickness, insulin, BMI) are treated as missing and imputed with the training median.',
              'Stratified 80/20 train/test split with a fixed random seed (42) for reproducibility.',
              'All preprocessing (imputation, scaling) lives inside a scikit-learn Pipeline, so it is fitted on training data only.',
              'Candidates: Logistic Regression and Random Forest for diabetes; Logistic Regression, Random Forest and SVM for breast cancer.',
              'The final model is chosen by 5-fold cross-validated ROC-AUC on the training set (recall breaks near-ties). The test set is used once, for reporting.',
              'Accuracy, precision, recall, F1-score, ROC-AUC, confusion matrices and ROC curves are saved as JSON and images.',
            ]}
          />
        </Section>

        <Section title="Limitations">
          <Bullets
            items={[
              'The Pima dataset has only 768 records from one population (adult women of Pima heritage) and many missing measurements, so results may not generalise.',
              'The breast cancer model needs 30 measurements from a digitised biopsy image, which ordinary users will not have.',
              'Neither model has been clinically validated. Probabilities are model estimates, not calibrated clinical risk.',
              'There are no user accounts: everyone using an installation shares one prediction history.',
              'The application is a local academic prototype, not a certified medical device.',
            ]}
          />
        </Section>

        <Section title="Future scope">
          <Bullets
            items={[
              'Explain individual predictions with SHAP values.',
              'Add more modules (heart disease, kidney disease) with the same pipeline structure.',
              'Probability calibration and fairness analysis across subgroups.',
              'Containerised deployment with Docker and continuous integration.',
              'User accounts with private histories, and downloadable PDF reports.',
            ]}
          />
        </Section>
      </div>

      <div className="mt-6 border-t border-line pt-12">
        <TeamSection id="about-team" compact />
      </div>
      <Disclaimer className="mt-12" />
    </AdaptiveShell>
  );
}
