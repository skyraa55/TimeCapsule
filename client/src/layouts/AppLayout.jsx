import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import ProfileMenu from '../components/ProfileMenu';
import TopSearch from '../components/TopSearch';
import Logo from '../components/ui/Logo';
import { CaptureProvider } from '../components/CaptureContext';

const COLLAPSE_KEY = 'tc_sidebar_collapsed';

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const toggleCollapse = () => setCollapsed((c) => { localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1'); return !c; });

  return (
    <CaptureProvider>
      <a href="#main" className="sr-only z-50 rounded-lg bg-surface px-3 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <div className="flex min-h-screen">
        <Sidebar collapsed={collapsed} onToggleCollapse={toggleCollapse} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-line bg-canvas/90 px-4 backdrop-blur sm:px-8">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileOpen(true)} aria-label="Open menu" aria-controls="app-sidebar" aria-expanded={mobileOpen} className="rounded-lg p-2 text-muted hover:bg-black/[0.05] lg:hidden">
                <Menu size={20} />
              </button>
              <span className="lg:hidden"><Logo /></span>
            </div>
            <TopSearch />
            <div className="flex items-center gap-1">
              <Link to="/app/library" aria-label="Search your library" className="rounded-lg p-2 text-muted hover:bg-black/[0.05] md:hidden"><Search size={20} /></Link>
              <ProfileMenu />
            </div>
          </header>
          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
            <Outlet />
          </main>
        </div>
      </div>
    </CaptureProvider>
  );
}
