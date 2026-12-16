import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';

// Jump-to-library search. Press "/" anywhere (outside a text field) to focus it.
export default function TopSearch() {
  const navigate = useNavigate();
  const location = useLocation();
  const input = useRef(null);
  const [value, setValue] = useState('');

  useEffect(() => {
    if (location.pathname === '/app/library') setValue(new URLSearchParams(location.search).get('q') || '');
    else setValue('');
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable;
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) { e.preventDefault(); input.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    const q = value.trim();
    navigate(q ? `/app/library?q=${encodeURIComponent(q)}` : '/app/library');
  };

  return (
    <form role="search" onSubmit={submit} className="relative hidden w-full max-w-md md:block">
      <Search aria-hidden size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
      <input ref={input} type="search" value={value} onChange={(e) => setValue(e.target.value)} aria-label="Search your library" placeholder="Search your library   ( / )"
        className="w-full rounded-full border border-line bg-surface py-2 pl-10 pr-4 text-sm placeholder:text-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25" />
    </form>
  );
}
