import { useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Bold, Code, Heading2, Italic, Link2, List, ListOrdered, Quote, Strikethrough, Unlink } from 'lucide-react';

function ToolButton({ label, active, onClick, children, disabled }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label} aria-pressed={active}
      className={`grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-black/[0.05] hover:text-ink disabled:opacity-40 ${active ? 'bg-accent-soft text-accent-dark' : ''}`}>
      {children}
    </button>
  );
}

// Output is HTML limited to what the server allows (p, headings, lists, quotes, code, links, bold/italic/strike).
export default function RichTextEditor({ id, label = 'Content', value, onChange, placeholder = 'Write your notes…' }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [linkError, setLinkError] = useState('');

  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false, autolink: true } })],
    content: value || '',
    editorProps: {
      attributes: { ...(id ? { id } : {}), role: 'textbox', 'aria-multiline': 'true', 'aria-label': label, 'data-placeholder': placeholder },
    },
    onUpdate: ({ editor: ed }) => onChange(ed.isEmpty ? '' : ed.getHTML()),
  });

  if (!editor) return <div className="h-48 animate-pulse rounded-xl bg-ink/[0.05]" aria-hidden />;

  const applyLink = (e) => {
    e.preventDefault();
    const href = url.trim();
    if (!/^https?:\/\/\S+$/i.test(href)) { setLinkError('Enter a valid web address starting with http:// or https://'); return; }
    editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
    setUrl(''); setLinkError(''); setLinkOpen(false);
  };

  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <div className="editor-surface overflow-hidden rounded-xl border border-line bg-surface focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25">
        <div role="toolbar" aria-label="Text formatting" className="flex flex-wrap items-center gap-0.5 border-b border-line bg-canvas/70 px-2 py-1.5">
          <ToolButton label="Bold" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={16} /></ToolButton>
          <ToolButton label="Italic" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={16} /></ToolButton>
          <ToolButton label="Strikethrough" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough size={16} /></ToolButton>
          <ToolButton label="Heading" active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={16} /></ToolButton>
          <ToolButton label="Bulleted list" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={16} /></ToolButton>
          <ToolButton label="Numbered list" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={16} /></ToolButton>
          <ToolButton label="Quote" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={16} /></ToolButton>
          <ToolButton label="Code" active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()}><Code size={16} /></ToolButton>
          {editor.isActive('link')
            ? <ToolButton label="Remove link" active onClick={() => editor.chain().focus().unsetLink().run()}><Unlink size={16} /></ToolButton>
            : <ToolButton label="Link" active={linkOpen} onClick={() => setLinkOpen((o) => !o)}><Link2 size={16} /></ToolButton>}
        </div>
        {linkOpen && (
          <form onSubmit={applyLink} className="flex items-center gap-2 border-b border-line bg-canvas/70 px-3 py-2">
            <input autoFocus value={url} onChange={(e) => { setUrl(e.target.value); setLinkError(''); }} aria-label="Link address" placeholder="https://…" className="field-input !py-1.5" />
            <button type="submit" className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-white">Apply</button>
          </form>
        )}
        {linkOpen && linkError && <p role="alert" className="border-b border-line bg-danger-soft px-3 py-1.5 text-sm text-danger">{linkError}</p>}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
