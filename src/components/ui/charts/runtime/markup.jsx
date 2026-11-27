// React's renderer of the core's markup trees (core/markup/node.ts): a tree becomes the React elements its JSX was, prop for prop and in
// the same order, so the DOM, the server markup and the reconciliation (keys, `null` slots) are what they were.
import { createElement, Fragment } from "react";
import { toCamel } from "../core/style";

/** Markup names React spells its own way; any other dashed name (not `data-*` / `aria-*`) is camel-cased (`stroke-width` → `strokeWidth`). */
const REACT_NAMES = { class: "className", "xlink:href": "xlinkHref" };
const DASHED = /-([a-z])/g;
const EVENT_PROPS = [["animationend", "onAnimationEnd"], ["animationiteration", "onAnimationIteration"]];

const propName = name => {
  const own = REACT_NAMES[name];
  if (own !== undefined) {
    return own;
  }
  return name.startsWith("data-") || name.startsWith("aria-") ? name : name.replaceAll(DASHED, (_dash, letter) => letter.toUpperCase());
};

const propsOf = node => {
  const props = {};
  if (node.key !== undefined) {
    props.key = node.key;
  }
  const style = node.style === undefined ? undefined : toCamel(node.style);
  let styled = style === undefined;
  for (const [name, value] of Object.entries(node.attrs)) {
    if (!styled && name === node.styleBefore) {
      props.style = style;
      styled = true;
    }
    if (value !== undefined) {
      props[propName(name)] = value;
    }
  }
  if (!styled) {
    props.style = style;
  }
  for (const [event, prop] of EVENT_PROPS) {
    const listener = node.on?.[event];
    if (listener !== undefined) {
      props[prop] = listener;
    }
  }
  return props;
};

// Children go in as arguments, not one array: positions and keys reconcile as the JSX's did, with no key warning for static children.
const renderChild = (child, slot) => {
  if (child === null || typeof child === "string") {
    return child;
  }
  if (!("tag" in child)) {
    return slot;
  }
  return createElement(child.tag, propsOf(child), ...child.children.map((grandchild) => renderChild(grandchild, slot)));
};

// Array.isArray narrows to any[]; this keeps the element type.
const isChildList = tree => Array.isArray(tree);

/** A tree (or a list of them, as a fragment) as React elements; `slot` goes where the tree has the core's `MARKUP_SLOT`. */
export const renderMarkup = (tree, slot) => isChildList(tree) ? createElement(Fragment, null, ...tree.map((child) => renderChild(child, slot))) : renderChild(tree, slot);
