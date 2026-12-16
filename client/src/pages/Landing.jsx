import { Link } from 'react-router-dom';
import { Link2, Sparkles, Zap, Lightbulb } from 'lucide-react';
import Logo from '../components/ui/Logo';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';

const POINTS = [
  { icon: Zap, title: 'Capture in seconds', body: 'Save a note, link, idea or article with just a title. Add tags, categories and context only when you want to.' },
  { icon: Sparkles, title: 'Rediscover what you forgot', body: 'Each day TimeCapsule brings back up to three older items you haven’t looked at in a while, oldest first.' },
  { icon: Link2, title: 'Yours alone', body: 'Everything is private to your account. Search, filter, archive and recover whenever you need.' },
];

// A sample of the signature moment. Clearly illustrative, not real user data.
function SampleCard() {
  return (
    <div className="card rotate-1 p-5 sm:p-6" aria-hidden>
      <p className="text-sm font-semibold text-accent-dark">You saved this 6 weeks ago</p>
      <p className="mt-2 text-lg font-bold">Spaced repetition: intervals that work</p>
      <p className="mt-2 text-sm text-muted">“Start at 1 day, then 3, 7, 14 and 30. Retrieval beats re-reading.”</p>
      <div className="mt-4 flex items-center gap-2 text-xs font-semibold">
        <span className="inline-flex items-center gap-1 rounded-full bg-ink/[0.06] px-2.5 py-0.5 text-muted"><Lightbulb size={12} />Note</span>
        <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-accent-dark">Learning</span>
      </div>
    </div>
  );
}

export default function Landing() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <Logo />
        <nav aria-label="Account" className="flex items-center gap-2">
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

      <main>
        <section className="mx-auto grid max-w-5xl items-center gap-10 px-5 pb-16 pt-10 md:grid-cols-[1.1fr_0.9fr] md:pt-16">
          <div>
            <h1 className="max-w-xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
              Don’t just save information. Remember it at the right time.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted">
              TimeCapsule is a private library for the things you read, think and learn, and it brings them back when they’re worth another look.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button as={Link} to={isAuthenticated ? '/app' : '/register'} size="lg">{isAuthenticated ? 'Open your library' : 'Create a free account'}</Button>
              {!isAuthenticated && <Button as={Link} to="/login" variant="secondary" size="lg">Log in</Button>}
            </div>
          </div>
          <SampleCard />
        </section>

        <section aria-label="What you can do" className="border-t border-line bg-surface">
          <ul className="mx-auto grid max-w-5xl gap-8 px-5 py-14 md:grid-cols-3">
            {POINTS.map(({ icon: Icon, title, body }) => (
              <li key={title}>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent-soft text-accent-dark"><Icon aria-hidden size={18} /></span>
                <h2 className="mt-4 font-bold">{title}</h2>
                <p className="mt-1.5 text-sm text-muted">{body}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="mx-auto max-w-5xl px-5 py-8 text-sm text-muted">TimeCapsule</footer>
    </div>
  );
}
