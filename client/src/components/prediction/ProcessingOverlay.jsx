import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LogoMark } from '../brand/Logo';

/** Shown while the request travels React → Express → Flask → model → MongoDB. */
export default function ProcessingOverlay({ open, algorithm }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] grid place-items-center bg-navy-950/55 p-6 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="status"
          aria-live="assertive"
        >
          <motion.div
            initial={{ scale: 0.95, y: 10 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.97, opacity: 0 }}
            className="w-full max-w-sm rounded-3xl bg-white p-8 text-center shadow-lift"
          >
            <div className="relative mx-auto grid size-24 place-items-center">
              {!reduce &&
                [0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="absolute inset-0 rounded-full border-2 border-cyan-400"
                    initial={{ scale: 0.6, opacity: 0.8 }}
                    animate={{ scale: 1.35, opacity: 0 }}
                    transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.6, ease: 'easeOut' }}
                  />
                ))}
              <LogoMark className="relative size-14" />
            </div>
            <p className="mt-6 text-lg font-bold text-navy-900">Analysing your inputs</p>
            <p className="mt-1.5 text-sm text-slate-500">
              Sending the values to the MedIntel model service{algorithm ? ` (${algorithm})` : ''} and saving the result to the history.
            </p>
            {!reduce && (
              <div className="mt-6 h-1 overflow-hidden rounded-full bg-mist">
                <motion.div
                  className="h-full w-1/3 rounded-full bg-gradient-to-r from-medblue-500 to-cyan-400"
                  animate={{ x: ['-100%', '300%'] }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                />
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
