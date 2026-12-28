import { Card, Disclaimer } from '../components/ui';
import { AdaptiveShell } from './About';

const SECTIONS = [
  {
    title: 'What MedIntel stores',
    body: [
      'For each prediction: the values entered, the model output, its probability, the model version and the time.',
      'No names, email addresses, passwords or other personal details are collected. There are no user accounts.',
    ],
  },
  {
    title: 'Who can see it',
    body: [
      'Everyone using this installation of MedIntel shares one prediction history.',
      'Prediction inputs are only returned on the detail view, not in history lists.',
    ],
  },
  {
    title: 'Deleting data',
    body: [
      'Delete any single prediction from the history page.',
      'Delete every stored prediction with "Delete all" on the history page. Deletion is permanent.',
    ],
  },
  {
    title: 'Security measures',
    body: [
      'Rate limiting on the API and on predictions, Helmet security headers and strict input validation at every layer.',
      'The machine-learning service is internal: it only accepts requests from the MedIntel API.',
    ],
  },
];

export default function Privacy() {
  return (
    <AdaptiveShell>
      <h1 className="text-[32px] font-extrabold tracking-tight text-navy-900 sm:text-[40px]">Privacy and disclaimer</h1>
      <p className="mt-3 max-w-2xl text-lg text-slate-600">
        MedIntel is a college project that runs locally. This page explains what it keeps and the limits of what it can tell you.
      </p>
      <Disclaimer className="mt-8" />
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {SECTIONS.map((s) => (
          <Card key={s.title} className="p-6">
            <h2 className="font-bold text-navy-900">{s.title}</h2>
            <ul className="mt-3 space-y-2 text-[15px] leading-relaxed text-slate-600">
              {s.body.map((b) => <li key={b}>{b}</li>)}
            </ul>
          </Card>
        ))}
      </div>
      <p className="mt-8 max-w-3xl text-sm leading-relaxed text-slate-500">
        Please do not enter real patient data that identifies a person. If you have health concerns, speak to a qualified healthcare professional. In an emergency, contact your local emergency number.
      </p>
    </AdaptiveShell>
  );
}
