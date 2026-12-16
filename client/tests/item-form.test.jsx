import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router-dom';
import { vi } from 'vitest';
import ItemForm from '../src/pages/ItemForm';
import api from '../src/services/api';
import { makeItem, mockGet, renderPage } from './utils';

// The real TipTap editor needs a browser layout engine; here a plain textarea stands in for it.
vi.mock('../src/components/RichTextEditor', () => ({
  default: ({ id, value, onChange, label }) => <textarea id={id} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />,
}));

const Marker = () => <p>Details page</p>;
const extra = [<Route key="d" path="/app/items/:id" element={<Marker />} />];
const create = () => renderPage(<ItemForm mode="create" />, { path: '/app/items/new', extra });
const edit = (item) => {
  mockGet({ '/items/:id': () => ({ success: true, data: item }) });
  return renderPage(<ItemForm mode="edit" />, { path: '/app/items/:id/edit', route: '/app/items/i1/edit', extra });
};
const pdf = (name = 'a.pdf', size = 100) => new File([new ArrayBuffer(size)], name, { type: 'application/pdf' });
afterEach(() => vi.restoreAllMocks());

describe('Create item', () => {
  it('refuses an empty form and a link item without a URL', async () => {
    mockGet();
    const post = vi.spyOn(api, 'post');
    create();
    await userEvent.click(await screen.findByRole('button', { name: 'Save item' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Add a title, some content, or a link');
    await userEvent.click(screen.getByLabelText(/^Link$/, { selector: 'input[type=radio]' }));
    await userEvent.type(screen.getByLabelText('Title'), 'Docs');
    await userEvent.click(screen.getByRole('button', { name: 'Save item' }));
    expect(await screen.findByText('Add the link you want to keep')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('saves only the filled fields and opens the new item', async () => {
    mockGet();
    const post = vi.spyOn(api, 'post').mockResolvedValue({ success: true, data: { _id: 'new1' } });
    create();
    await userEvent.type(await screen.findByLabelText('Title'), 'Read about CRDTs');
    await userEvent.type(screen.getByLabelText('Tags'), 'sync,distributed{Enter}');
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'high');
    await userEvent.click(screen.getByRole('button', { name: 'Save item' }));
    expect(await screen.findByText('Details page')).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith('/items', { title: 'Read about CRDTs', type: 'note', priority: 'high', tags: ['sync', 'distributed'] });
  });

  it('uploads queued files after the item is created, one at a time', async () => {
    mockGet();
    const post = vi.spyOn(api, 'post').mockResolvedValue({ success: true, data: { _id: 'new1' } });
    create();
    await userEvent.type(await screen.findByLabelText('Title'), 'With files');
    await userEvent.upload(document.getElementById('file-input'), [pdf('one.pdf'), pdf('two.pdf')]);
    expect(screen.getByText('one.pdf')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save item' }));
    await screen.findByText('Details page');
    const urls = post.mock.calls.map((c) => c[0]);
    expect(urls).toEqual(['/items', '/items/new1/attachments', '/items/new1/attachments']);
    expect(post.mock.calls[1][1].get('file').name).toBe('one.pdf');
  });

  it('rejects files over 5 MB and beyond five attachments before uploading anything', async () => {
    mockGet();
    create();
    await screen.findByLabelText('Title');
    await userEvent.upload(document.getElementById('file-input'), pdf('big.pdf', 5 * 1024 * 1024 + 1));
    expect(await screen.findByRole('alert')).toHaveTextContent('big.pdf is larger than 5 MB');
    await userEvent.upload(document.getElementById('file-input'), Array.from({ length: 6 }, (_, i) => pdf(`f${i}.pdf`)));
    expect(await screen.findByText(/up to 5 files/i)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Remove f/ })).toHaveLength(5);
  });

  it('keeps the item and says which file failed when an upload fails', async () => {
    mockGet();
    vi.spyOn(api, 'post').mockImplementation(async (url) => {
      if (url === '/items') return { success: true, data: { _id: 'new1' } };
      throw { status: 503, message: 'File uploads are not configured on this server' };
    });
    create();
    await userEvent.type(await screen.findByLabelText('Title'), 'With files');
    await userEvent.upload(document.getElementById('file-input'), pdf('one.pdf'));
    await userEvent.click(screen.getByRole('button', { name: 'Save item' }));
    expect(await screen.findByText('Details page')).toBeInTheDocument();
    expect(await screen.findByText(/one\.pdf: File uploads are not configured/)).toBeInTheDocument();
  });

  it('shows server validation errors next to the right field', async () => {
    mockGet();
    vi.spyOn(api, 'post').mockRejectedValue({ status: 400, message: 'Validation failed', errors: [{ field: 'url', message: 'url must be a valid http(s) link' }] });
    create();
    await userEvent.type(await screen.findByLabelText('Title'), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Save item' }));
    expect(await screen.findByText('url must be a valid http(s) link')).toBeInTheDocument();
  });
});

describe('Edit item', () => {
  it('loads the existing values and saves changes with PUT', async () => {
    const put = vi.spyOn(api, 'put').mockResolvedValue({ success: true, data: { _id: 'i1' } });
    edit(makeItem({ title: 'Old title', url: 'https://example.com', tags: ['a', 'b'], content: '<p>body</p>', personalContext: 'ctx' }));
    const title = await screen.findByLabelText('Title');
    expect(title).toHaveValue('Old title');
    expect(screen.getByLabelText('Notes')).toHaveValue('<p>body</p>');
    expect(screen.getByRole('button', { name: 'Remove tag a' })).toBeInTheDocument();
    await userEvent.clear(title);
    await userEvent.type(title, 'New title');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Details page')).toBeInTheDocument();
    expect(put).toHaveBeenCalledWith('/items/i1', expect.objectContaining({ title: 'New title', url: 'https://example.com', tags: ['a', 'b'], category: 'c1' }));
  });

  it('does not allow an empty title', async () => {
    const put = vi.spyOn(api, 'put');
    edit(makeItem());
    const title = await screen.findByLabelText('Title');
    await userEvent.clear(title);
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('A title can’t be empty')).toBeInTheDocument();
    expect(put).not.toHaveBeenCalled();
  });

  it('removes an existing attachment immediately via the API', async () => {
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ success: true, data: {} });
    edit(makeItem({ attachments: [{ _id: 'a1', name: 'old.pdf', url: 'u', size: 1000 }] }));
    await userEvent.click(await screen.findByRole('button', { name: 'Remove old.pdf' }));
    expect(del).toHaveBeenCalledWith('/items/i1/attachments/a1');
    await waitFor(() => expect(screen.queryByText('old.pdf')).not.toBeInTheDocument());
  });

  it('blocks editing an item that is in the recycle bin', async () => {
    edit(makeItem({ status: 'deleted' }));
    expect(await screen.findByText(/Restore this item from the recycle bin/)).toBeInTheDocument();
  });
});
