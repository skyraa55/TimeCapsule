import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { ProtectedRoute } from '../src/components/ProtectedRoute';
import { CaptureProvider } from '../src/components/CaptureContext';
import api from '../src/services/api';

export const USER = {
  _id: 'u1', name: 'Ada Lovelace', email: 'ada@example.com', role: 'user',
  preferences: { timezone: 'UTC', theme: 'light', dailyRediscovery: true, defaultReminderTime: '09:00' },
};

export function renderApp(ui, { route = '/', signedIn = false } = {}) {
  if (signedIn) localStorage.setItem('tc_token', 'test-token');
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider><AuthProvider>{ui}</AuthProvider></ToastProvider>
    </MemoryRouter>
  );
}

// Renders a page exactly as the app does: behind the auth guard and inside the capture provider.
// `extra` adds sibling routes (e.g. a marker page to detect navigation).
export function renderPage(element, { path = '/app', route = path, extra = null } = {}) {
  return renderApp(
    <Routes>
      <Route element={<ProtectedRoute />}>
        <Route path={path} element={<CaptureProvider>{element}</CaptureProvider>} />
        {extra}
      </Route>
    </Routes>,
    { route, signedIn: true }
  );
}

// Routes GET requests to handlers by URL; /auth/me and /categories|/tags have sensible defaults.
export function mockGet(handlers = {}) {
  const defaults = {
    '/auth/me': () => ({ success: true, data: { user: USER } }),
    '/categories': () => ({ success: true, data: [{ _id: 'c1', name: 'Learning', color: '#8174D9', itemCount: 2 }] }),
    '/tags': () => ({ success: true, data: [{ _id: 't1', name: 'react', itemCount: 2 }] }),
  };
  const table = { ...defaults, ...handlers };
  return vi.spyOn(api, 'get').mockImplementation(async (url, cfg) => {
    const fn = table[url] || Object.entries(table).find(([k]) => k.includes(':') && new RegExp(`^${k.replace(/:[^/]+/g, '[^/]+')}$`).test(url))?.[1];
    if (!fn) throw new Error(`unexpected GET ${url}`);
    return fn(url, cfg);
  });
}

export const makeItem = (over = {}) => ({
  _id: 'i1', title: 'Spaced repetition', type: 'note', status: 'active', priority: 'medium', tags: ['memory'], attachments: [],
  category: { _id: 'c1', name: 'Learning' }, description: 'Why intervals matter', content: '', personalContext: '', related: [],
  createdAt: new Date(Date.now() - 3 * 86400000).toISOString(), updatedAt: new Date(Date.now() - 3 * 86400000).toISOString(), ...over,
});

export const itemCalls = (spy) => spy.mock.calls.filter((c) => c[0] === '/items').map((c) => c[1]?.params || {});
