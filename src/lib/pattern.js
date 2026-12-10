// Safe pattern compilation. A pattern is either "/regex/flags" or a literal (case-insensitive).
const MAX_LEN = 300;

export function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function compilePattern(p) {
  if (typeof p !== 'string') return null;
  const src = p.trim();
  if (!src || src.length > MAX_LEN) return null;
  try {
    const m = /^\/(.+)\/([a-z]*)$/s.exec(src);
    if (m) return new RegExp(m[1], m[2].replace(/[gy]/g, ''));
    return new RegExp(escapeRegExp(src).replace(/\s+/g, '\\s+'), 'i');
  } catch {
    return null;
  }
}
