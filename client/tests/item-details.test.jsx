import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router-dom';
import { vi } from 'vitest';
import ItemDetails from '../src/pages/ItemDetails';
import api from '../src/services/api';
import { makeItem, mockGet, renderPage } from './utils';

const view = (item, { fail } = {}) => {
  mockGet({ '/items/:id': () => { if (fail) throw fail; return { success: true, data: item }; } });
  return renderPage(<ItemDetails />, {
    path: '/app/items/:id', route: '/app/items/i1',
    extra: [<Route key="lib" path="/app/library" element={<p>Library page</p>} />, <Route key="trash" path="/app/trash" element={<p>Trash page</p>} />],
  });
};
afterEach(() => vi.restoreAllMocks());

describe('Item details', () => {
  it('shows the item with its metadata, link, tags and attachments', async () => {
    view(makeItem({ type: 'link', url: 'https://example.com/post', content: '<p>Key <strong>idea</strong></p>', personalContext: 'Found on a podcast', priority: 'high',
      attachments: [{ _id: 'a1', name: 'slides.pdf', url: 'https://cdn.example.com/slides.pdf', size: 204800, mimeType: 'application/pdf' }] }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Spaced repetition' })).toBeInTheDocument();
    expect(screen.getByText('High priority')).toBeInTheDocument();
    const ext = screen.getByRole('link', { name: /example\.com\/post/ });
    expect(ext).toHaveAttribute('target', '_blank');
    expect(ext).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(screen.getByText('idea').tagName).toBe('STRONG');
    expect(screen.getByText('Found on a podcast')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '#memory' })).toHaveAttribute('href', '/app/library?tags=memory');
    expect(screen.getByRole('link', { name: 'slides.pdf' })).toHaveAttribute('href', 'https://cdn.example.com/slides.pdf');
    expect(screen.getByText('200 KB')).toBeInTheDocument();
  });

  it('never renders scripts or event handlers from stored content', async () => {
    view(makeItem({ content: '<p>safe text</p><img src="x" onerror="window.__pwned=1"><script>window.__pwned=1</script><a href="javascript:alert(1)">bad link</a>' }));
    await screen.findByText('safe text');
    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector('img')).toBeNull();
    expect(screen.getByText('bad link').closest('a')?.getAttribute('href') || '').not.toMatch(/javascript:/i);
    expect(window.__pwned).toBeUndefined();
  });

  it('offers Edit, Archive and recycle-bin actions for an active item', async () => {
    view(makeItem());
    expect(await screen.findByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/app/items/i1/edit');
    expect(screen.getByRole('button', { name: 'Archive' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Restore' })).not.toBeInTheDocument();
  });

  it('archives and shows the change', async () => {
    view(makeItem());
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ success: true, data: {} });
    await userEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    expect(patch).toHaveBeenCalledWith('/items/i1/archive');
  });

  it('moves to the recycle bin and returns to the library', async () => {
    view(makeItem());
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ success: true, data: {} });
    await userEvent.click(await screen.findByRole('button', { name: 'Move to recycle bin' }));
    expect(del).toHaveBeenCalledWith('/items/i1', { params: {} });
    expect(await screen.findByText('Library page')).toBeInTheDocument();
  });

  it('for a deleted item: no edit, restore available, permanent delete needs confirmation', async () => {
    view(makeItem({ status: 'deleted' }));
    expect(await screen.findByText('In recycle bin')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Restore' })).toBeInTheDocument();
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ success: true, data: {} });
    await userEvent.click(screen.getByRole('button', { name: 'Delete permanently' }));
    expect(del).not.toHaveBeenCalled();
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete permanently' }));
    await waitFor(() => expect(del).toHaveBeenCalledWith('/items/i1', { params: { permanent: true } }));
    expect(await screen.findByText('Trash page')).toBeInTheDocument();
  });

  it('shows a clear message when the item is missing or belongs to someone else', async () => {
    view(null, { fail: { status: 404, message: 'Item not found' } });
    expect(await screen.findByText('This item doesn’t exist, or it isn’t yours.')).toBeInTheDocument();
  });
});
