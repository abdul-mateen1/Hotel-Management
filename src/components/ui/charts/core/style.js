/** A px length as React writes a number: bare when it's 0. */
export const px = length => (length === 0 ? 0 : `${length}px`);

const DASHED = /-([a-z])/g;

/** The style with React's property names (`font-weight` → `fontWeight`, `-webkit-user-select` → `WebkitUserSelect`); custom properties as written. */
export const toCamel = style => {
  const out = {};
  for (const [name, value] of Object.entries(style)) {
    out[name.startsWith("--") ? name : name.replaceAll(DASHED, (_dash, letter) => letter.toUpperCase())] = value;
  }
  return out;
};

/** The style as a `style` attribute's text, as React's server writes it (`name:value` joined by `;`, string values trimmed, empty ones left out). */
export const cssText = style => Object.entries(style)
  .filter(([, value]) => value !== "")
  .map(([name, value]) => `${name}:${typeof value === "number" ? value : value.trim()}`)
  .join(";");
