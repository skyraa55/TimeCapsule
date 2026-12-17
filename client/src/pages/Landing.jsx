import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Logo from '../components/ui/Logo';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';



const SAMPLES = [
  { daysAgo: 410, title: 'Zettelkasten, explained', type: 'Article', category: 'Learning', tags: ['notes', 'memory'],
    note: 'Write each idea so it makes sense on its own, then link it to the ones around it.' },
  { daysAgo: 128, title: 'Which database for the side project?', type: 'Idea', category: 'Work', tags: ['backend'],
    note: 'Start with whatever you already know. Revisit only if the data really changes shape.' },
  { daysAgo: 42, title: 'Spaced repetition: intervals that work', type: 'Note', category: 'Learning', tags: ['memory'],
    note: 'Start at 1 day, then 3, 7, 14 and 30. Retrieval beats re-reading.' },
  { daysAgo: 9, title: 'Questions to ask at the end of an interview', type: 'Note', category: 'Work', tags: ['career'],
    note: 'What does success look like in six months? What is the hardest part of this role?' },
  { daysAgo: 2, title: 'Lake trail to try in the spring', type: 'Link', category: 'Personal', tags: ['weekend'],
    note: 'Easy loop, about two hours. Go early to find parking.' },
];

function age(days) {
  const unit = (n, u) => ({ value: n, unit: n === 1 ? u : `${u}s` });
  if (days < 14) return unit(days, 'day');
  if (days < 60) return unit(Math.floor(days / 7), 'week');
  if (days < 365) return unit(Math.floor(days / 30), 'month');
  return unit(Math.floor(days / 365), 'year');
}
const SHORT = { day: 'd', week: 'wk', month: 'mo', year: 'yr' };
const shortLabel = (a) => `${a.value} ${SHORT[a.unit.replace(/s$/, '')]}`;

/* ------------------------------------------------------------------ */
/* Hero demo: pick a note on the timeline and see how it comes back.    */
/* ------------------------------------------------------------------ */

function ResurfaceDemo() {
  const [selected, setSelected] = useState(2);
  const current = SAMPLES[selected];
  const currentAge = age(current.daysAgo);

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <div className="border-b border-line bg-canvas/60 px-5 pb-4 pt-5 sm:px-7">
        <p id="demo-label" className="text-sm font-semibold">Pick a note you saved</p>
        <div role="group" aria-labelledby="demo-label" className="mt-4 flex">
          {SAMPLES.map((s, i) => {
            const a = age(s.daysAgo);
            const on = i === selected;
            return (
              <div key={s.title} className="relative flex-1">
                {/* the timeline runs from the first dot to "Today" */}
                <span aria-hidden className={`absolute right-0 top-[19px] h-px bg-line ${i === 0 ? 'left-1/2' : 'left-0'}`} />
                <button
                  type="button"
                  onClick={() => setSelected(i)}
                  aria-pressed={on}
                  aria-label={`${a.value} ${a.unit} ago: ${s.title}`}
                  className="relative z-10 flex w-full flex-col items-center gap-2 rounded-lg py-2"
                >
                  <span className={`h-[18px] w-[18px] rounded-full border-2 transition-colors ${on ? 'border-accent bg-accent ring-4 ring-accent/20' : 'border-line bg-surface hover:border-accent'}`} />
                  <span className={`text-xs font-semibold tabular-nums ${on ? 'text-accent-dark' : 'text-muted'}`}>{shortLabel(a)}</span>
                </button>
              </div>
            );
          })}
          <div className="relative flex-1">
            <span aria-hidden className="absolute left-0 right-1/2 top-[19px] h-px bg-line" />
            <div className="relative z-10 flex flex-col items-center gap-2 py-2">
              <span aria-hidden className="h-[18px] w-[18px] rounded-full bg-ink" />
              <span className="text-xs font-bold">Today</span>
            </div>
          </div>
        </div>
      </div>

      <div aria-live="polite" className="min-h-[15.5rem] px-5 py-6 sm:px-7">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={current.title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
            <p className="flex items-baseline gap-x-1.5 text-accent-dark">
              <span className="sr-only">You saved this {currentAge.value} {currentAge.unit} ago</span>
              <span aria-hidden className="text-5xl font-extrabold leading-none tracking-tighter tabular-nums">{currentAge.value}</span>
              <span aria-hidden className="text-xl font-bold">{currentAge.unit}</span>
              <span aria-hidden className="text-sm font-medium text-muted">ago</span>
            </p>
            <h3 className="mt-4 text-xl font-extrabold leading-snug tracking-tight">{current.title}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">{current.note}</p>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
              <span>{current.type}</span>
              <span className="font-semibold text-accent-dark">{current.category}</span>
              {current.tags.map((t) => <span key={t}>#{t}</span>)}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <p className="border-t border-line px-5 py-3 text-xs text-muted sm:px-7">Sample notes. Your own appear once you sign up.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page content                                                         */
/* ------------------------------------------------------------------ */

const STEPS = [
  { title: 'Capture', text: 'Save a note, link or idea. A title is enough.' },
  { title: 'Organise', text: 'Add tags and a category when you want to. Skip them when you don’t.' },
  { title: 'Find', text: 'Search titles, descriptions and notes. Filter by type, tag, category or priority.' },
  { title: 'Rediscover', text: 'Each day a few older items return, oldest first. Open one, or hide it for a week.' },
];

const FEATURES = [
  { name: 'Quick capture', text: 'Available on every page. A title, some text or a link is all it needs.' },
  { name: 'Rich notes', text: 'Headings, lists, quotes, code and links, with files attached when you need them.' },
  { name: 'Search and filters', text: 'Find anything by what it says, then narrow it down and sort the results.' },
  { name: 'Daily rediscovery', text: 'Up to three older items a day, steady until tomorrow and based on your own timezone.' },
  { name: 'Categories and tags', text: 'Group broadly with categories, describe precisely with tags. Rename or merge them any time.' },
  { name: 'Archive and recycle bin', text: 'Put things away without losing them. Deleted items wait in a bin until you remove them for good.' },
  { name: 'File attachments', text: 'Keep a PDF, an image or a text file with the note it belongs to.' },
  { name: 'Private by design', text: 'Your library is visible only to you. There is no sharing and there are no public pages.' },
];

const wrap = 'mx-auto w-full max-w-6xl px-5 sm:px-8';

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const primaryTo = isAuthenticated ? '/app' : '/register';
  const primaryLabel = isAuthenticated ? 'Open your library' : 'Create an account';

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only z-50 rounded-lg bg-surface px-3 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>

      <header className={`${wrap} flex items-center justify-between py-5`}>
        <Link to="/" aria-label="TimeCapsule home"><Logo /></Link>
        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
          <a href="#how" className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:text-ink sm:inline-block">How it works</a>
          <a href="#features" className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:text-ink sm:inline-block">Features</a>
          {isAuthenticated ? (
            <Button as={Link} to="/app" size="sm">Open app</Button>
          ) : (
            <>
              <Button as={Link} to="/login" variant="ghost" size="sm">Log in</Button>
              <Button as={Link} to="/register" size="sm">Get started</Button>
            </>
          )}
        </nav>
      </header>

      <main id="main">
        {/* Hero */}
        <section className={`${wrap} grid items-center gap-12 pb-20 pt-10 lg:grid-cols-[5fr_6fr] lg:gap-14 lg:pb-28 lg:pt-16`}>
          <div>
            <h1 className="max-w-xl text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
              Don’t just save information. Remember it at the right time.
            </h1>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-muted">
              TimeCapsule is a private library for what you read, think and learn. It brings things back when they’re worth another look.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button as={Link} to={primaryTo} size="lg">{primaryLabel}</Button>
              <Button as="a" href="#how" variant="secondary" size="lg">See how it works</Button>
            </div>
            <p className="mt-4 text-sm text-muted">Everything you save is private to your account.</p>
          </div>
          <ResurfaceDemo />
        </section>

        {/* The problem */}
        <section className="border-t border-line">
          <div className={`${wrap} grid gap-6 py-16 lg:grid-cols-[5fr_6fr] lg:gap-14 lg:py-24`}>
            <h2 className="max-w-md text-3xl font-extrabold leading-tight tracking-tight">You save far more than you ever reopen.</h2>
            <div className="max-w-xl space-y-4 text-[17px] leading-relaxed text-muted">
              <p>Articles, links, half-formed ideas. They pile up in bookmarks, notes apps and open tabs, and slowly turn into a place where things go to be forgotten.</p>
              <p>Saving feels like progress. Remembering is the part that needs help, so TimeCapsule is built around the moment something comes back to you.</p>
            </div>
          </div>
        </section>

        {/* How it works: a real sequence, so numbered */}
        <section id="how" className="scroll-mt-6 border-t border-line bg-surface">
          <div className={`${wrap} py-16 lg:py-24`}>
            <h2 className="text-3xl font-extrabold tracking-tight">How it works</h2>
            <p className="mt-3 max-w-lg text-[17px] text-muted">Four steps, and only the first one is required.</p>
            <ol className="mt-12 grid gap-10 md:grid-cols-4 md:gap-8">
              {STEPS.map((s, i) => (
                <li key={s.title} className="relative border-l border-line pb-1 pl-7 md:border-l-0 md:border-t md:pl-0 md:pt-7">
                  <span aria-hidden className="absolute -left-3.5 top-0 grid h-7 w-7 place-items-center rounded-full border border-accent bg-surface text-xs font-bold text-accent-dark md:-top-3.5 md:left-0">{i + 1}</span>
                  <h3 className="text-lg font-extrabold">{s.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* What's inside: plain typography, no icon tiles */}
        <section id="features" className="scroll-mt-6 border-t border-line">
          <div className={`${wrap} py-16 lg:py-24`}>
            <h2 className="text-3xl font-extrabold tracking-tight">What’s inside</h2>
            <dl className="mt-10 grid md:grid-cols-2 md:gap-x-16">
              {FEATURES.map((f) => (
                <div key={f.name} className="border-t border-line py-5">
                  <dt className="font-extrabold">{f.name}</dt>
                  <dd className="mt-1 max-w-md text-[15px] leading-relaxed text-muted">{f.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Closing call to action */}
        <section className="bg-ink text-white">
          <div className={`${wrap} grid items-center gap-8 py-16 md:grid-cols-[1fr_auto] lg:py-20`}>
            <div>
              <h2 className="max-w-lg text-3xl font-extrabold leading-tight tracking-tight">Start with one thing you don’t want to forget.</h2>
              <p className="mt-3 max-w-md text-white/70">It takes a title and a few seconds. The rest can wait.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to={primaryTo} className="rounded-xl bg-accent px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-accent-dark">{primaryLabel}</Link>
              {!isAuthenticated && <Link to="/login" className="rounded-xl border border-white/25 px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-white/10">Log in</Link>}
            </div>
          </div>
        </section>
      </main>

      <footer className={`${wrap} flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-muted`}>
        <Logo />
        <nav aria-label="Footer" className="flex gap-5">
          <a href="#how" className="hover:text-ink">How it works</a>
          <a href="#features" className="hover:text-ink">Features</a>
          {!isAuthenticated && <Link to="/login" className="hover:text-ink">Log in</Link>}
        </nav>
      </footer>
    </div>
  );
}