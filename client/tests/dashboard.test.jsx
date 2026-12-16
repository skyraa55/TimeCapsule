import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { renderApp, USER } from './utils';
import Dashboard from '../src/pages/Dashboard';
import { ProtectedRoute } from '../src/components/ProtectedRoute';
import { CaptureProvider } from '../src/components/CaptureContext';
import api from '../src/services/api';

const item = (over = {}) => ({
  _id: 'i1', title: 'Spaced repetition', type: 'note', tags: ['memory'], category: { _id: 'c1', name: 'Learning' },
  description: 'Why intervals matter', createdAt: new Date(Date.now() - 42 * 86400000).toISOString(), ...over,
});
const OVERVIEW = { totalItems: 8, archivedItems: 1, reviewedItems: 2, dueForReview: 6, savedThisWeek: 3, reviewsThisWeek: 0, reviewCompletionRate: 25 };
const ACTIVITY = Array.from({ length: 7 }, (_, i) => ({ date: `2026-03-0${i + 1}`, saved: i === 6 ? 2 : 0, reviewed: 0 }));

function mockApi({ rediscover = [item()], recent = [item()], failRediscover = false } = {}) {
  vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/auth/me') return { success: true, data: { user: USER } };
    if (url === '/analytics/overview') return { success: true, data: OVERVIEW };
    if (url === '/analytics/activity') return { success: true, data: ACTIVITY };
    if (url === '/items/rediscover') { if (failRediscover) throw { message: 'Cannot reach the server' }; return { success: true, data: rediscover }; }
    if (url === '/items') return { success: true, data: recent };
    if (url === '/categories') return { success: true, data: [{ _id: 'c1', name: 'Learning' }] };
    throw new Error(`unexpected GET ${url}`);
  });
}
// Rendered behind ProtectedRoute exactly as in the real app (the user is loaded before the page mounts).
const view = () => renderApp(
  <Routes>
    <Route element={<ProtectedRoute />}>
      <Route path="/app" element={<CaptureProvider><Dashboard /></CaptureProvider>} />
    </Route>
  </Routes>,
  { signedIn: true, route: '/app' }
);

afterEach(() => vi.restoreAllMocks());

describe('Dashboard', () => {
  it('greets the user and shows live stats', async () => {
    mockApi();
    view();
    expect(await screen.findByRole('heading', { level: 1, name: /Ada$/ })).toBeInTheDocument();
    const stats = await screen.findByRole('region', { name: 'Library statistics' });
    expect(within(stats).getByText('8')).toBeInTheDocument();
    expect(within(stats).getByText('3 added this week')).toBeInTheDocument();
    expect(await screen.findByText('6 items are waiting for you.')).toBeInTheDocument();
  });

  it('leads each rediscovery card with how long ago it was saved', async () => {
    mockApi();
    view();
    expect(await screen.findByText('You saved this 6 weeks ago')).toBeInTheDocument();
    const section = screen.getByRole('region', { name: 'Rediscover today' });
    expect(within(section).getByRole('heading', { name: 'Spaced repetition' })).toBeInTheDocument();
  });

  it('hides a rediscovery item for a week via the API', async () => {
    mockApi();
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ success: true, data: {} });
    view();
    await userEvent.click(await screen.findByRole('button', { name: /Hide “Spaced repetition” for a week/ }));
    expect(patch).toHaveBeenCalledWith('/items/i1/dismiss');
    await waitFor(() => expect(screen.queryByText('You saved this 6 weeks ago')).not.toBeInTheDocument());
  });

  it('shows friendly empty states for a new user', async () => {
    mockApi({ rediscover: [], recent: [] });
    view();
    expect(await screen.findByText('Nothing to rediscover yet')).toBeInTheDocument();
    expect(await screen.findByText('Your library is empty')).toBeInTheDocument();
  });

  it('shows an error state with retry when a section fails to load', async () => {
    mockApi({ failRediscover: true });
    view();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Cannot reach the server');
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
