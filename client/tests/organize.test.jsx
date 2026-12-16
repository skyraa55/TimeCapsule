import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import Organize from '../src/pages/Organize';
import api from '../src/services/api';
import { mockGet, renderPage } from './utils';

const CATS = [{ _id: 'c1', name: 'Learning', color: '#8174D9', itemCount: 2 }, { _id: 'c2', name: 'Work', color: '#4F8EF7', itemCount: 0 }];
const TAGS = [{ _id: 't1', name: 'react', itemCount: 3 }, { _id: 't2', name: 'js', itemCount: 1 }];
const view = () => { mockGet({ '/categories': () => ({ success: true, data: CATS }), '/tags': () => ({ success: true, data: TAGS }) }); return renderPage(<Organize />, { path: '/app/organize' }); };
afterEach(() => vi.restoreAllMocks());

describe('Categories and tags', () => {
  it('lists both with counts and links into the library', async () => {
    view();
    expect(await screen.findByRole('link', { name: 'Learning' })).toHaveAttribute('href', '/app/library?category=c1');
    expect(screen.getByText('2 items')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '#react' })).toHaveAttribute('href', '/app/library?tags=react');
    expect(screen.getByText('3 items')).toBeInTheDocument();
  });

  it('adds a category and shows duplicate-name errors from the server', async () => {
    view();
    const post = vi.spyOn(api, 'post').mockResolvedValueOnce({ success: true, data: {} }).mockRejectedValueOnce({ status: 409, message: 'You already have a category with this name' });
    await userEvent.type(await screen.findByLabelText('New category name'), 'Finance');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/categories', { name: 'Finance', color: '#8174D9' }));
    await userEvent.type(screen.getByLabelText('New category name'), 'Work');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(await screen.findByText('You already have a category with this name')).toBeInTheDocument();
  });

  it('will not add a blank category', async () => {
    view();
    const post = vi.spyOn(api, 'post');
    await userEvent.click(await screen.findByRole('button', { name: 'Add' }));
    expect(await screen.findByText('Enter a category name')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('renames a category inline', async () => {
    view();
    const put = vi.spyOn(api, 'put').mockResolvedValue({ success: true, data: {} });
    await userEvent.click(await screen.findByRole('button', { name: 'Rename Work' }));
    const input = screen.getByLabelText('New name for Work');
    await userEvent.clear(input);
    await userEvent.type(input, 'Career');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(put).toHaveBeenCalledWith('/categories/c2', { name: 'Career', color: '#4F8EF7' }));
  });

  it('confirms before deleting a category and explains items are kept', async () => {
    view();
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ success: true, data: {} });
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Learning' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete category?' });
    expect(dialog).toHaveTextContent('Its 2 items stay in your library');
    expect(del).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete category' }));
    await waitFor(() => expect(del).toHaveBeenCalledWith('/categories/c1'));
  });

  it('renames a tag and reports a merge', async () => {
    view();
    const put = vi.spyOn(api, 'put').mockResolvedValue({ success: true, data: { tag: { name: 'react' }, merged: true } });
    await userEvent.click(await screen.findByRole('button', { name: 'Rename js' }));
    const input = screen.getByLabelText('New name for js');
    await userEvent.clear(input);
    await userEvent.type(input, 'react');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(put).toHaveBeenCalledWith('/tags/t2', { name: 'react' }));
    expect(await screen.findByText('Merged into #react')).toBeInTheDocument();
  });

  it('shows the server error inline when a tag rename is rejected', async () => {
    view();
    vi.spyOn(api, 'put').mockRejectedValue({ status: 400, message: 'Tags cannot contain commas or #' });
    await userEvent.click(await screen.findByRole('button', { name: 'Rename js' }));
    await userEvent.type(screen.getByLabelText('New name for js'), ',');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Tags cannot contain commas or #')).toBeInTheDocument();
  });

  it('deletes a tag after confirmation', async () => {
    view();
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ success: true, data: {} });
    await userEvent.click(await screen.findByRole('button', { name: 'Delete react' }));
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Delete tag?' })).getByRole('button', { name: 'Delete tag' }));
    await waitFor(() => expect(del).toHaveBeenCalledWith('/tags/t1'));
  });
});
