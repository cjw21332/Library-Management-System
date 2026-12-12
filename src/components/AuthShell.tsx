import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import Logo from './Logo';
import { EASE } from '../lib/motion';
import { openStatus } from '../lib/hours';

const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-4xl' };

// Navy backdrop with the QCU seal as a faint watermark; each auth page lays out its own card inside.
export default function AuthShell({ children, width = 'sm', below }: { children: ReactNode; width?: keyof typeof widths; below?: ReactNode }) {
  const status = openStatus();
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-brand-950 print:bg-white">
      <img src="/qcu-logo.png" alt="" aria-hidden width={900} height={900}
        className="pointer-events-none absolute -right-40 print:hidden top-1/2 h-[900px] w-[900px] -translate-y-1/2 select-none opacity-[0.06] grayscale lg:-right-24" />
      <header className="relative z-10 print:hidden flex items-center justify-between px-4 py-4 sm:px-8 sm:py-6">
        <Link to="/" aria-label="QCU Library home"><Logo light /></Link>
        <Link to="/" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-brand-100 transition-colors duration-300 hover:bg-white/10 hover:text-white">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to home
        </Link>
      </header>
      <main id="main" className="relative z-10 flex flex-1 items-start justify-center px-4 pb-12 pt-4 sm:items-center sm:px-8">
        <motion.div initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} className={`w-full ${widths[width]}`}>
          {children}
          {below && <div className="mt-6 print:hidden text-center text-sm text-brand-100">{below}</div>}
        </motion.div>
      </main>
      <footer className="relative z-10 print:hidden flex flex-col items-center gap-2 px-4 pb-6 text-xs text-brand-200 sm:flex-row sm:justify-between sm:px-8">
        <span className="inline-flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${status.open ? 'bg-emerald-400' : 'bg-brand-300'}`} aria-hidden /> Library hours: {status.text}
        </span>
        <span>© {new Date().getFullYear()} Quezon City University Library</span>
      </footer>
    </div>
  );
}
