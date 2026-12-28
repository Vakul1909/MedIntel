import { AnimatePresence, motion } from 'framer-motion';
import { CircleAlert } from 'lucide-react';

export default function FormError({ message }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.div
          role="alert"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="overflow-hidden"
        >
          <div className="flex gap-2.5 rounded-xl border border-risk-500/25 bg-risk-50 px-4 py-3 text-sm text-risk-600">
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            <p>{message}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
