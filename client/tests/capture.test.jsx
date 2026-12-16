import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { renderApp, USER } from './utils';
import { CaptureProvider, useCapture } from '../src/components/CaptureContext';
import api from '../src/services/api';

function Opener() {
  const { openCapture, version } = useCapture();
  return <><button onClick={openCapture}>Open capture</button><span data-testid="version">{version}</span></>;
}
const view = () => renderApp(<CaptureProvider><Opener /></CaptureProvider>, { signedIn: true });

beforeEach(() => {
  vi.spyOn(api, 'get').mockImplementation(async (url) => (url === '/categories'
    ? { success: true, data: [{ _id: 'c1', name: 'Learning' }] }
    : { success: true, data: { user: USER } }));
});
afterEach(() => vi.restoreAllMocks());

describe('Quick capture', () => {
  it('opens as an accessible dialog and closes with Escape', async () => {
    view();
    await userEvent.click(screen.getByRole('button', { name: 'Open capture' }));
    expect(await screen.findByRole('dialog', { name: 'Quick capture' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('refuses to save an empty capture', async () => {
    const post = vi.spyOn(api, 'post');
    view();
    await userEvent.click(screen.getByRole('button', { name: 'Open capture' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Save item' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Add a title, some text, or a link');
    expect(post).not.toHaveBeenCalled();
  });

  it('requires a link for link items', async () => {
    view();
    await userEvent.click(screen.getByRole('button', { name: 'Open capture' }));
    await userEvent.click(await screen.findByLabelText('Link'));
    await userEvent.type(screen.getByLabelText('Title'), 'Docs');
    await userEvent.click(screen.getByRole('button', { name: 'Save item' }));
    expect(await screen.findByText('Add the link you want to keep')).toBeInTheDocument();
  });

  it('saves with only a title, then closes and tells the page to refresh', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ success: true, data: { _id: 'new' } });
    view();
    await userEvent.click(screen.getByRole('button', { name: 'Open capture' }));
    await userEvent.type(await screen.findByLabelText('Title'), 'Read about CRDTs');
    await userEvent.click(screen.getByRole('button', { name: 'Save item' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(post).toHaveBeenCalledWith('/items', { type: 'note', priority: 'medium', title: 'Read about CRDTs' });
    expect(screen.getByTestId('version')).toHaveTextContent('1');
    expect(await screen.findByText('Saved to your library')).toBeInTheDocument();
  });

  it('sends tags, category and escaped note text from the advanced options', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ success: true, data: {} });
    view();
    await userEvent.click(screen.getByRole('button', { name: 'Open capture' }));
    await userEvent.type(await screen.findByLabelText('Title'), 'Tagged');
    await userEvent.type(screen.getByLabelText('Notes'), 'a <b>bold</b> idea');
    await userEvent.click(screen.getByRole('button', { name: /More options/ }));
    await userEvent.selectOptions(await screen.findByLabelText('Category'), 'c1');
    await userEvent.type(screen.getByLabelText('Tags'), 'react, interview');
    await userEvent.click(screen.getByRole('button', { name: 'Save item' }));
    await waitFor(() => expect(post).toHaveBeenCalled());
    expect(post.mock.calls[0][1]).toMatchObject({
      title: 'Tagged', category: 'c1', tags: ['react', 'interview'], content: '<p>a &lt;b&gt;bold&lt;/b&gt; idea</p>',
    });
  });

  it('shows the server error and stays open when saving fails', async () => {
    vi.spyOn(api, 'post').mockRejectedValue({ status: 500, message: 'Something went wrong' });
    view();
    await userEvent.click(screen.getByRole('button', { name: 'Open capture' }));
    await userEvent.type(await screen.findByLabelText('Title'), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Save item' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
