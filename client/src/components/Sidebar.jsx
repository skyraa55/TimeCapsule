import { NavLink } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, Plus } from 'lucide-react';
import Logo from './ui/Logo';
import { NAV_ITEMS } from '../constants/navigation';
import { useCapture } from './CaptureContext';

// Desktop: collapses to an icon rail. Mobile: slides in as a drawer (parent controls `mobileOpen`).
export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const { openCapture } = useCapture();
  const showLabels = !collapsed || mobileOpen;

  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={onCloseMobile} aria-hidden />}
      <aside
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-line bg-surface transition-[width,transform] duration-200 lg:static lg:translate-x-0 ${collapsed ? 'lg:w-[76px]' : 'lg:w-[248px]'} ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className={`flex h-16 items-center ${showLabels ? 'justify-between px-5' : 'justify-center'}`}>
          <Logo compact={!showLabels} />
        </div>

        <div className="px-3">
          <button
            onClick={() => { openCapture(); onCloseMobile(); }}
            aria-label={showLabels ? undefined : 'Quick capture'}
            className={`flex w-full items-center gap-2 rounded-xl bg-accent py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-dark ${showLabels ? 'px-3.5' : 'justify-center'}`}
          >
            <Plus aria-hidden size={18} />{showLabels && 'Quick capture'}
          </button>
        </div>

        <nav aria-label="Main" className="mt-5 flex-1 space-y-1 px-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to} to={to} end={end} onClick={onCloseMobile}
              aria-label={showLabels ? undefined : label} title={showLabels ? undefined : label}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition-colors ${showLabels ? 'px-3.5' : 'justify-center'} ${isActive ? 'bg-accent-soft text-accent-dark' : 'text-muted hover:bg-black/[0.04] hover:text-ink'}`}
            >
              <Icon aria-hidden size={18} />{showLabels && label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden border-t border-line p-3 lg:block">
          <button
            onClick={onToggleCollapse}
            aria-expanded={!collapsed} aria-controls="app-sidebar"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`flex w-full items-center gap-3 rounded-xl py-2.5 text-sm font-semibold text-muted hover:bg-black/[0.04] hover:text-ink ${collapsed ? 'justify-center' : 'px-3.5'}`}
          >
            {collapsed ? <PanelLeftOpen aria-hidden size={18} /> : <PanelLeftClose aria-hidden size={18} />}
            {!collapsed && 'Collapse'}
          </button>
        </div>
      </aside>
    </>
  );
}
