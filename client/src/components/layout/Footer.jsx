import { Link } from 'react-router-dom';
import { PROJECT, TEAM } from '../../utils/project';
import Logo from '../brand/Logo';

export default function Footer() {
  return (
    <footer className="bg-navy-900 text-slate-300">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">{PROJECT.tagline}</p>
          <p className="mt-4 text-xs text-slate-500">
            {PROJECT.title}. A {PROJECT.category.toLowerCase()} for educational use only. Not a medical device.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">Explore</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="hover:text-cyan-300" to="/about">About the project</Link></li>
            <li><Link className="hover:text-cyan-300" to="/models">Model performance</Link></li>
            <li><Link className="hover:text-cyan-300" to="/privacy">Privacy and disclaimer</Link></li>
            <li><Link className="hover:text-cyan-300" to="/dashboard">Open the dashboard</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">{PROJECT.team}</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {TEAM.map((m) => (
              <li key={m.name}>{m.name}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-slate-500 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {PROJECT.team}. Developed by {TEAM.map((m) => m.name).join(', ')}.</p>
          <p>Predictions are preliminary model outputs, not diagnoses.</p>
        </div>
      </div>
    </footer>
  );
}
