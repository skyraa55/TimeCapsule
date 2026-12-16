export function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Number((bytes / 1024).toFixed(1))} KB`;
  return `${Number((bytes / (1024 * 1024)).toFixed(1))} MB`;
}

// Same rules as the server: lower-case, no commas or #, 1-30 characters.
export function normalizeTag(raw = '') {
  return raw.trim().replace(/^#+/, '').replace(/[,#]/g, '').trim().toLowerCase().slice(0, 30);
}
