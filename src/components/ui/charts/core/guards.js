// The one place unknown values are narrowed by `typeof`; callers branch on the typed result.
/* oxlint-disable anti-slop/no-runtime-typeof -- these predicates are the narrowing boundary the rule asks for */

export const isNumber = value => typeof value === "number";

export const isString = value => typeof value === "string";

export const isFunction = value => typeof value === "function";

/** Equal by `Object.is`, or equal timestamps for two Dates. */
export const sameValue = (a, b) => Object.is(a, b) || (a instanceof Date && b instanceof Date && a.getTime() === b.getTime());

/** bklit's truthiness test on optional text: set and non-empty. */
export const hasText = text => text !== undefined && text !== null && text !== "";

/** Finite number; keeps the checked type, so a `number | undefined` argument narrows to `number`. */
export const isFiniteNumber = value => isNumber(value) && Number.isFinite(value);

/** `parseFloat`, which tolerates trailing units ("300ms", "1.5x"); `Number()` would reject them. */
// oxlint-disable-next-line unicorn/prefer-number-coercion -- the partial parse is the point
export const leadingFloat = text => Number.parseFloat(text);

/** Non-null object (arrays included). */
export const isRecord = value => typeof value === "object" && value !== null;
