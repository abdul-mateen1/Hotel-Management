// Hidden defs host beside the chart svg (core/markup/resources.ts) for resources React renders (a reader's gradients and patterns, a
// family's own); url(#id) paints resolve document-wide (ids scoped by core/resource-ids.ts).
import { Children, createElement, isValidElement } from "react";
import { isString } from "../core/guards";
import { MARKUP_SLOT } from "../core/markup/node";
import { resourceHost } from "../core/markup/resources";
import { isLocalRef, isNonEmptyString, scopedResourceId, scopedResourceRef } from "../core/resource-ids";
import { renderMarkup } from "../runtime/markup";

// Renders consumer defs (patterns, masks, gradients) once per mount.
export const ResourceHost = (
  {
    idPrefix,
    resources
  }
) => {
  if (Children.toArray(resources).length === 0) {
    return null;
  }
  return renderMarkup(resourceHost(idPrefix, [MARKUP_SLOT]), resources);
};

// Scopes a resources tree to the mount; definitions reference the scoped ids.
export const scopeResourceIds = (nodes, idPrefix) => Children.map(nodes, node => {
  if (isValidElement(node)) {
    const { children, href, id, xlinkHref } = node.props;
    const scopedChildren = scopeResourceIds(children, idPrefix);
    const nextId = isNonEmptyString(id) ? scopedResourceId(idPrefix, id) : undefined;
    const nextHref = isLocalRef(href) ? scopedResourceRef(idPrefix, href) : undefined;
    const nextXlinkHref = isLocalRef(xlinkHref) ? scopedResourceRef(idPrefix, xlinkHref) : undefined;
    const unchanged = nextId === undefined && nextHref === undefined && nextXlinkHref === undefined && scopedChildren === children;
    if (unchanged) {return node;}
    return createElement(node.type, {
      ...node.props,
      ...(nextId === undefined ? undefined : { id: nextId }),
      ...(nextHref === undefined ? undefined : { href: nextHref }),
      ...(nextXlinkHref === undefined ? undefined : { xlinkHref: nextXlinkHref }),
      ...(scopedChildren === children ? undefined : { children: scopedChildren }),
      key: node.key ?? undefined,
    });
  }
  return node;
});

// Moves every <pattern> tile origin by (dx, dy) at render time, keeping the consumer's own patternTransform after the shift.
export const translatePatterns = (nodes, dx, dy) => Children.map(nodes, node => {
  if (!isValidElement(node)) {
    return node;
  }
  if (node.type === "pattern") {
    const own = isString(node.props.patternTransform) ? node.props.patternTransform : "";
    return createElement(node.type, { ...node.props, patternTransform: `translate(${dx} ${dy}) ${own}`.trim() });
  }
  const { children } = node.props;
  const shifted = translatePatterns(children, dx, dy);
  return shifted === children ? node : createElement(node.type, { ...node.props, key: node.key ?? undefined }, shifted);
});
