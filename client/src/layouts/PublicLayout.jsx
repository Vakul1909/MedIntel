import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useOutlet } from 'react-router-dom';
import Logo from '../components/brand/Logo';
import Footer from '../components/layout/Footer';
import { Button } from '../components/ui';
import { cx } from '../utils/format';

const LINKS = [
  { to: '/#modules', label: 'Modules' },
  { to: '/#how-it-works', label: 'How it works' },
  { to: '/#technology', label: 'Technology' },
  { to: '/#team', label: 'Team' },
  { to: '/about', label: 'About' },
];

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname, hash } = useLocation();
  const outlet = useOutlet();

  useEffect(() => setOpen(false), [pathname, hash]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col">
      <header
        className={cx(
          'sticky top-0 z-50 transition-[background-color,box-shadow,border-color] duration-200',
          scrolled ? 'border-b border-line bg-white/85 backdrop-blur-lg' : 'border-b border-transparent bg-white',
        )}
      >
        <nav className="container-page flex h-16 items-center justify-between" aria-label="Main">
          <Link to="/" aria-label="MedIntel home">
            <Logo />
          </Link>
          <ul className="hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-mist hover:text-navy-900">
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="hidden items-center gap-2 lg:flex">
            <Button to="/dashboard" size="sm">Open dashboard</Button>
          </div>
          <button
            type="button"
            className="rounded-lg p-2 text-navy-900 hover:bg-mist lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </nav>
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-line bg-white lg:hidden"
            >
              <ul className="container-page flex flex-col py-3">
                {LINKS.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="block rounded-lg px-2 py-3 font-medium text-navy-800 hover:bg-mist">
                      {l.label}
                    </Link>
                  </li>
                ))}
                <li className="mt-2 flex gap-2 border-t border-line pt-4">
                  <Button to="/dashboard" className="w-full">Open dashboard</Button>
                </li>
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            {outlet}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
    </div>
  );
}
