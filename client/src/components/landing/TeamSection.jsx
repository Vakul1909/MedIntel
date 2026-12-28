import { motion } from 'framer-motion';
import { PROJECT, TEAM } from '../../utils/project';

const TONES = [
  'from-medblue-500 to-navy-700',
  'from-cyan-500 to-medblue-600',
  'from-navy-600 to-cyan-600',
  'from-medblue-400 to-cyan-600',
];

export default function TeamSection({ id = 'team', compact = false }) {
  return (
    <section id={id} className={compact ? '' : 'scroll-mt-20 py-20 sm:py-24'}>
      <div className={compact ? '' : 'container-page'}>
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">Meet the Team Behind MedIntel</h2>
          <p className="mt-3 text-[17px] leading-relaxed text-slate-500">
            MedIntel was designed and developed by {PROJECT.team}, four students who built it as their college minor project.
          </p>
        </div>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TEAM.map((m, i) => (
            <motion.li
              key={m.name}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: i * 0.07, duration: 0.4 }}
              whileHover={{ y: -4 }}
              className="group rounded-2xl border border-line bg-white p-6 shadow-soft transition-shadow hover:shadow-lift"
            >
              <div className={`grid size-16 place-items-center rounded-2xl bg-gradient-to-br text-xl font-bold text-white transition-transform duration-300 group-hover:rotate-[-4deg] ${TONES[i]}`} aria-hidden>
                {m.initials}
              </div>
              <p className="mt-5 text-lg font-bold text-navy-900">{m.name}</p>
              <p className="mt-0.5 text-sm text-slate-500">Team member, {PROJECT.team}</p>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
