import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookMarked, CalendarClock, Clock, Mail, MapPin, Phone, RefreshCw, Search, UserPlus, Users } from 'lucide-react';
import Logo from '../components/Logo';
import { Reveal, WordReveal } from '../components/Reveal';
import { EASE } from '../lib/motion';
import { useAuth } from '../context/AuthContext';
import { api, type PublicStats } from '../lib/api';
import { openStatus } from '../lib/hours';

const nav = [
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#rules', label: 'Library rules' },
  { href: '#faq', label: 'FAQ' },
];

function MenuIcon({ open }: { open: boolean }) {
  const line = 'absolute left-0 block h-0.5 w-5 rounded-full bg-current transition-transform duration-500 ease-out';
  return (
    <span className="relative block h-4 w-5" aria-hidden>
      <span className={`${line} top-0.5 ${open ? 'translate-y-[5px] rotate-45' : ''}`} />
      <span className={`${line} bottom-0.5 ${open ? '-translate-y-[5px] -rotate-45' : ''}`} />
    </span>
  );
}

function Header() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <>
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav aria-label="Main" className="flex w-full max-w-5xl items-center justify-between gap-4 rounded-2xl border border-slate-200/70 bg-white/75 py-2 pl-3 pr-2 shadow-sm backdrop-blur-xl">
          <Link to="/" aria-label="QCU Library home"><Logo /></Link>
          <ul className="hidden items-center gap-1 md:flex">
            {nav.map((n) => (
              <li key={n.href}><a href={n.href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors duration-300 hover:bg-slate-100 hover:text-slate-900">{n.label}</a></li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            {user ? (
              <Link to="/dashboard" className="rounded-xl bg-brand-800 px-3 py-2 text-sm font-semibold text-white transition-colors duration-300 hover:bg-brand-900">Go to dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition-colors duration-300 hover:bg-slate-100 sm:block">Log in</Link>
                <Link to="/register" className="hidden rounded-xl bg-brand-800 px-3 py-2 text-sm font-semibold text-white transition-colors duration-300 hover:bg-brand-900 sm:block">Create account</Link>
              </>
            )}
            <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'}
              className="relative z-50 rounded-xl p-3 text-slate-800 hover:bg-slate-100 md:hidden">
              <MenuIcon open={open} />
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div id="mobile-menu" className="fixed inset-0 z-30 flex flex-col bg-white/95 px-6 pb-8 pt-28 backdrop-blur-2xl md:hidden"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE }}>
            <ul className="space-y-2">
              {nav.map((n, i) => (
                <motion.li key={n.href} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: Math.min(i * 0.06, 0.4) }}>
                  <a href={n.href} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 text-2xl font-semibold text-slate-900 hover:bg-slate-100">{n.label}</a>
                </motion.li>
              ))}
            </ul>
            <motion.div className="mt-auto grid gap-3" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: 0.3 }}>
              {user ? (
                <Link to="/dashboard" className="rounded-xl bg-brand-800 px-4 py-3 text-center text-base font-semibold text-white">Go to dashboard</Link>
              ) : (
                <>
                  <Link to="/register" className="rounded-xl bg-brand-800 px-4 py-3 text-center text-base font-semibold text-white">Create your library account</Link>
                  <Link to="/login" className="rounded-xl border border-slate-300 px-4 py-3 text-center text-base font-semibold text-slate-800">Log in</Link>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

const features = [
  { icon: Search, title: 'Know before you walk over', body: 'Search by title, author or ISBN and see how many copies are on the shelf right now.' },
  { icon: BookMarked, title: 'Borrow in one tap', body: 'Hold a copy from your phone. It is reserved under your student ID the moment you tap borrow.' },
  { icon: RefreshCw, title: 'Never miss a due date', body: 'Every loan shows its due date and a countdown. Renew once from the app when you need more time.' },
  { icon: CalendarClock, title: 'Book a study room', body: 'See which rooms are free for the day, pick a time slot and reserve it without queueing at the desk.' },
];

const steps = [
  { icon: UserPlus, title: 'Create your account', body: 'Sign up with your QCU student ID and school email. It takes under a minute.' },
  { icon: Search, title: 'Find and borrow', body: 'Browse the catalog, check availability and borrow up to three books at a time.' },
  { icon: BookMarked, title: 'Collect at the desk', body: 'Show your school ID at the circulation desk to pick up your books. Return them there too.' },
];

function faqs(s: PublicStats | null) {
  const days = s?.loan_days ?? 14, max = s?.max_loans ?? 3;
  return [
    { q: 'Who can use the library portal?', a: 'Any currently enrolled Quezon City University student with a valid student ID in the 23-0001 format.' },
    { q: 'How many books can I borrow?', a: `Up to ${max} books at a time. Each loan lasts ${days} days.` },
    { q: 'Can I extend a loan?', a: `Yes. You can renew each loan once for another ${days} days, as long as it is not overdue yet.` },
    { q: 'What happens if a book is overdue?', a: 'Borrowing is paused on your account until the overdue book is returned to the circulation desk. Overdue loans cannot be renewed.' },
    { q: 'How do study room reservations work?', a: 'Pick a room and a weekday between 8:00 AM and 6:00 PM. Bookings run from 30 minutes to 3 hours, and you can hold up to 3 upcoming reservations.' },
    { q: 'I forgot my password. What do I do?', a: 'Use the forgot password page to log a reset request. You will get a reference number; bring it with your school ID to the circulation desk.' },
    { q: 'Is the portal free?', a: 'Yes. It is a free service of the QCU Library for its students.' },
  ];
}

export default function LandingPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<PublicStats | null>(null);
  const status = openStatus();
  useEffect(() => {
    document.title = 'QCU Library · Borrow books and reserve study rooms online';
    api.stats().then((r) => setStats(r.data ?? null)).catch(() => setStats(null));
  }, []);
  const primary = user ? { to: user.role === 'admin' ? '/admin' : '/dashboard', label: user.role === 'admin' ? 'Go to the staff console' : 'Go to your dashboard' } : { to: '/register', label: 'Create your library account' };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <Header />

      <main id="main">
        {/* Hero */}
        <section className="overflow-hidden bg-slate-50 pt-32 sm:pt-40">
          <div className="mx-auto max-w-6xl px-6 text-center">
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
              <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
                <span className={`h-2 w-2 rounded-full ${status.open ? 'bg-emerald-500' : 'bg-slate-400'}`} aria-hidden /> {status.text}
              </p>
              <h1 className="mx-auto mt-6 max-w-[680px] bg-gradient-to-r from-black to-[#666666] bg-clip-text pb-2 text-4xl font-semibold leading-tight tracking-tight text-transparent [text-wrap:balance] sm:text-6xl sm:leading-none">
                The QCU Library,<br /> open on every device
              </h1>
              <p className="mx-auto mt-6 max-w-[680px] text-base text-slate-600 [text-wrap:pretty] sm:text-lg">
                Search the Quezon City University collection, borrow and renew books, and reserve study rooms with your student ID. No forms, no queue at the counter.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link to={primary.to} className="group inline-flex items-center gap-2 rounded-xl bg-brand-800 px-5 py-3 text-base font-semibold text-white shadow-sm transition duration-300 ease-out hover:bg-brand-900 active:scale-[.98]">
                  {primary.label} <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-x-0.5" aria-hidden />
                </Link>
                {!user && <Link to="/login" className="px-3 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900">I already have an account</Link>}
              </div>
              {stats && (
                <dl className="mx-auto mt-10 flex max-w-xl flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-slate-500">
                  <div className="flex gap-1.5"><dt className="sr-only">Titles</dt><dd><b className="font-semibold text-slate-900">{stats.titles}</b> titles in the catalog</dd></div>
                  <div className="flex gap-1.5"><dt className="sr-only">On shelf</dt><dd><b className="font-semibold text-slate-900">{stats.on_shelf}</b> copies on the shelf now</dd></div>
                  <div className="flex gap-1.5"><dt className="sr-only">Rooms</dt><dd><b className="font-semibold text-slate-900">{stats.rooms}</b> study rooms</dd></div>
                </dl>
              )}
            </motion.div>
            <motion.figure initial={{ opacity: 0, y: 48 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
              className="mx-auto mt-14 max-w-5xl rounded-t-2xl border border-b-0 border-slate-200 bg-white p-2 pb-0 shadow-2xl shadow-brand-900/10">
              <div className="flex items-center gap-1.5 px-2 pb-2" aria-hidden>
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200" /><span className="h-2.5 w-2.5 rounded-full bg-slate-200" /><span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              </div>
              <img src="/app-dashboard.jpg" width={1440} height={900} alt="The student dashboard showing books on loan with due dates, room bookings and popular titles"
                className="w-full rounded-t-lg border border-b-0 border-slate-200" />
            </motion.figure>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-24 py-24 sm:py-32">
          <div className="mx-auto max-w-6xl px-6">
            <Reveal className="max-w-2xl">
              <p className="text-sm font-semibold text-crimson-500">Features</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight [text-wrap:balance] sm:text-4xl">Everything the circulation desk does, in your pocket</h2>
              <p className="mt-4 text-base text-slate-600 [text-wrap:pretty]">Built around how QCU students actually use the library: between classes, on a phone, with a deadline coming up.</p>
            </Reveal>
            <div className="mt-12 grid gap-4 sm:grid-cols-2">
              {features.map(({ icon: Icon, title, body }, i) => (
                <Reveal key={title} delay={i * 0.06}>
                  <article className="h-full rounded-2xl border border-slate-200 bg-white p-6 transition duration-300 ease-out hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5">
                    <span className="inline-flex rounded-xl bg-brand-50 p-3 text-brand-800"><Icon className="h-5 w-5" aria-hidden /></span>
                    <h3 className="mt-6 text-lg font-medium text-slate-900">{title}</h3>
                    <p className="mt-2 text-sm text-slate-600 [text-wrap:pretty]">{body}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Tagline reveal */}
        <section className="bg-brand-950 py-24 sm:py-32" aria-label="Our promise">
          <div className="mx-auto max-w-6xl px-6">
            <WordReveal className="max-w-[680px] text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl sm:leading-tight"
              lines={['Less time at the counter.', 'More time with the books', 'you came for.']} />
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-24 py-24 sm:py-32">
          <div className="mx-auto max-w-6xl px-6">
            <Reveal className="max-w-2xl">
              <p className="text-sm font-semibold text-crimson-500">How it works</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight [text-wrap:balance] sm:text-4xl">From search to shelf in three steps</h2>
            </Reveal>
            <ol className="mt-12 grid gap-4 md:grid-cols-3">
              {steps.map(({ icon: Icon, title, body }, i) => (
                <Reveal key={title} delay={i * 0.08}>
                  <li className="h-full rounded-2xl bg-slate-50 p-6">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex rounded-xl bg-white p-3 text-brand-800 shadow-sm"><Icon className="h-5 w-5" aria-hidden /></span>
                      <span className="text-sm font-semibold text-slate-400">Step {i + 1}</span>
                    </div>
                    <h3 className="mt-6 text-lg font-medium">{title}</h3>
                    <p className="mt-2 text-sm text-slate-600 [text-wrap:pretty]">{body}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* Rules at a glance */}
        <section id="rules" className="scroll-mt-24 bg-slate-50 py-24 sm:py-32">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 lg:grid-cols-2">
            <Reveal>
              <p className="text-sm font-semibold text-crimson-500">Library rules</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight [text-wrap:balance] sm:text-4xl">Clear rules, shown before you commit</h2>
              <p className="mt-4 text-base text-slate-600 [text-wrap:pretty]">The portal applies the same rules as the circulation desk, so there are no surprises when you pick up or return a book.</p>
            </Reveal>
            <Reveal delay={0.1}>
              <dl className="grid grid-cols-2 gap-4">
                {[
                  { k: 'Loan period', v: `${stats?.loan_days ?? 14} days`, icon: Clock },
                  { k: 'Books at a time', v: `${stats?.max_loans ?? 3} books`, icon: BookMarked },
                  { k: 'Renewals', v: `${stats?.max_renewals ?? 1} per loan`, icon: RefreshCw },
                  { k: 'Study rooms', v: '30 min to 3 hrs', icon: Users },
                ].map(({ k, v, icon: Icon }) => (
                  <div key={k} className="rounded-2xl border border-slate-200 bg-white p-6">
                    <Icon className="h-5 w-5 text-brand-700" aria-hidden />
                    <dt className="mt-4 text-sm text-slate-500">{k}</dt>
                    <dd className="mt-1 text-xl font-semibold text-slate-900">{v}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-24 py-24 sm:py-32">
          <div className="mx-auto max-w-3xl px-6">
            <Reveal>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Frequently asked questions</h2>
            </Reveal>
            <Reveal delay={0.1} className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200">
              {faqs(stats).map(({ q, a }) => (
                <details key={q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg text-base font-medium text-slate-900">
                    {q}
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 transition-transform duration-300 ease-out group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="mt-3 text-sm text-slate-600 [text-wrap:pretty]">{a}</p>
                </details>
              ))}
            </Reveal>
          </div>
        </section>

        {/* Final CTA */}
        <section className="px-4 pb-24 sm:pb-32">
          <Reveal className="mx-auto flex max-w-6xl flex-col items-center rounded-3xl bg-brand-900 px-6 py-16 text-center sm:py-24">
            <img src="/qcu-logo.png" alt="" width={64} height={64} className="h-16 w-16 rounded-full bg-white p-0.5" />
            <h2 className="mt-6 max-w-[680px] text-3xl font-semibold tracking-tight text-white [text-wrap:balance] sm:text-4xl">Your next book is already on the shelf</h2>
            <p className="mt-4 max-w-xl text-base text-brand-100 [text-wrap:pretty]">Create your account with your student ID and borrow your first book today.</p>
            <Link to={primary.to} className="group mt-8 inline-flex items-center gap-2 rounded-xl bg-gold-400 px-5 py-3 text-base font-semibold text-brand-950 transition duration-300 ease-out hover:bg-gold-500 active:scale-[.98]">
              {primary.label} <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Logo size="lg" />
            <p className="mt-4 max-w-sm text-sm text-slate-500">The online portal of the Quezon City University Library for searching, borrowing and room reservations.</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Visit</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden /> 673 Quirino Highway, San Bartolome, Quezon City</li>
              <li className="flex gap-2"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden /><span>Monday to Friday<br />8:00 AM to 6:00 PM</span></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Contact</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden /> 8988 3135 · 8806 3470</li>
              <li className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden /><a href="mailto:library@qcu.edu.ph" className="hover:text-slate-900 hover:underline">library@qcu.edu.ph</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-200">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-6 text-xs text-slate-500 sm:flex-row sm:justify-between">
            <p>© {new Date().getFullYear()} Quezon City University Library</p>
            <nav aria-label="Footer" className="flex gap-4">
              <Link to="/login" className="hover:text-slate-900">Log in</Link>
              <Link to="/register" className="hover:text-slate-900">Create account</Link>
              <Link to="/forgot-password" className="hover:text-slate-900">Forgot password</Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
