// Consumer resource ids (patterns, masks, gradients) scoped to one chart mount, so two charts never share an id; the defs host is
// markup/resources.ts.

/** A resource `id` worth scoping: a non-empty string. */
export const isNonEmptyString = value => typeof value === "string" && value.length > 0;

/** A local reference (`#id`) worth scoping; an absolute one isn't. */
export const isLocalRef = value => isNonEmptyString(value) && value.startsWith("#");

// Scopes one consumer resource id to the mount so two charts never share an id.
export const scopedResourceId = (idPrefix, id) => id.startsWith(`${idPrefix}-`) ? id : `${idPrefix}-${id}`;

// Rewrites a local ref (#id) to the scoped id; absolute refs pass through.
export const scopedResourceRef = (idPrefix, ref) => ref.startsWith("#") ? `#${scopedResourceId(idPrefix, ref.slice(1))}` : ref;

// Rewrites url(#id) paints to the scoped id; solid paints pass through.
export const scopePaintUrl = (paint, idPrefix) => paint.replaceAll(/url\(#([^)]+)\)/gu, (_match, id) => `url(#${scopedResourceId(idPrefix, id)})`);
