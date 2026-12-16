import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TagInput from '../src/components/TagInput';
import SafeHtml from '../src/components/SafeHtml';

function Harness({ initial = [], max }) {
  const [tags, setTags] = useState(initial);
  return <TagInput value={tags} onChange={setTags} max={max} suggestions={['react']} />;
}

describe('TagInput', () => {
  it('adds on Enter and on comma, normalising case, # and whitespace', async () => {
    render(<Harness />);
    const input = screen.getByLabelText('Tags');
    await userEvent.type(input, '#React{Enter}');
    await userEvent.type(input, '  Node JS ,');
    expect(screen.getByText('#react')).toBeInTheDocument();
    expect(screen.getByText('#node js')).toBeInTheDocument();
  });

  it('ignores duplicates and blanks', async () => {
    render(<Harness initial={['a']} />);
    const input = screen.getByLabelText('Tags');
    await userEvent.type(input, 'A{Enter}   {Enter}');
    expect(screen.getAllByRole('button', { name: /Remove tag/ })).toHaveLength(1);
  });

  it('removes with the button and with Backspace on an empty box', async () => {
    render(<Harness initial={['a', 'b', 'c']} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remove tag b' }));
    await userEvent.click(screen.getByLabelText('Tags'));
    await userEvent.keyboard('{Backspace}');
    expect(screen.queryByText('#c')).not.toBeInTheDocument();
    expect(screen.getByText('#a')).toBeInTheDocument();
  });

  it('stops at the maximum', async () => {
    render(<Harness initial={['a', 'b']} max={2} />);
    await userEvent.type(screen.getByLabelText('Tags'), 'c{Enter}');
    expect(screen.queryByText('#c')).not.toBeInTheDocument();
  });
});

describe('SafeHtml', () => {
  it('keeps formatting but strips scripts, handlers and unsafe links', () => {
    const { container } = render(<SafeHtml html={'<h2>Title</h2><p onclick="x()">Hi <em>there</em></p><script>1</script><iframe src="https://evil.test"></iframe><a href="javascript:alert(1)">x</a><a href="https://ok.test">ok</a>'} />);
    expect(container.querySelector('h2')).toHaveTextContent('Title');
    expect(container.querySelector('em')).toBeInTheDocument();
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('iframe')).toBeNull();
    expect(container.querySelector('[onclick]')).toBeNull();
    const links = [...container.querySelectorAll('a')];
    expect(links.every((a) => !/^javascript:/i.test(a.getAttribute('href') || ''))).toBe(true);
    const ok = links.find((a) => a.textContent === 'ok');
    expect(ok).toHaveAttribute('rel', 'noopener noreferrer');
    expect(ok).toHaveAttribute('target', '_blank');
  });
});
