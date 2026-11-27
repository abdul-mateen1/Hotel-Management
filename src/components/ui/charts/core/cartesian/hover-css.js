// Fixed-text CSS for the cartesian hover visuals (dim, highlight band, drag Segment* rules, ProfitLossLine emphasis).
import { focusEmptyHiddenCss } from "./gate-css";
import { HOVER_TRANSITION_CSS } from "../motion/springs";
import { FOCUS_LAYERS, keyStarts } from "../renderer-dom";
import { NOT_MOTION } from "../renderer-dom";
import { bandClipId } from "../markup/band-clip";

/** Splits a selector list on its top-level commas (commas inside `:not(...)` / `[...]` stay). */
function splitTopLevel(select) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < select.length; i += 1) {
    const ch = select[i];
    if (ch === "(" || ch === "[") {
      depth += 1;
    }
    if (ch === ")" || ch === "]") {
      depth -= 1;
    }
    if (ch === "," && depth === 0) {
      parts.push(select.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(select.slice(start).trim());
  return parts.filter(Boolean);
}

const bandOf = (v0, v1) => `polygon(calc(var(${v0},0) * 1px) -100%,calc(var(${v1},0) * 1px) -100%,calc(var(${v1},0) * 1px) 200%,calc(var(${v0},0) * 1px) 200%) view-box`;

// Pointer inside the chart but focus resolved to nothing (margins, axes): bklit unmounts the crosshair and dots at once while the native focus layers play their exit; the tooltip hides at once natively
// (kit/tooltip/bklit-tooltip.ts); leaving the chart fades in styles.css. Only renderer classes reach the layers (gap #36).
const focusHiddenRule = scope => focusEmptyHiddenCss(scope, ":not([data-bkm-hover]):not([data-bkm-drag])", FOCUS_LAYERS);

// Unlike the series dim: no transition here (styles.css owns the marker one), and it is off while a press or a ChartMarkers disc clears the hover.
function markerDimRules(
  scope,
  {
    select,
    marker
  }
) {
  const filter = marker.blur > 0 ? `blur(${marker.blur}px)` : "none";
  const dimmed = `opacity:${marker.opacity};filter:${filter}`;
  const noAnimation = marker.animate ? "" : ";animation:none";
  return [
    `${scope}[data-bkm-hover]:not([data-bkm-evt], .bkm-evt:hover) ${select}{${dimmed}}`,
    `${scope}[data-bkm-hover][data-bkm-evt]:not(:has(.bkm-evt:hover)) ${select}{${dimmed}}`,
    `${scope} ${select}{--bkm-enter-blur:${marker.enterBlur}${noAnimation}}`,
  ];
}

function seriesDimRules(scope, on, dim) {
  return dim.flatMap((rule) => {
    if (rule.marker) {
      return markerDimRules(scope, { ...rule, marker: rule.marker });
    }
    // No fade on nodes with a live native track (it would chase the per-frame opacity writes); gap #36 (no class hook).
    const live = splitTopLevel(rule.select).map((part) => `${scope} ${part}${NOT_MOTION}`).join(",");
    // bklit fades over 0.4s easeInOut; the snappy variant on the hover profile.
    return [`${live}{transition:opacity ${HOVER_TRANSITION_CSS}}`, `${on} ${rule.select}{opacity:${rule.opacity}}`];
  });
}

// Legend dim: more specific than the chart-hover rule, so a legend-dimmed series keeps its legend opacity under hover.
function legendDimRules(scope, dim) {
  return dim.flatMap(({ series, legendOpacity, marker, select }) => {
    if (series === undefined || legendOpacity === undefined) {
      return [];
    }
    const blur = marker && marker.blur > 0 ? `;filter:blur(${marker.blur}px)` : "";
    return [`${scope}[data-bkm-legend]:not([data-bkm-legend="${series}"]) ${select}{opacity:${legendOpacity}${blur}}`];
  });
}

// bklit HighlightSegment: opacity 0 -> 1 over 0.4s easeInOut; its clip band is a velocity-keeping spring (HIGHLIGHT_SPRING: the snappy hover spring, bklit 180/28) that jumps on inactive -> active (use-highlight-segment.ts:48-57),
// driven by kit/motion/band-spring.ts through the owned clipPath rect (no host var: a per-frame var restyles the whole re-inherit chain). `--bkm-hl0/1` are written by the drag only, for the Segment* marks.
function highlightRules(scope, on, highlights, bandClip) {
  // bklit unmounts the highlight on leave (no AnimatePresence): the fade (bklit 0.4s; the snappy variant's hover profile) is enter-only, so the transition lives on the active state.
  return highlights.flatMap((hl) => [
    `${scope} ${hl.select}{opacity:0;${(hl.fade ?? 0) > 0 ? "mask" : "clip-path"}:url(#${bandClipId(bandClip, hl.span ?? 1, hl.fade ?? 0)})}`,
    `${on} ${hl.select}{opacity:1}`,
    `${on} ${hl.select}${NOT_MOTION}{transition:opacity ${HOVER_TRANSITION_CSS}}`,
  ]);
}

const SEGMENT_EDGES = /* @__PURE__ */ keyStarts("segment-edge-");
const segmentKey = id => keyStarts(`${id}:`);

// Segment* (bklit SegmentBackground / SegmentLineFrom / SegmentLineTo, drawn past 5px of drag) span the plot and sit still: the drag sync clips the band to --bkm-hl0/1 and translates each rule there,
// `data-bkm-segon` shows them; the band fades (bklit's motion.rect opacity over 0.15s; the snappy variant's hover profile), the rules mount and unmount with no transition.
function segmentRules(scope, segmentLeft) {
  const band = bandOf("--bkm-hl0", "--bkm-hl1");
  const bandKey = segmentKey("segment-band");
  const shift = v => `translateX(calc((var(${v},0) - ${segmentLeft}) * 1px))`;
  return [
    `${scope} ${bandKey}{opacity:0;clip-path:${band}}`,
    `${scope} ${bandKey}${NOT_MOTION}{transition:opacity ${HOVER_TRANSITION_CSS}}`,
    `${scope}[data-bkm-segon] ${bandKey}{opacity:1}`,
    `${scope} ${SEGMENT_EDGES}{opacity:0}`,
    `${scope}[data-bkm-segon] ${SEGMENT_EDGES}{opacity:1}`,
    `${scope} ${segmentKey("segment-edge-0")}{transform:${shift("--bkm-hl0")}}`,
    `${scope} ${segmentKey("segment-edge-1")}{transform:${shift("--bkm-hl1")}}`,
  ];
}

// ProfitLossLine: bklit fades the other sign to 0.25 over 0.2s easeInOut (the snappy variant: the hover profile), driven by the legend hover (data-bkm-pl) and,
// without one, by the sign of the focused point (data-bkm-plf, written by the focus sync).
const within = (roots, tail) => roots.map((root) => `${root} ${tail}`).join(",");

function profitLossRules(scope, pl) {
  const hovering = sign => [`${scope}[data-bkm-pl="${sign}"]`, `${scope}[data-bkm-plf="${sign}"]:not([data-bkm-pl])`];
  return pl.flatMap((rule) => {
    if (rule.kind === "dim") {
      const off = hovering(rule.sign === 0 ? 1 : 0);
      const live = `${rule.select}${NOT_MOTION}`;
      return [`${within(off, live)}{transition:opacity ${HOVER_TRANSITION_CSS}}`, `${within(off, rule.select)}{opacity:.25}`];
    }
    // Mixed-sign line: one gradient (stops 1-2 positive, 3-4 negative). The renderer prefixes ids, so match the suffix.
    // `stop-opacity` is a CSS property, so the fade bklit plays between the two signs' paths runs on the stops.
    const g = `linearGradient[id$="${rule.gradient}"] stop`;
    const positiveStops = `${g}:nth-child(n+3)`;
    const negativeStops = `${g}:nth-child(-n+2)`;
    return [
      `${scope} ${g}{transition:stop-opacity ${HOVER_TRANSITION_CSS}}`,
      `${within(hovering(0), positiveStops)}{stop-opacity:.25}`,
      `${within(hovering(1), negativeStops)}{stop-opacity:.25}`,
    ];
  });
}

/** Fixed-text CSS for the cartesian hover visuals, keyed on host attributes (`data-bkm-hover/-drag/-settle/-legend/-pl`) and `--bkm-hl0/1`; it changes only with the definition.
 * Selectors from kit/renderer-dom.ts address marks by mark id. Reads only. */
export function hoverStaticCss(scope, hover) {
  // bklit SeriesHoverDim / HighlightSegment run on `tooltipData !== null || selection.active`: a hovered or a dragged chart.
  const on = `${scope}:is([data-bkm-hover],[data-bkm-drag])`;
  return [
    focusHiddenRule(scope),
    ...seriesDimRules(scope, on, hover.dim),
    ...legendDimRules(scope, hover.dim),
    ...highlightRules(scope, on, hover.highlights, hover.bandClip),
    ...(hover.segmentLeft === null ? [] : segmentRules(scope, hover.segmentLeft)),
    ...profitLossRules(scope, hover.pl),
    ...(hover.styles ?? []).map(({ select, css }) => `${scope} ${select}{${css}}`),
  ].join("");
}
