// Minimal Atlassian Document Format helpers (pure, no Forge imports).

/** Flatten an ADF document into text lines (one per block / hard break). */
export function adfToLines(node) {
  const lines = [];
  let buf = '';
  const flush = () => {
    if (buf.trim().length) lines.push(buf.trim());
    buf = '';
  };
  const walk = (n) => {
    if (!n) return;
    if (n.type === 'text') { buf += n.text ?? ''; return; }
    if (n.type === 'hardBreak') { flush(); return; }
    if (n.type === 'inlineCard' && n.attrs?.url) { buf += n.attrs.url; return; }
    if (n.type === 'mention') { buf += n.attrs?.text ?? ''; return; }
    const children = n.content ?? [];
    const isBlock = ['paragraph', 'heading', 'listItem', 'codeBlock', 'tableCell', 'tableHeader', 'blockquote'].includes(n.type);
    if (isBlock) flush();
    children.forEach(walk);
    if (isBlock) flush();
  };
  walk(node);
  flush();
  return lines;
}

export function adfToText(node) {
  return adfToLines(node).join('\n');
}

/** Collect every node matching the predicate. */
export function findNodes(node, predicate, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (predicate(node)) out.push(node);
  (node.content ?? []).forEach((c) => findNodes(c, predicate, out));
  return out;
}

/** Forge macros appear in ADF as `extension` / `bodiedExtension` nodes. */
export function findMacroNodes(adf, macroKey) {
  return findNodes(
    adf,
    (n) =>
      (n.type === 'extension' || n.type === 'bodiedExtension') &&
      typeof n.attrs?.extensionKey === 'string' &&
      n.attrs.extensionKey.includes(macroKey),
  );
}

/** Build a simple ADF doc from plain-text paragraphs. */
export function textToAdf(text) {
  const paragraphs = String(text ?? '').split(/\n{2,}/);
  return {
    version: 1,
    type: 'doc',
    content: paragraphs.map((p) => ({
      type: 'paragraph',
      content: p.split('\n').flatMap((line, i, arr) => {
        const parts = [{ type: 'text', text: line || ' ' }];
        if (i < arr.length - 1) parts.push({ type: 'hardBreak' });
        return parts;
      }),
    })),
  };
}
