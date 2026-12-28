import { AnimatePresence, motion } from 'framer-motion';
import { Droplet, Gauge, History, Info, LayoutDashboard, Menu, Microscope, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useOutlet } from 'react-router-dom';
import Logo from '../components/brand/Logo';
import { cx } from '../utils/format';

const NAV = [
  { group: 'Workspace', items: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/history', label: 'Prediction history', icon: History },
  ] },
  { group: 'Predict', items: [
    { to: '/predict/diabetes', label: 'Diabetes', icon: Droplet },
    { to: '/predict/cancer', label: 'Breast cancer', icon: Microscope },
  ] },
  { group: 'Project', items: [
    { to: '/models', label: 'Model performance', icon: Gauge },
    { to: '/about', label: 'About the project', icon: Info },
    { to: '/privacy', label: 'Privacy and disclaimer', icon: ShieldCheck },
  ] },
];

function SidebarContent({ onNavigate }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-5 pb-6">
        <Link to="/" onClick={onNavigate} aria-label="MedIntel home">
          <Logo light />
        </Link>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3" aria-label="App">
        {NAV.map((g) => (
          <div key={g.group}>
            <p className="px-3 pb-2 text-xs font-medium text-slate-500">{g.group}</p>
            <ul className="space-y-0.5">
              {g.items.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cx(
                        'relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                        isActive ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <motion.span layoutId="nav-active" className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-cyan-400" />}
                        <Icon className={cx('size-4.5', isActive && 'text-cyan-300')} />
                        {label}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="m-3 rounded-2xl bg-white/5 p-4">
        <p className="text-sm font-semibold text-white">Team MedIntel</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">Educational project. Predictions are not a medical diagnosis.</p>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const outlet = useOutlet();
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-mist">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-navy-900 lg:block">
        <SidebarContent />
      </aside>

      {/* mobile top bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-white/90 px-4 backdrop-blur-lg lg:hidden">
        <Link to="/dashboard" aria-label="Dashboard">
          <Logo />
        </Link>
        <button type="button" onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-mist" aria-label="Open navigation">
          <Menu className="size-5" />
        </button>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-navy-950/50" onClick={() => setOpen(false)} aria-hidden />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 36 }}
              className="absolute inset-y-0 left-0 w-72 bg-navy-900"
            >
              <button type="button" onClick={() => setOpen(false)} className="absolute top-4 right-3 rounded-lg p-2 text-slate-400 hover:text-white" aria-label="Close navigation">
                <X className="size-5" />
              </button>
              <SidebarContent onNavigate={() => setOpen(false)} />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-8 sm:py-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              {outlet}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
