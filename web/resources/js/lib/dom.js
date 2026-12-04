/**
 * Convert a CSS declaration string ("color: red; font-size: 12px") into a
 * React style object. Used for styles that change with state (selected cards,
 * progress bars, live status, etc.).
 */
const cache = new Map();

export function css(text) {
  if (!text) return undefined;
  const hit = cache.get(text);
  if (hit) return hit;

  const style = {};
  let depth = 0;
  let buf = "";
  const decls = [];
  for (const ch of text) {
    if (ch === "(") depth += 1;
    if (ch === ")") depth -= 1;
    if (ch === ";" && depth === 0) {
      decls.push(buf);
      buf = "";
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) decls.push(buf);

  for (const decl of decls) {
    const i = decl.indexOf(":");
    if (i === -1) continue;
    const prop = decl.slice(0, i).trim();
    const value = decl.slice(i + 1).trim();
    if (!prop) continue;
    const key = prop.startsWith("--")
      ? prop
      : prop.replace(/^-webkit-/, "Webkit-").replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    style[key] = value;
  }

  if (cache.size > 500) cache.clear();
  cache.set(text, style);
  return style;
}

/** Forms are wired to the backend later; for now they never reload the page. */
export function preventSubmit(event) {
  event.preventDefault();
}
