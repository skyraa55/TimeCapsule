import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { Route } from 'react-router-dom';
import Library from '../src/pages/Library';
import api from '../src/services/api';
import { itemCalls, makeItem, mockGet, renderPage } from './utils';

const page = (items, meta = { page: 1, limit: 12, total: items.length, totalPages: 1 }) => () => ({ success: true, data: items, meta });
const view = (mode = 'library', route) => renderPage(<Library mode={mode} />, { path: `/app/${mode}`, route: route || `/app/${mode}` });
afterEach(() => vi.restoreAllMocks());

describe('Library', () => {
  it('lists items with a link to each, and asks for the right status', async () => {
    const get = mockGet({ '/items': page([makeItem(), makeItem({ _id: 'i2', title: 'Docker notes', tags: [] })]) });
    view();
    const link = await screen.findByRole('link', { name: 'Spaced repetition' });
    expect(link).toHaveAttribute('href', '/app/items/i1');
    expect(screen.getByText('2 items')).toBeInTheDocument();
    expect(itemCalls(get)[0]).toMatchObject({ status: 'active', page: 1, sort: '-createdAt' });
  });

  it('searches after a short pause and keeps the query in the URL', async () => {
    const get = mockGet({ '/items': page([makeItem()]) });
    view();
    await screen.findByRole('link', { name: 'Spaced repetition' });
    await userEvent.type(screen.getByRole('searchbox', { name: /Search titles/ }), 'graph ql');
    await waitFor(() => expect(itemCalls(get).at(-1).q).toBe('graph ql'));
    expect(await screen.findByText(/matching “graph ql”/)).toBeInTheDocument();
  });

  it('applies filters and sorting through the API', async () => {
    const get = mockGet({ '/items': page([makeItem()]) });
    view();
    await screen.findByRole('link', { name: 'Spaced repetition' });
    await userEvent.selectOptions(screen.getByLabelText('Type'), 'idea');
    await waitFor(() => expect(itemCalls(get).at(-1).type).toBe('idea'));
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'high');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'c1');
    await userEvent.selectOptions(screen.getByLabelText('Tag'), 'react');
    await userEvent.selectOptions(screen.getByLabelText('Sort by'), 'reminderAt');
    await waitFor(() => expect(itemCalls(get).at(-1)).toMatchObject({ type: 'idea', priority: 'high', category: 'c1', tags: 'react', sort: 'reminderAt' }));
  });

  it('starts from filters present in the URL (shareable links) and can clear them', async () => {
    const get = mockGet({ '/items': (u, cfg) => page(cfg.params.tags ? [] : [makeItem()])() });
    view('library', '/app/library?tags=react');
    expect(await screen.findByText('No matches')).toBeInTheDocument();
    expect(itemCalls(get)[0].tags).toBe('react');
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear search and filters' })[0]);
    expect(await screen.findByRole('link', { name: 'Spaced repetition' })).toBeInTheDocument();
  });

  it('goes to the next page', async () => {
    const get = mockGet({ '/items': (u, cfg) => page([makeItem({ title: `Page ${cfg.params.page}` })], { page: cfg.params.page, limit: 12, total: 30, totalPages: 3 })() });
    view();
    await screen.findByText('Page 1');
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Next/ }));
    expect(await screen.findByText('Page 2')).toBeInTheDocument();
    expect(itemCalls(get).at(-1).page).toBe(2);
  });

  it('shows friendly empty and error states', async () => {
    mockGet({ '/items': page([]) });
    view();
    expect(await screen.findByText('Your library is empty')).toBeInTheDocument();
    vi.restoreAllMocks();
    mockGet({ '/items': () => { throw { message: 'Cannot reach the server' }; } });
    view();
    expect(await screen.findAllByText('Cannot reach the server')).not.toHaveLength(0);
  });

  it('archives an item and refreshes the list', async () => {
    let items = [makeItem()];
    mockGet({ '/items': () => page(items)() });
    const patch = vi.spyOn(api, 'patch').mockImplementation(async () => { items = []; return { success: true, data: {} }; });
    view();
    await userEvent.click(await screen.findByRole('button', { name: 'Archive “Spaced repetition”' }));
    expect(patch).toHaveBeenCalledWith('/items/i1/archive');
    expect(await screen.findByText('Your library is empty')).toBeInTheDocument();
  });

  it('moves an item to the recycle bin without a confirmation (it is reversible)', async () => {
    mockGet({ '/items': page([makeItem()]) });
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ success: true, data: {} });
    view();
    await userEvent.click(await screen.findByRole('button', { name: /Move “Spaced repetition” to recycle bin/ }));
    expect(del).toHaveBeenCalledWith('/items/i1', { params: {} });
  });
});

describe('Archive and recycle bin', () => {
  it('archive asks for archived items and restores them', async () => {
    const get = mockGet({ '/items': page([makeItem({ status: 'archived' })]) });
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ success: true, data: {} });
    view('archive');
    await userEvent.click(await screen.findByRole('button', { name: 'Restore “Spaced repetition”' }));
    expect(itemCalls(get)[0].status).toBe('archived');
    expect(patch).toHaveBeenCalledWith('/items/i1/restore');
  });

  it('only deletes permanently after confirmation', async () => {
    const get = mockGet({ '/items': page([makeItem({ status: 'deleted' })]) });
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ success: true, data: {} });
    view('trash');
    await userEvent.click(await screen.findByRole('button', { name: /Delete “Spaced repetition” permanently/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete permanently?' });
    expect(del).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(del).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: /Delete “Spaced repetition” permanently/ }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete permanently' }));
    await waitFor(() => expect(del).toHaveBeenCalledWith('/items/i1', { params: { permanent: true } }));
    expect(itemCalls(get)[0].status).toBe('deleted');
  });

  it('shows an empty state for each', async () => {
    mockGet({ '/items': page([]) });
    view('trash');
    expect(await screen.findByText('The recycle bin is empty')).toBeInTheDocument();
  });
});
