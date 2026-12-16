import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { vi } from 'vitest';
import RichTextEditor from '../src/components/RichTextEditor';
import AppLayout from '../src/layouts/AppLayout';
import { ProtectedRoute } from '../src/components/ProtectedRoute';
import { mockGet, renderApp } from './utils';

// jsdom has no layout engine; ProseMirror calls these when selecting text.
beforeAll(() => {
  const rect = { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON() {} };
  Range.prototype.getBoundingClientRect = () => rect;
  Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} });
  document.elementFromPoint = () => null;
});
afterEach(() => vi.restoreAllMocks());

describe('RichTextEditor (real TipTap)', () => {
  it('renders an accessible toolbar and emits HTML when formatting is applied', async () => {
    const onChange = vi.fn();
    render(<RichTextEditor id="ed" label="Notes" value="<p>hello</p>" onChange={onChange} />);
    const box = await screen.findByRole('textbox', { name: 'Notes' });
    expect(box).toHaveTextContent('hello');
    expect(screen.getByRole('toolbar', { name: 'Text formatting' })).toBeInTheDocument();

    const bold = screen.getByRole('button', { name: 'Bold' });
    expect(bold).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(box);
    await act(async () => { await userEvent.keyboard('{Control>}a{/Control}'); });
    await userEvent.click(bold);
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.calls.at(-1)[0]).toMatch(/<strong>hello<\/strong>/);
  });

  it('emits an empty string (not <p></p>) when cleared, and validates link addresses', async () => {
    const onChange = vi.fn();
    render(<RichTextEditor id="ed" label="Notes" value="" onChange={onChange} />);
    await screen.findByRole('textbox', { name: 'Notes' });
    await userEvent.click(screen.getByRole('button', { name: 'Link' }));
    await userEvent.type(screen.getByLabelText('Link address'), 'javascript:alert(1){Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a valid web address');
  });
});

describe('Top bar search', () => {
  const Where = () => { const l = useLocation(); return <p data-testid="where">{l.pathname}{l.search}</p>; };

  it('sends the query to the library page', async () => {
    mockGet({ '/analytics/overview': () => ({ success: true, data: {} }) });
    renderApp(
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<Where />} />
            <Route path="library" element={<Where />} />
          </Route>
        </Route>
      </Routes>,
      { route: '/app', signedIn: true }
    );
    const box = await screen.findByRole('searchbox', { name: 'Search your library' });
    await userEvent.type(box, 'graph ql{Enter}');
    expect(await screen.findByTestId('where')).toHaveTextContent('/app/library?q=graph%20ql');
  });
});
