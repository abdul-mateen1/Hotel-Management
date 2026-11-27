// Leaf markup with no reader slot (pattern tiles, loading sweeps and skeletons, the band clip, the live pill and pulse, resource hosts, the
// default tooltip body) as framework-neutral trees (docs/plans/bklit-charts-ports.md, "Decision"): each framework renders one with a small
// renderer (React: react/runtime/markup.tsx), and `markupToString` writes it as React's server does, so a tree's markup can be checked
// against the components it replaced (packages/site/lib/charts/kit-markup.test.ts). The ports' renderers (kit/vue, kit/svelte, kit/solid
// runtime/markup) render the same trees and are checked against `markupToString` too.
import { cssText } from "../style";

/** Where a framework puts its own children in a tree (a resource host's reader `<pattern>`s); `markupToString` writes nothing there. */
export const MARKUP_SLOT = {
  slot: "children"
};

/** An element: `el("rect", { width: 4 }, [], { style })`. */
export const el = (tag, attrs, children = [], extras = {}) => ({
  tag,
  attrs,
  children,
  ...extras
});

/** React's server escaping (react-dom-server escapeTextForBrowser), for text and attribute values alike. */
const ESCAPES = { '"': "&quot;", "&": "&amp;", "'": "&#x27;", "<": "&lt;", ">": "&gt;" };
const ESCAPED = /["&'<>]/g;
const escape = text => text.replaceAll(ESCAPED, (char) => ESCAPES[char] ?? char);

/** A `<style>`'s text is raw; React's server only breaks a `</style` inside it (react-dom-server styleRegex). */
const STYLE_CLOSE = /(<\/|<)(s)(tyle)/gi;
export const rawStyleText = text => text.replaceAll(STYLE_CLOSE, (_match, open, s, rest) => `${open}${s === "s" ? "\\73 " : "\\53 "}${rest}`);

/** An attribute's value as markup writes it, `undefined` when it's left out (a boolean as `MarkupAttrValue` says). */
export const markupAttrValue = (name, value) => {
  if (typeof value !== "boolean") {
    return value;
  }
  if (name.startsWith("aria-") || name.startsWith("data-")) {
    return String(value);
  }
  return value ? "" : undefined;
};

// Array.isArray narrows to any[]; this keeps the element type.
const isChildList = tree => Array.isArray(tree);

const isNode = child => child !== null && typeof child === "object" && "tag" in child;

const styleAttr = node => {
  const text = node.style === undefined ? "" : cssText(node.style);
  return text === "" ? "" : ` style="${escape(text)}"`;
};

const write = (pieces, text) => {
  pieces[pieces.length - 1] += text;
};

const writeNode = (pieces, node) => {
  let attrs = "";
  let styled = false;
  for (const [name, value] of Object.entries(node.attrs)) {
    if (name === node.styleBefore) {
      attrs += styleAttr(node);
      styled = true;
    }
    const written = markupAttrValue(name, value);
    if (written !== undefined) {
      attrs += ` ${name}="${escape(String(written))}"`;
    }
  }
  if (!styled) {
    attrs += styleAttr(node);
  }
  write(pieces, `<${node.tag}${attrs}>`);
  for (const child of node.children) {
    if (node.tag === "style" && typeof child === "string") {
      write(pieces, rawStyleText(child));
    } else {
      writeChild(pieces, child);
    }
  }
  write(pieces, `</${node.tag}>`);
};

const writeChild = (pieces, child) => {
  if (isNode(child)) {
    writeNode(pieces, child);
  } else if (typeof child === "string") {
    write(pieces, escape(child));
  } else if (child !== null) {
    // The slot: the framework's children go between this piece and the next.
    pieces.push("");
  }
};

/**
 * The tree's markup split at its slots, one more piece than it has slots: a framework that writes its server markup as text places its
 * own children between them (Solid: kit/solid/runtime/markup.ts).
 */
export const markupPieces = tree => {
  const pieces = [""];
  for (const child of isChildList(tree) ? tree : [tree]) {
    writeChild(pieces, child);
  }
  return pieces;
};

/** The tree as markup, written as React's `renderToStaticMarkup` writes the elements it replaced (an element always gets its closing tag). */
export const markupToString = tree => markupPieces(tree).join("");
