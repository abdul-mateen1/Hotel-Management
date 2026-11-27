// The Less to More legend outside any framework: its levels, the level styles it shows, the highlight it reads off the coordinator, its
// hover handlers, and every element's style. A framework renders the view (react/heatmap/legend.tsx), the pattern tiles as markup trees.
import { patternPresetTree } from "../markup/patterns";
import { px } from "../style";
import { heatmapLevelPatternId, heatmapLevelPatternRenderOptions, isHeatmapLevelPattern } from "./colors";
import { HEATMAP_INACTIVE_TRANSITION_CSS } from "./context";
import { getHeatmapContributionLevel } from "./contribution-level";
import { isHeatmapHoverEffectEnabled, resolveHeatmapHoverStyle } from "./hover-style";
import { buildHeatmapLegendGradient } from "./legend-gradient";

const HEATMAP_LEGEND_HIGH_LEVEL = 3;
const HEATMAP_LEGEND_MAX_LEVEL = 4;
/** The five level indexes shown in the legend (0 to 4). */
export const HEATMAP_LEGEND_LEVELS = [0, 1, 2, HEATMAP_LEGEND_HIGH_LEVEL, HEATMAP_LEGEND_MAX_LEVEL];

const resolveLegendJustifyContent = align => {
  if (align === "start") {
    return "flex-start";
  }
  if (align === "center") {
    return "center";
  }
  return "flex-end";
};

/** The legend's level styles: `levelStyles`, else five solid levels off the color scale. */
export const heatmapLegendLevelStyles = (levelStylesProp, colorScale) => levelStylesProp ?? [
  { color: colorScale(0), fillMode: "solid", pattern: "none" },
  { color: colorScale(1), fillMode: "solid", pattern: "none" },
  { color: colorScale(2), fillMode: "solid", pattern: "none" },
  { color: colorScale(HEATMAP_LEGEND_HIGH_LEVEL), fillMode: "solid", pattern: "none" },
  { color: colorScale(HEATMAP_LEGEND_MAX_LEVEL), fillMode: "solid", pattern: "none" },
];

/** The legend level hovered on the coordinator (null without one). */
export const heatmapLegendHoveredLevel = coordinator => coordinator?.getHoveredLegendLevel() ?? null;

/** The hovered cell's level (the level, not the count, so a reader re-renders only when the level changes); null without one. */
export const heatmapLegendTooltipLevel = coordinator => {
  const count = coordinator?.getTooltipData()?.count;
  return count === undefined ? null : getHeatmapContributionLevel(count);
};

/** The level the legend highlights (a hovered legend level, else the hovered cell's), and whether the other levels dim. */
export const heatmapLegendHighlight = (
  {
    hoveredLegendLevel,
    tooltipLevel,
    hoverParams,
    isInteractive
  }
) => {
  const highlightedLevel = hoveredLegendLevel ?? tooltipLevel;
  const inactiveEnabled = isHeatmapHoverEffectEnabled(hoverParams);
  const isDimming = isInteractive && highlightedLevel !== null && inactiveEnabled;
  return { highlightedLevel, isDimming };
};

// Legend hover publishes its level; the chart dims via host-attribute CSS and clears the renderer's focus (grid-focus.ts), as bklit's legend enter clears cell and tooltip.
// Legacy has no click toggle, so no aria-pressed here.
export const heatmapLegendHandlers = (coordinator, isInteractive) => {
  const handleLegendEnter = level => {
    if (!isInteractive || !coordinator) {return;}
    coordinator.setHoveredLegendLevel(level);
  };
  const handleLegendLeave = () => {
    if (!isInteractive || !coordinator) {return;}
    coordinator.setHoveredLegendLevel(null);
  };
  return { onEnter: handleLegendEnter, onLeave: handleLegendLeave };
};

const LEGEND_LABEL_STYLE = { "font-size": "12px" };

/** The root's class and style, the labels' class and style. */
export const heatmapLegendChrome = (
  {
    fontSize,
    align,
    labelClassName,
    className
  }
) => ({
  labelClass: labelClassName !== undefined && labelClassName !== "" ? `ts-bkm-heatmap-legend-label ${labelClassName}` : "ts-bkm-heatmap-legend-label",
  labelStyle: fontSize === undefined ? LEGEND_LABEL_STYLE : undefined,
  rootClass: className !== undefined && className !== "" ? `ts-bkm-heatmap-legend ${className}` : "ts-bkm-heatmap-legend",
  rootStyle: { gap: "0.375rem", "justify-content": resolveLegendJustifyContent(align), ...(fontSize === undefined ? {} : { "font-size": px(fontSize) }) }
});

/** The swatch row's style. */
export const heatmapLegendSwatchesStyle = gap => ({
  gap: px(gap)
});

const transitionOf = properties => properties.map((property) => `${property} ${HEATMAP_INACTIVE_TRANSITION_CSS}`).join(", ");

/** The gradient variant's bar: as wide as `gradientSpan` cells and their gaps, one hover segment per level. */
export const heatmapLegendGradientLayout = (
  {
    levels,
    levelStyles,
    cellSize,
    gap,
    cornerRadius,
    gradientSpan,
    highlightedLevel,
    isDimming,
    inactiveOpacity
  }
) => {
  const barWidth = gradientSpan * cellSize + (gradientSpan - 1) * gap;
  const barHeight = cellSize;
  const pillRadius = Math.min(cornerRadius, barHeight / 2);
  const barOpacity = isDimming && highlightedLevel === null ? inactiveOpacity : 1;
  return {
    barHeight,
    barStyle: { background: buildHeatmapLegendGradient(levelStyles), "border-radius": px(pillRadius), opacity: barOpacity, transition: transitionOf(["opacity"]) },
    barWidth,
    segmentWidth: barWidth / levels.length,
  };
};

/** The gradient variant's box. */
export const heatmapLegendGradientBoxStyle = (barWidth, barHeight) => ({
  height: px(barHeight),
  width: px(barWidth)
});

/** One level's hover segment over the gradient bar. */
export const heatmapLegendSegmentStyle = segment => {
  const isDimmed = segment.isDimming && !segment.isHighlighted;
  const hoverStyle = resolveHeatmapHoverStyle(segment.isHighlighted, isDimmed, { activeScale: segment.activeScale, inactiveOpacity: segment.inactiveOpacity, inactiveScale: segment.inactiveScale });
  return {
    height: px(segment.barHeight),
    left: px(segment.index * segment.segmentWidth),
    opacity: hoverStyle.opacity,
    transform: `scale(${hoverStyle.scale})`,
    transition: transitionOf(["opacity", "transform"]),
    width: px(segment.segmentWidth),
    ...(segment.isInteractive ? { cursor: "pointer" } : {}),
  };
};

/** A swatch's hover wrapper. */
export const heatmapLegendSwatchWrapStyle = swatch => {
  const isHighlighted = swatch.highlightedLevel === swatch.level;
  const isDimmed = swatch.isDimming && !isHighlighted;
  const hoverStyle = resolveHeatmapHoverStyle(isHighlighted, isDimmed, swatch.hoverParams);
  return {
    opacity: hoverStyle.opacity,
    transform: `scale(${hoverStyle.scale})`,
    transition: transitionOf(["opacity", "transform"]),
    ...(swatch.isInteractive ? { cursor: "pointer" } : {}),
  };
};

// Fallback level when the swatch level has no dedicated style entry.
const FIRST_LEVEL_INDEX = 0;

/** A level's style, the first level's when it has none. */
export const heatmapLegendLevelStyle = (levelStyles, level) => levelStyles[level] ?? levelStyles[FIRST_LEVEL_INDEX];

// The base level has no pattern to draw, so it renders as a hairline swatch.
const BASE_HEATMAP_LEVEL = 0;

// A pattern without an explicit opacity renders fully opaque.
const FULL_PATTERN_OPACITY = 1;

/** A solid swatch. */
export const heatmapLegendSolidSwatchStyle = swatch => ({
  "background-color": swatch.style.color,
  "border-radius": px(swatch.cornerRadius),
  "box-sizing": "border-box",
  height: px(swatch.cellSize),
  width: px(swatch.cellSize),
  ...(swatch.level === BASE_HEATMAP_LEVEL ? { border: `1px solid ${swatch.style.color}` } : {})
});

/** The pattern swatch's svg fills its shell. */
export const HEATMAP_LEGEND_SWATCH_SVG_STYLE = { display: "block", height: "100%", width: "100%" };

/** A pattern level's swatch (its tile's id scoped by `idPrefix`, so several legends on a page don't collide); undefined for a solid level. */
export const heatmapLegendPatternSwatch = (swatch, idPrefix) => {
  if (!isHeatmapLevelPattern(swatch.style) || !swatch.style.pattern) {return undefined;}
  const patternId = `${idPrefix}-${heatmapLevelPatternId(swatch.level)}`;
  const tile = patternPresetTree(swatch.style.pattern, `${patternId}-base`, heatmapLevelPatternRenderOptions(swatch.style));
  return {
    fill: tile === undefined ? swatch.style.color : `url(#${patternId}-base)`,
    shellStyle: {
      "border-radius": px(swatch.cornerRadius),
      height: px(swatch.cellSize),
      opacity: swatch.style.patternOpacity ?? FULL_PATTERN_OPACITY,
      overflow: "hidden",
      width: px(swatch.cellSize),
    },
    tile,
  };
};
