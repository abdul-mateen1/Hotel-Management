/** The outer element's class: it animates its one row, whose child clips, around the box that takes the reader's `className` (padding
 * in a collapsing row would still show). */
export const TOOLTIP_DETAIL_CLASS = "bkm-tt-detail";

/** The outer element's attributes: `data-open` forces it open. */
export const tooltipDetailAttrs = open => ({
 "data-open": open === true ? "" : undefined
});
