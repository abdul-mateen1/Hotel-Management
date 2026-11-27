import { curveLinear, curveMonotoneX, curveNatural } from "d3-shape";
import { propsFor } from "../carriers/table";
import { DEFAULT_LINE_STROKE } from "../theme";

/** A row's x value as a Date: the chart data contract is a Date, an ISO string or epoch milliseconds (bklit `new Date(row[xKey])`). */
export function toDate(value) {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion, anti-slop/require-safety-comment-for-type-assertion -- Date | string | number is the documented x contract
  return value instanceof Date ? value : new Date(value);
}

function resolveMarker(style, seriesStroke, animate = true) {
  const fill = style?.fill ?? seriesStroke;
  const stroke = style?.stroke ?? fill;
  return {
    fill,
    stroke,
    strokeWidth: style?.strokeWidth ?? 2,
    ringGap: style?.ringGap ?? 2,
    outlineWidth: style?.outlineWidth ?? 0,
    outlineColor: style?.outlineColor ?? stroke,
    radius: style?.radius ?? 5,
    fadeOnHover: style?.fadeOnHover ?? true,
    inactiveOpacity: style?.inactiveOpacity ?? 0.5,
    inactiveBlur: style?.inactiveBlur ?? 2,
    enterBlur: style?.enterBlur ?? 2,
    showActiveHighlight: style?.showActiveHighlight ?? true,
    animate,
  };
}

export function resolveGlow(glow, strokeWidth) {
  if (!glow) {
    return undefined;
  }
  const options = glow === true ? {} : glow;
  return { blur: Math.max(0, options.blur ?? 6), opacity: options.opacity ?? 0.7, strokeWidth: options.strokeWidth ?? strokeWidth * 2 };
}

function resolveHighlight(highlight, lineGradient, strokeWidth) {
  const width = highlight?.strokeWidth ?? strokeWidth;
  const own = highlight?.strokeGradient !== undefined && highlight.strokeGradient.length > 0 ? highlight.strokeGradient : undefined;
  return {
    stroke: highlight?.stroke,
    gradient: own ?? (highlight?.stroke === undefined ? lineGradient : undefined),
    strokeWidth: width,
    span: Math.max(1, Math.round(highlight?.span ?? 1)),
    fadeLength: Math.min(50, Math.max(0, highlight?.fadeLength ?? 0)),
    glow: resolveGlow(highlight?.glow, width),
  };
}

/** @internal */
export const DEFAULT_Y_AXIS_ID = "left";

// bklit line.tsx / area.tsx: `loading === false` disables, an explicit mode or `loading` enables (mode defaults to "loop"),
// and an unset `loading` follows the chart's loading phase (line.tsx:259-264).
const loadingOf = (props, chartLoading) => {
  if (props.loading === false || (props.loading !== true && props.loadingPulseMode === undefined && !chartLoading)) {
    return undefined;
  }
  return {
    mode: props.loadingPulseMode ?? "loop",
    style: props.loadingStyle ?? "pulse",
    stroke: props.loadingStroke ?? "var(--chart-foreground)",
    strokeOpacity: props.loadingStrokeOpacity ?? 0.5,
  };
};

export const axisId = value => value === undefined ? DEFAULT_Y_AXIS_ID : String(value);

/** `chartLoading` is the chart's `status="loading"`: series follow bklit's loading phase (pulse overlay only; base stroke, fill, highlight and markers hidden, line.tsx:309-311). */
export function resolveSeries(table, chartLoading = false) {
  const out = [];
  // Legend / hover indices count within each role (bklit extracts lines and areas separately).
  const counts = { line: 0, area: 0, pattern: 0 };
  const base = (kind, props, fallbackCurve) => {
    const stroke = chartLoading ? "transparent" : (props.stroke ?? props.fill ?? DEFAULT_LINE_STROKE);
    const index = counts[kind];
    counts[kind] = index + 1;
    const strokeWidth = props.strokeWidth ?? (kind === "line" ? 2.5 : 2);
    // bklit's Line takes the ramp, glow and highlight styling; the Area only its fade (area.tsx has none of them).
    const styled = kind === "line" && !chartLoading;
    const strokeGradient = styled && props.strokeGradient !== undefined && props.strokeGradient.length > 0 ? props.strokeGradient : undefined;
    return {
      kind,
      id: `${kind}:${props.dataKey}`,
      dataKey: props.dataKey,
      label: props.label,
      stroke,
      strokeWidth,
      curve: props.curve ?? fallbackCurve,
      yAxisId: axisId(props.yAxisId),
      fadeEdges: props.fadeEdges ?? (kind === "line"),
      dashFromIndex: props.dashFromIndex,
      dashArray: props.dashArray ?? "6,4",
      showMarkers: !chartLoading && (props.showMarkers ?? false),
      marker: resolveMarker(props.markers, stroke, props.animate),
      showHighlight: !chartLoading && (props.showHighlight ?? true),
      dimOpacity: kind === "line" ? (props.highlight?.dimOpacity ?? 0.3) : 0.6,
      ...(strokeGradient === undefined ? undefined : { strokeGradient }),
      ...(styled && props.glow ? { glow: resolveGlow(props.glow, strokeWidth) } : undefined),
      ...(styled ? { highlight: resolveHighlight(props.highlight, strokeGradient, strokeWidth) } : undefined),
      index,
      loading: loadingOf(props, chartLoading),
      renderer: props.renderer ?? "svg",
    };
  };
  // Children render in document order: bklit paints patterns, then areas, then lines.
  for (const p of propsFor(table, "patternArea")) {
    const preset = p.patternPreset ?? "diagonal";
    // bklit's "accent" preset is the diagonal hatch drawn in --chart-1 whatever the colour (pattern-preset-render.tsx renderLinePatternPreset); styles.css masks it as the diagonal.
    const color = preset === "accent" ? "var(--chart-1)" : (p.patternColor ?? p.fill ?? DEFAULT_LINE_STROKE);
    out.push({
      ...base("pattern", { dataKey: p.dataKey, label: p.label, stroke: p.patternColor ?? p.fill, curve: p.curve, fadeEdges: p.fadeEdges ?? false }, curveMonotoneX),
      id: `pattern-${preset}:${p.dataKey}`,
      fill: p.fill ?? p.patternColor ?? DEFAULT_LINE_STROKE,
      fillOpacity: p.fillOpacity ?? 1,
      gradientToOpacity: p.fillOpacity ?? 1,
      fadeBottom: p.fadeBottom,
      showLine: false,
      pattern: { preset, color },
    });
  }
  for (const a of propsFor(table, "area")) {
    const stroke = a.stroke ?? a.fill ?? DEFAULT_LINE_STROKE;
    out.push({
      ...base("area", a, curveMonotoneX),
      fill: chartLoading ? "transparent" : (a.fill ?? stroke),
      fillOpacity: chartLoading ? 0 : (a.fillOpacity ?? 0.4),
      gradientToOpacity: a.gradientToOpacity ?? 0,
      gradientSpan: a.gradientSpan,
      fadeBottom: a.fadeBottom,
      showLine: a.showLine ?? true,
      valueLabels: a.showValue === true && !chartLoading
        ? { minCount: a.valueLabelMinCount ?? 2, maxCount: a.valueLabelMaxCount, format: a.valueLabelFormatter, color: a.valueLabelColor ?? stroke, fade: a.fadeValueLabels === true }
        : undefined,
    });
  }
  for (const l of propsFor(table, "line")) {
    out.push(base("line", l, curveNatural));
  }
  for (const p of propsFor(table, "profitLossLine")) {
    const positive = p.positiveColor ?? "var(--chart-positive)";
    const negative = p.negativeColor ?? "var(--chart-negative)";
    out.push({
      ...base("line", { dataKey: p.dataKey, label: p.label, stroke: positive, strokeWidth: p.strokeWidth, curve: p.curve, fadeEdges: false, showHighlight: false }, curveLinear),
      profitLoss: { positive, negative },
    });
  }
  // bklit SeriesMarkers as a child: the same point markers as `showMarkers` + `markers` on the series with that dataKey.
  for (const m of propsFor(table, "seriesMarkers")) {
    const at = out.findIndex((s) => s.dataKey === m.dataKey && s.kind !== "pattern");
    const target = at === -1 ? undefined : out[at];
    if (target) {
      out[at] = { ...target, showMarkers: true, marker: resolveMarker(m, target.stroke, m.animate) };
    }
  }
  return out;
}

/** The series config the chart context publishes (`useChart().lines`) and `ChartTooltip`'s function `dotColor` receives. */
export const lineConfigOf = (
  {
    dataKey,
    label,
    stroke,
    strokeWidth,
    yAxisId
  }
) => label === undefined ? { dataKey, stroke, strokeWidth, yAxisId } : { dataKey, label, stroke, strokeWidth, yAxisId };
