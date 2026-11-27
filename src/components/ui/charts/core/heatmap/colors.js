// FillMode "pattern" levels resolve to scoped `url(#…)` fills, backed by the seam resources.
import { getHeatmapContributionLevel } from "./contribution-level";

const HEATMAP_LEVEL_CSS_VARS = [
  "var(--chart-scale-01)",
  "var(--chart-scale-02)",
  "var(--chart-scale-03)",
  "var(--chart-scale-04)",
  "var(--chart-scale-05)"
];

/** Default level colors: the `--chart-scale-01` to `--chart-scale-05` CSS variables. */
const HEATMAP_DEFAULT_LEVEL_COLORS = HEATMAP_LEVEL_CSS_VARS;

/** Default level styles: solid fills using `HEATMAP_DEFAULT_LEVEL_COLORS`. */
const HEATMAP_DEFAULT_LEVEL_STYLES = /* @__PURE__ */ (() => [
  { color: HEATMAP_DEFAULT_LEVEL_COLORS[0], fillMode: "solid", pattern: "none" },
  { color: HEATMAP_DEFAULT_LEVEL_COLORS[1], fillMode: "solid", pattern: "none" },
  { color: HEATMAP_DEFAULT_LEVEL_COLORS[2], fillMode: "solid", pattern: "none" },
  { color: HEATMAP_DEFAULT_LEVEL_COLORS[3], fillMode: "solid", pattern: "none" },
  { color: HEATMAP_DEFAULT_LEVEL_COLORS[4], fillMode: "solid", pattern: "none" }
])();

/** @internal */
const heatmapLevelPatternId = level => `heatmap-level-${level}`;

// Default pattern tile scale for the "cross" preset, whose two-axis weave reads too dense at scale 1.
const CROSS_PATTERN_DEFAULT_SCALE = 1.33;

/** @internal */
const isHeatmapLevelPattern = style => style.fillMode === "pattern" && style.pattern !== undefined && style.pattern !== "none";

const heatmapPatternStrokeFallback = color => `color-mix(in oklch, ${color} 45%, white)`;

const heatmapLevelPatternRenderOptions = style => {
  const preset = style.pattern ?? "diagonal";
  let defaultScale = 1;
  if (preset === "cross") {
    defaultScale = CROSS_PATTERN_DEFAULT_SCALE;
  }
  const patternColorTrimmed = style.patternColor?.trim() ?? "";
  const patternFillTrimmed = style.patternFill?.trim() ?? "";
  const patternTileBackgroundTrimmed = style.patternTileBackground?.trim() ?? "";
  const fallbackColor = preset === "accent" ? "var(--chart-1)" : heatmapPatternStrokeFallback(style.color);

  return {
    color: patternColorTrimmed === "" ? fallbackColor : patternColorTrimmed,
    complement: style.patternComplement,
    dotFill: style.patternDotsFill,
    fill: patternFillTrimmed === "" ? undefined : patternFillTrimmed,
    radius: style.patternRadius,
    scale: style.patternScale ?? defaultScale,
    strokeWidth: style.patternStrokeWidth,
    tileBackground: patternTileBackgroundTrimmed === "" ? style.color : patternTileBackgroundTrimmed,
  };
}

const heatmapLevelCellFillOpacity = style => {
  if (!isHeatmapLevelPattern(style)) {
    return 1;
  }
  return style.patternOpacity ?? 1;
}

/** @internal */
const levelStylesFromColors = levelColors => [
    { color: levelColors[0], fillMode: "solid", pattern: "none" },
    { color: levelColors[1], fillMode: "solid", pattern: "none" },
    { color: levelColors[2], fillMode: "solid", pattern: "none" },
    { color: levelColors[3], fillMode: "solid", pattern: "none" },
    { color: levelColors[4], fillMode: "solid", pattern: "none" },
  ];

/** @internal */
const resolveHeatmapLevelStyles = (levelColors, levelStyles) => {
  if (levelStyles) {return levelStyles;}
  if (levelColors) {return levelStylesFromColors(levelColors);}
  return HEATMAP_DEFAULT_LEVEL_STYLES;
}

/** @internal */
const buildHeatmapColorScaleFromStyles = levelStyles => (count) => {
    const level = getHeatmapContributionLevel(count ?? 0);
    return levelStyles[level]?.color ?? levelStyles[0].color;
  };

/** @internal */
const buildHeatmapColorScale = levelColors => buildHeatmapColorScaleFromStyles(levelStylesFromColors(levelColors));

/** @internal */
const buildHeatmapFillScale = levelStyles => // The matching <pattern> defs are rendered by HeatmapPatternDefs, so this url() reference is always backed.
(count) => {
  const level = getHeatmapContributionLevel(count ?? 0);
  const style = levelStyles[level] ?? levelStyles[0];
  if (isHeatmapLevelPattern(style)) {
    return `url(#${heatmapLevelPatternId(level)})`;
  }
  return style.color;
};

/** @internal */
const defaultHeatmapColorScale = /* @__PURE__ */ buildHeatmapColorScaleFromStyles(HEATMAP_DEFAULT_LEVEL_STYLES);
/** @internal */
const defaultHeatmapFillScale = /* @__PURE__ */ buildHeatmapFillScale(HEATMAP_DEFAULT_LEVEL_STYLES);

export {
  buildHeatmapColorScale,
  buildHeatmapColorScaleFromStyles,
  buildHeatmapFillScale,
  defaultHeatmapColorScale,
  defaultHeatmapFillScale,
  HEATMAP_DEFAULT_LEVEL_COLORS,
  HEATMAP_DEFAULT_LEVEL_STYLES,
  heatmapLevelCellFillOpacity,
  heatmapLevelPatternId,
  heatmapLevelPatternRenderOptions,
  isHeatmapLevelPattern,
  levelStylesFromColors,
  resolveHeatmapLevelStyles,
};
