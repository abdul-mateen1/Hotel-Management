/** The unscoped pattern id of the i-th ReferenceArea; the host scopes it to the chart (`scopeMarkupIds`). */
export const referencePatternId = index => `refarea-pattern-${index}`;

/** bklit `usesPattern` (reference-area.tsx:152): a pattern other than "none" replaces the solid fill. */
export const usesReferencePattern = props => props.pattern !== undefined && props.pattern !== "none";
