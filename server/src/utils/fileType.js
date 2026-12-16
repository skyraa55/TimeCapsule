// Detects the real file type from the first bytes ("magic numbers"). The browser-supplied
// Content-Type and file extension are NOT trusted: they are trivial to fake.
// SVG is deliberately unsupported (it can carry scripts).
const MAX_SNIFF = 1024;

function detect(buf) {
  if (!buf || buf.length < 4) return null;
  const startsWith = (...bytes) => bytes.every((b, i) => buf[i] === b);
  if (buf.slice(0, 5).toString('latin1') === '%PDF-') return { mime: 'application/pdf', ext: 'pdf' };
  if (startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return { mime: 'image/png', ext: 'png' };
  if (startsWith(0xff, 0xd8, 0xff)) return { mime: 'image/jpeg', ext: 'jpg' };
  const head6 = buf.slice(0, 6).toString('latin1');
  if (head6 === 'GIF87a' || head6 === 'GIF89a') return { mime: 'image/gif', ext: 'gif' };
  if (buf.length >= 12 && buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WEBP') {
    return { mime: 'image/webp', ext: 'webp' };
  }
  // Plain text: no NUL bytes and valid UTF-8 in the first chunk.
  const sample = buf.slice(0, MAX_SNIFF);
  // Anything that looks like markup (SVG, HTML, XML) is refused: it could carry scripts
  // if a storage/CDN provider decided to serve it as a web page or image.
  if (/<\s*(svg|script|html|iframe|!doctype|\?xml)/i.test(sample.toString('utf8'))) return null;
  if (!sample.includes(0)) {
    try {
      new TextDecoder('utf-8', { fatal: true }).decode(sample);
      return { mime: 'text/plain', ext: 'txt' };
    } catch (e) { /* truncated multi-byte char at the boundary is fine; anything else is binary */
      const trimmed = sample.slice(0, sample.length - 3);
      try { new TextDecoder('utf-8', { fatal: true }).decode(trimmed); return { mime: 'text/plain', ext: 'txt' }; } catch (e2) { return null; }
    }
  }
  return null;
}

module.exports = { detect };
