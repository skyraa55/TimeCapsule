import { useMemo } from 'react';
import DOMPurify from 'dompurify';

// The server already sanitises rich text on write. This is a second layer on read, so a
// stray unsafe value in the database could never run script in the browser.
// Every link that survives sanitising opens in a new tab without access to this page (anti-tabnabbing).
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A' && node.getAttribute('href')) {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

export default function SafeHtml({ html, className = '' }) {
  const clean = useMemo(
    () => DOMPurify.sanitize(html || '', { USE_PROFILES: { html: true }, FORBID_TAGS: ['style', 'form', 'input', 'img'], ADD_ATTR: ['target'] }),
    [html]
  );
  return <div className={`rich ${className}`} dangerouslySetInnerHTML={{ __html: clean }} />;
}
