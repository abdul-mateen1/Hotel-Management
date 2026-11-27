// Pattern tiles as markup trees: the presets and `PatternTile` (bklit's Nucleo-based v2 tiles) and the deprecated visx ports (quirks
// included). Each framework's Pattern* components render them, and the resource hosts hold them in their <defs> (react/kit/pattern/*).
// A tile is the bare <pattern>; the host (or the reader's <svg>) owns the <defs>.
import {
  DEFAULT_CIRCLE_RADIUS,
  DEFAULT_HEXAGON_SIZE,
  EIGHTH_DIVISOR,
  HALF_DIVISOR,
  HEXAGON_TILE_SPAN,
  QUARTER_DIVISOR,
  TILE_ORIGIN,
  WAVE_CONTROL_NUMERATOR,
} from "../pattern/pattern-geometry";
import { cx, pathForOrientation, VERTICAL_ORIENTATION } from "../pattern/pattern-line-utils";
import { patternPresetDef } from "../pattern/pattern-preset-helpers";
import { el } from "./node";

// The bare <pattern> tile.
const tile = (id, width, height, children) => el("pattern", { id, width, height, patternUnits: "userSpaceOnUse" }, children);

/** A tile with one circle, and with `complement` one at each corner. */
const circlesPattern = (
  {
    id,
    width,
    height,
    radius = DEFAULT_CIRCLE_RADIUS,
    fill,
    stroke,
    strokeWidth,
    strokeDasharray,
    background,
    complement = false,
    className
  }
) => {
  const circle = (classes, cornerX, cornerY) => el("circle", { class: cx(classes, className), cx: cornerX, cy: cornerY, r: radius, fill, stroke, "stroke-width": strokeWidth, "stroke-dasharray": strokeDasharray });
  const corners = complement
    ? [
        [TILE_ORIGIN, TILE_ORIGIN],
        [TILE_ORIGIN, height],
        [width, TILE_ORIGIN],
        [width, height],
      ]
    : [];
  return tile(id, width, height, [
    background ? el("rect", { width, height, fill: background }) : null,
    circle("visx-pattern-circle", width / HALF_DIVISOR, height / HALF_DIVISOR),
    ...corners.map(([cornerX, cornerY]) => ({ ...circle("visx-pattern-circle visx-pattern-circle-complement", cornerX, cornerY), key: `${id}-complement-${cornerX}-${cornerY}` })),
  ]);
};

const isOrientationList = value => Array.isArray(value);

/** A tile with straight lines in one or more directions. */
const linesPattern = (
  {
    id,
    width,
    height,
    stroke,
    strokeWidth,
    strokeDasharray,
    strokeLinecap = "square",
    shapeRendering = "auto",
    orientation = VERTICAL_ORIENTATION,
    background,
    className
  }
) => {
  const orientations = isOrientationList(orientation) ? orientation : [orientation];
  return tile(id, width, height, [
    background ? el("rect", { class: cx("visx-pattern-line-background"), width, height, fill: background }) : null,
    ...orientations.map((orientationItem) =>
      el(
        "path",
        {
          class: cx("visx-pattern-line", className),
          d: pathForOrientation({ height, orientation: orientationItem }),
          stroke,
          "stroke-width": strokeWidth,
          "stroke-dasharray": strokeDasharray,
          "stroke-linecap": strokeLinecap,
          "shape-rendering": shapeRendering,
        },
        [],
        { key: `visx-${id}-line-${orientationItem}` },
      ),
    ),
  ]);
};

// Base path tile (visx port); hexagons and waves build on it.
const pathTile = (
  {
    id,
    width,
    height,
    path,
    fill = "transparent",
    stroke,
    strokeWidth,
    strokeDasharray,
    strokeLinecap = "square",
    shapeRendering = "auto",
    background,
    pathClassName
  }
) => tile(id, width, height, [
  background ? el("rect", { width, height, fill: background }) : null,
  el("path", {
    class: cx("visx-pattern-path", pathClassName),
    d: path,
    fill,
    stroke,
    "stroke-width": strokeWidth,
    "stroke-dasharray": strokeDasharray,
    "stroke-linecap": strokeLinecap,
    "shape-rendering": shapeRendering,
  }),
]);

/** A tile with a hexagonal grid. */
const hexagonsPattern = (
  {
    id,
    height,
    fill,
    stroke,
    strokeWidth,
    strokeDasharray,
    strokeLinecap,
    shapeRendering,
    background,
    className,
    size = DEFAULT_HEXAGON_SIZE
  }
) => {
  const sqrtSize = Math.sqrt(size);
  return pathTile({
    pathClassName: cx("visx-pattern-hexagon", className),
    path: `M ${height},0 l ${height},0 l ${height / HALF_DIVISOR},${(height * sqrtSize) / HALF_DIVISOR} l ${-height / HALF_DIVISOR},${(height * sqrtSize) / HALF_DIVISOR} l ${-height},0 l ${-height / HALF_DIVISOR},${(-height * sqrtSize) / HALF_DIVISOR} Z M 0,${(height * sqrtSize) / HALF_DIVISOR} l ${height / HALF_DIVISOR},0 M ${HEXAGON_TILE_SPAN * height},${(height * sqrtSize) / HALF_DIVISOR} l ${-height / HALF_DIVISOR},0`,
    id,
    width: size,
    height: sqrtSize,
    fill,
    stroke,
    strokeWidth,
    strokeDasharray,
    strokeLinecap,
    shapeRendering,
    background,
  });
};

/** A tile with wavy lines. */
const wavesPattern = (
  {
    id,
    width,
    height,
    fill,
    stroke,
    strokeWidth,
    strokeDasharray,
    strokeLinecap,
    shapeRendering,
    background,
    className
  }
) => pathTile({
  pathClassName: cx("visx-pattern-wave", className),
  path: `M 0 ${height / HALF_DIVISOR} c ${height / EIGHTH_DIVISOR} ${-height / QUARTER_DIVISOR} , ${(height * WAVE_CONTROL_NUMERATOR) / EIGHTH_DIVISOR} ${-height / QUARTER_DIVISOR} , ${height / HALF_DIVISOR} 0
           c ${height / EIGHTH_DIVISOR} ${height / QUARTER_DIVISOR} , ${(height * WAVE_CONTROL_NUMERATOR) / EIGHTH_DIVISOR} ${height / QUARTER_DIVISOR} , ${height / HALF_DIVISOR} 0 M ${-height / HALF_DIVISOR} ${height / HALF_DIVISOR}
           c ${height / EIGHTH_DIVISOR} ${height / QUARTER_DIVISOR} , ${(height * WAVE_CONTROL_NUMERATOR) / EIGHTH_DIVISOR} ${height / QUARTER_DIVISOR} , ${height / HALF_DIVISOR} 0 M ${height} ${height / HALF_DIVISOR}
           c ${height / EIGHTH_DIVISOR} ${-height / QUARTER_DIVISOR} , ${(height * WAVE_CONTROL_NUMERATOR) / EIGHTH_DIVISOR} ${-height / QUARTER_DIVISOR} , ${height / HALF_DIVISOR} 0`,
  id,
  width,
  height,
  fill,
  stroke,
  strokeWidth,
  strokeDasharray,
  strokeLinecap,
  shapeRendering,
  background,
});

/**
 * A square tile (bklit pattern-tile.tsx) around `artwork` drawn in a `size × size` viewBox, repeated every `size × scale` px; the artwork
 * paints with `currentColor`, which `color` sets. The bare `<pattern>`: a resource host or the reader's `<svg>` owns the `<defs>`.
 */
const patternTileTree = (
  {
    id,
    size = 48,
    scale = 1,
    color = "var(--chart-1)",
    opacity = 1,
    background
  },
  artwork
) => {
  const side = size * scale;
  return el("pattern", { height: side, id, patternUnits: "userSpaceOnUse", viewBox: `0 0 ${size} ${size}`, width: side }, [
    background === undefined || background === "" ? null : el("rect", { fill: background, height: size, width: size }),
    el("g", { opacity }, artwork, { style: { color } }),
  ]);
};

/** The colour bklit's legacy `"accent"` preset falls back to: a theme token where bklit hard-codes `#e879f9`, so it follows the theme. */
const ACCENT_PATTERN_COLOR = "var(--chart-1)";

/** A preset's tile as a tree (bklit pattern-preset.tsx `renderPatternPreset`), or undefined for `"none"` (and an unknown id). */
const patternPresetTree = (preset, id, options = {}) => {
  const def = patternPresetDef(preset);
  if (def === undefined) {
    return undefined;
  }
  const color = options.color ?? (preset === "accent" ? ACCENT_PATTERN_COLOR : "var(--chart-1)");
  return patternTileTree({ background: options.tileBackground, color, id, opacity: options.opacity, scale: options.scale, size: def.size }, [
    def.fill === undefined ? null : el("path", { d: def.fill, fill: "currentColor" }),
    def.stroke === undefined ? null : el("path", { d: def.stroke, fill: "none", stroke: "currentColor", "stroke-width": options.strokeWidth ?? 1 }),
  ]);
};

export { circlesPattern, hexagonsPattern, linesPattern, patternPresetTree, patternTileTree, wavesPattern };
