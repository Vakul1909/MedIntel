import { motion } from 'framer-motion';
import { LogoMark } from '../components/brand/Logo';
import { Button } from '../components/ui';

export default function NotFound() {
  return (
    <section className="container-page grid min-h-[65vh] place-items-center py-20 text-center">
      <div>
        <motion.div initial={{ rotate: -8, scale: 0.9, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }} className="mx-auto w-fit">
          <LogoMark className="size-16" />
        </motion.div>
        <p className="num mt-8 text-7xl font-extrabold tracking-tight text-navy-900">404</p>
        <h1 className="mt-3 text-2xl font-bold text-navy-900">This page does not exist</h1>
        <p className="mx-auto mt-2 max-w-md text-slate-500">The link may be broken or the page may have moved. Head back and pick up where you left off.</p>
        <div className="mt-8 flex justify-center gap-2">
          <Button to="/">Go to home page</Button>
          <Button to="/dashboard" variant="secondary">Open dashboard</Button>
        </div>
      </div>
    </section>
  );
}
