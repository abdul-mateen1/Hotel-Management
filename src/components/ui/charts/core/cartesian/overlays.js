// Decorative overlay marks for the cartesian kit: reference areas, projection lines, terminal markers and event markers, all native marks (rect, lineY, dot, text, ruleX)
// wrapped in `decorative()` so they never take focus.
import { createMark, dot, lineY, rect } from "@tanstack/charts";
import { d3Curve } from "@tanstack/charts/d3/shape";
import { pushDecorative, yScaleForAxis } from "./build-state";
import { curveLinear } from "d3-shape";
import { declaredBefore, propsFor } from "../carriers/table";
import { userGradients } from "../gradients";
import { axisId, toDate } from "./series";
import { erase } from "../erased-types";
import { scopePaintUrl } from "../resource-ids";
import { referencePatternId, usesReferencePattern } from "./reference-pattern";

// bklit buildHorizontalTangentBezierPath (tension 0.45): horizontal tangents with control points 0.45·dx in from each end.
// curveBumpX is the same shape at 0.5·dx, which lengthens the curve and drifts the dash phase.
const PROJECTION_TENSION = 0.45;
const noop = () => undefined;
const curveProjectionBezier = (context) => {
  let point = 0;
  let px = 0;
  let py = 0;
  return {
    areaStart: noop,
    areaEnd: noop,
    lineStart() {
      point = 0;
    },
    lineEnd: noop,
    point(x, y) {
      if (point === 0) {
        context.moveTo(x, y);
      } else {
        const dx = (x - px) * PROJECTION_TENSION;
        context.bezierCurveTo(px + dx, py, x - dx, y, x, y);
      }
      point = 1;
      px = x;
      py = y;
    },
  };
};

/** ChartMarkers children plus bklit MarkerGroup children (one marker group each), in one list. */
export function chartMarkerProps(table) {
  return [
    ...propsFor(table, "chartMarkers"),
    ...propsFor(table, "markerGroup").map((g) => ({ items: g.markers, size: g.size, showLines: g.showLine, maxFanned: g.maxFanned, forceOpen: g.forceOpen, marginLeft: g.marginLeft, marginTop: g.marginTop, borderColor: g.borderColor, borderWidth: g.borderWidth, isMuted: g.isMuted })),
  ];
}

/** bklit MarkerGroup's grouping (markers/chart-markers.tsx): same-date markers, in first-seen order. Shared by the scene and the click handler (marker-springs.ts). */
export function groupMarkerItems(items) {
  const byDate = new Map();
  for (const it of items) {
    const k = toDate(it.date).getTime();
    byDate.set(k, [...(byDate.get(k) ?? []), it]);
  }
  return [...byDate.values()];
}

// The roles drawn as series by the cartesian kit (series.ts).
const SERIES_ROLES = ["line", "area", "patternArea"];
const SHADOW_FILL = "black";
const MARKER_BORDER = "var(--chart-marker-border)";
const FAN_RADIUS = 50;
const FAN_ANGLE = 160;
// bklit draws marker icons as HTML flex-centred in a 28px disc box; its glyph lands 1px below the SVG middle-baseline text (measured, /charts/markers and /charts/line at 390: 423 -> 22 diff px).
const ICON_DY = 1;

function eventMarkers(
  {
    id,
    mi,
    groups,
    set
  }
) {
  const size = set.size ?? 28;
  const showLines = set.showLines !== false;
  const { maxFanned } = set;
  // bklit MarkerGroup `portalX = x + marginLeft`, `portalY = y + marginTop` (marker-group.tsx:185-186): the fan anchors off the marker by the gap to the chart margin (zero when unset, as ChartMarkers passes it).
  const r = size / 2;
  const icon = (x, y, v) => ({
    kind: "label",
    key: `${id}:icon`,
    x,
    y,
    text: String(v ?? ""),
    anchor: "middle",
    baseline: "middle",
    fontSize: size * 0.5,
    style: { fill: "var(--chart-marker-foreground)" }
  });
  const disc = (x, y, color) => ({
    kind: "dot",
    key: `${id}:disc`,
    x,
    y,
    radius: r,
    style: { fill: color ?? "var(--chart-marker-background)", stroke: set.borderColor ?? MARKER_BORDER, strokeWidth: set.borderWidth ?? 1.5 }
  });
  // bklit's fan disc is `rounded-full shadow-lg` (box-shadow 0 10px 15px -3px / 0 4px 6px -4px, rgb 0 0 0 / .1); a CSS drop-shadow has no negative spread, so each layer is a blurred, shrunk circle behind the disc (radius attribute = rest radius, disc radius minus the spread, so any `size` works).
  // Offset and blur come from styles.css `.bkm-evt-sh*`; core/motion/marker-springs.ts springs them to bklit's hover shadow (hot radius = the disc radius, the `.bkm-evt-act:hover` rule in styles.css).
  const shadows = key => [1, 2].map((layer) => ({ kind: "dot", key: `${key}:sh${layer}`, className: `bkm-evt-sh bkm-evt-sh${layer}`, x: 0, y: 0, radius: r - (layer === 1 ? 3 : 4), style: { fill: SHADOW_FILL } }));
  const fanItem = (key, k, a, it, gi) => {
    const itemKey = `${key}:item${k}`;
    const discNodes = [...shadows(itemKey), { ...disc(0, 0, it.color), key: `${itemKey}:disc`, className: "bkm-evt-item-disc" }, { ...icon(0, ICON_DY, it.icon), key: `${itemKey}:icon` }];
    // bklit MarkerCircleHTML `hasAction` (marker-group.tsx:473): hover 1.15 / press 0.95 springs (marker-springs.ts), pointer cursor, click.
    const hasAction = Boolean(it.onClick ?? it.href);
    const press = { kind: "group", key: `${itemKey}:press`, className: `bkm-evt-act bkm-evt-act-${mi}-${gi}-${k}`, children: discNodes };
    return {
      kind: "group",
      key: itemKey,
      className: "bkm-evt-item",
      children: [{ kind: "group", key: `${itemKey}:at`, translateX: Math.cos(a) * FAN_RADIUS, translateY: Math.sin(a) * FAN_RADIUS, children: hasAction ? [press] : discNodes }],
    };
  };
  const badge = (key, n) => {
    const bx = r + 2;
    return {
      kind: "group",
      key: `${key}:badge`,
      className: "bkm-evt-badge",
      children: [
        { kind: "dot", key: `${key}:badge-disc`, x: bx, y: -bx, radius: 9, style: { fill: "var(--chart-marker-badge-background)" } },
        {
          kind: "label",
          key: `${key}:badge-count`,
          x: bx,
          y: -bx,
          text: String(n),
          anchor: "middle",
          baseline: "middle",
          fontSize: 11,
          fontWeight: 600,
          style: { fill: "var(--chart-marker-badge-foreground)" },
        },
      ],
    };
  };
  const groupScene = (g, gi, x, chart) => {
    const key = `${id}:g${gi}`;
    const n = g.items.length;
    const first = g.items.at(0);
    const children = [];
    if (showLines) {
      children.push({
        kind: "rule",
        key: `${key}:rule`,
        className: "bkm-evt-rule",
        x1: 0,
        x2: 0,
        y1: r + 4,
        y2: chart.height + 8,
        style: { stroke: MARKER_BORDER, strokeOpacity: 0.6, strokeWidth: 1, strokeDasharray: "4 4", lineCap: "round" },
      });
    }
    const body = [
      { kind: "dot", key: `${key}:shadow`, x: 0, y: 2, radius: r, style: { fill: SHADOW_FILL, fillOpacity: 0.15 } },
      { ...disc(0, 0, first?.color), key: `${key}:disc` },
      { ...icon(0, ICON_DY, first?.icon), key: `${key}:icon` },
    ];
    if (n > 1) {
      body.push(badge(key, n));
    }
    const bodyGroup = { kind: "group", key: `${key}:body`, className: "bkm-evt-body", children: body };
    // bklit MarkerGroup `isMuted` (marker-group.tsx:153, 114-118): the resting body sits at opacity 0.4; the fan hides it, so only the resting state shows it.
    const restBody = set.isMuted === true ? { kind: "group", key: `${key}:muted`, style: { opacity: 0.4 }, children: [bodyGroup] } : bodyGroup;
    // bklit's transparent hover rect (covers the disc with room for the badge); a cluster's grows to the fan area. It sits under the fan so an actionable fan disc takes the pointer first.
    children.push(restBody, { kind: "rect", key: `${key}:hit`, className: "bkm-evt-hit", x: -size * 0.75, y: -size, width: size * 1.5, height: size * 1.5, style: { fill: "transparent" } });
    if (n > 1) {
      // bklit MarkerGroup `maxFanned` (marker-group.tsx:148-149): only the first N fan out; the badge keeps the full count.
      const fanned = maxFanned === undefined ? g.items : g.items.slice(0, maxFanned);
      const angleAt = k => ((-90 - FAN_ANGLE / 2 + (fanned.length > 1 ? (k * FAN_ANGLE) / (fanned.length - 1) : 0)) * Math.PI) / 180;
      const fan = [
        { kind: "dot", key: `${key}:core`, className: "bkm-evt-core", x: 0, y: 0, radius: r / 2, style: { fill: MARKER_BORDER } },
        ...fanned.map((it, k) => fanItem(key, k, angleAt(k), it, gi)),
      ];
      children.push({ kind: "group", key: `${key}:fan`, translateX: (set.marginLeft ?? chart.x) - chart.x, translateY: (set.marginTop ?? chart.y) - chart.y, children: fan });
    }
    const openSuffix = set.forceOpen === true ? " bkm-evt-open" : "";
    return {
      kind: "group",
      key,
      className: n > 1 ? `bkm-evt bkm-evt-cluster${openSuffix}` : "bkm-evt",
      ariaHidden: true,
      translateX: x,
      translateY: chart.y - 8,
      children,
    };
  };
  return erase(createMark(() => ({
    id,
    channels: {},
    render: ({ scales, chart }) => {
      const nodes = groups.flatMap((g, gi) => {
        const x = scales.x.map(g.date);
        return Number.isFinite(x) ? [groupScene(g, gi, x, chart)] : [];
      });
      return { nodes: [{ kind: "group", key: id, ariaHidden: true, children: nodes }], points: [] };
    },
  })));
}

function referenceMarkers(
  {
    id,
    mid,
    size,
    fill,
    yScaleId,
    top,
    bottom
  }
) {
  const h = size / 2;
  const tri = (cx, key, edgeY, dir) => ({
    kind: "area",
    key: `${id}:${key}`,
    points: [[cx - h, edgeY], [cx + h, edgeY], [cx, edgeY + dir * size]],
    style: { fill, stroke: "none" }
  });
  return erase(createMark(() => ({
    id,
    channels: {},
    render: ({ scales }) => {
      const cx = scales.x.map(mid);
      const yScale = scales[yScaleId] ?? scales.y;
      const topY = yScale.map(top);
      const bottomY = yScale.map(bottom);
      if (!Number.isFinite(cx) || !Number.isFinite(topY) || !Number.isFinite(bottomY)) {
        return { nodes: [], points: [] };
      }
      return { nodes: [{ kind: "group", key: id, ariaHidden: true, children: [tri(cx, "top", topY, 1), tri(cx, "bottom", bottomY, -1)] }], points: [] };
    },
  })));
}

/** bklit ReferenceArea: fill band, dashed top/bottom edges (both faded at the left/right ends, see styles.css `refarea`), optional bracket markers at the centre, 420ms fade-in. */
function referenceAreaMarks(
  r,
  {
    index: i,
    uid,
    xDomain,
    yDomain
  }
) {
  const out = [];
  const stroke = r.stroke ?? "var(--chart-foreground-muted)";
  const x1 = r.x1 === undefined ? xDomain[0] : toDate(r.x1);
  const x2 = r.x2 === undefined ? xDomain[1] : toDate(r.x2);
  const top = r.y2 ?? yDomain[1];
  const bottom = r.y1 ?? yDomain[0];
  const onAxis = yScaleForAxis(r.yAxisId);
  const fade = r.fadeEdges === false ? "-solid" : "";
  const dash = (r.strokeStyle ?? "dashed") === "dashed" ? (r.strokeDasharray ?? "4,4").replace(",", " ") : undefined;
  pushDecorative(
    out,
    rect([r], {
      id: `refarea${fade}:${i}:fill`,
      ...onAxis,
      x1: () => x1,
      x2: () => x2,
      y1: () => bottom,
      y2: () => top,
      // A pattern replaces the solid fill (bklit reference-area.tsx:200); its tile is in the chart's defs host (markup/resources.ts).
      fill: usesReferencePattern(r) ? scopePaintUrl(`url(#${referencePatternId(i)})`, uid) : (r.fill ?? "color-mix(in oklch, var(--chart-foreground-muted) 12%, transparent)"),
      fillOpacity: r.fillOpacity ?? 1,
      inset: 0,
    }),
  );
  for (const [edge, y] of [["top", top], ["bottom", bottom]]) {
    pushDecorative(
      out,
      lineY([x1, x2], erase({
        id: `refarea${fade}:${i}:${edge}`,
        ...onAxis,
        x: (d) => d,
        y: () => y,
        stroke,
        strokeWidth: r.strokeWidth ?? 1,
        strokeDasharray: dash,
        lineCap: "butt",
      })),
    );
  }
  if (r.showMarkers === true) {
    // bklit bracketMarkerPath: a size x size triangle based on the band edge with its tip pointing inward.
    const mid = new Date((x1.getTime() + x2.getTime()) / 2);
    pushDecorative(out, referenceMarkers({ id: `refarea-marker:${i}`, mid, size: r.markerSize ?? 6, fill: r.markerColor ?? "var(--chart-1)", yScaleId: onAxis.yScale ?? "y", top, bottom }));
  }
  return out;
}

/** The projection's data with its end pulled in from the plot edge: bklit resolveVisibleEndX stops the tail short by endpointRadius + strokeWidth / 2 + 1 (radius 0 without the end marker); the end y is kept, so the last point just moves left (gradient follows). */
function visibleTail(p, xDomain, innerWidth) {
  const last = p.data.at(-1);
  const spanMs = xDomain[1].getTime() - xDomain[0].getTime();
  if (!last || innerWidth <= 0 || spanMs <= 0) {
    return p.data;
  }
  const radius = p.showEndpoints === false || p.showEndMarker === false ? 0 : (p.endpointRadius ?? 5);
  const endX = ((toDate(last.date).getTime() - xDomain[0].getTime()) / spanMs) * innerWidth;
  const visibleEndX = Math.min(endX, Math.max(0, innerWidth - (radius + (p.strokeWidth ?? 2) * 0.5 + 1)));
  if (visibleEndX >= endX) {
    return p.data;
  }
  return [...p.data.slice(0, -1), { ...last, date: new Date(xDomain[0].getTime() + (visibleEndX / innerWidth) * spanMs) }];
}

function projectionMark(
  p,
  {
    index: i,
    uid,
    xDomain,
    innerWidth,
    gradients,
    wipe
  }
) {
  const stroke = p.stroke ?? "var(--chart-3)";
  let paint = stroke;
  if (p.strokeStyle === "gradient") {
    const id = `${uid}-proj-${i}`;
    gradients.push({
      id,
      x1: 0,
      y1: 0,
      x2: 1,
      y2: 0,
      stops: [
        { offset: 0, color: p.gradientStart ?? stroke },
        // bklit projection-line.tsx:107-108: the end defaults to --chart-5, the start to the stroke.
        { offset: 1, color: p.gradientEnd ?? "var(--chart-5)" },
      ],
    });
    paint = `url(#${id})`;
  }
  const wrap = wipe ?? (m => m);
  const options = erase({
    id: `projection:${i}`,
    ...yScaleForAxis(p.yAxisId),
    x: (d) => toDate(d.date),
    y: (d) => d.value,
    curve: d3Curve(p.curveKind === "bezier" ? curveProjectionBezier : curveLinear),
    stroke: paint,
    strokeWidth: p.strokeWidth ?? 2,
    strokeOpacity: p.strokeOpacity ?? 1,
    // bklit projection-line.tsx:112: dashed "6,4" unless the caller overrides it.
    strokeDasharray: (p.strokeDasharray ?? "6,4").replaceAll(",", " "),
    lineCap: "round",
  });
  return wrap(lineY(visibleTail(p, xDomain, innerWidth), options), `p${i}`);
}

/** bklit StaticSeriesPointMarker: filled core (default transparent) plus an outer ring, on the last row. */
function terminalMarks(t, ti, last, xKey) {
  const out = [];
  const stroke = t.stroke ?? "var(--chart-1)";
  const r = t.radius ?? 5;
  const gap = t.ringGap ?? 0;
  const sw = t.strokeWidth ?? 1.5;
  const xy = {
    ...yScaleForAxis(t.yAxisId),
    x: d => toDate(d[xKey]),
    y: d => Number(d[t.dataKey]),
  };
  pushDecorative(out, dot([last], erase({ id: `terminal:${ti}:ring`, ...xy, r: r + gap + sw / 2, fill: "none", stroke, strokeWidth: sw })));
  if (t.fill !== undefined && t.fill !== "" && t.fill !== "transparent") {
    pushDecorative(out, dot([last], erase({ id: `terminal:${ti}:core`, ...xy, r, fill: t.fill })));
  }
  return out;
}

export function buildOverlays(table, rows, xKey, uid, wipe) {
  const xValues = [];
  const yValues = [];
  const projectionYValues = new Map();
  const gradients = [...userGradients(table)];
  const projections = propsFor(table, "projectionLine");
  for (const p of projections) {
    for (const pt of p.data) {
      xValues.push(toDate(pt.date));
      const axis = axisId(p.yAxisId);
      projectionYValues.set(axis, [...(projectionYValues.get(axis) ?? []), pt.value]);
    }
  }
  const terminals = propsFor(table, "terminalMarker");
  const references = propsFor(table, "referenceArea");
  for (const r of references) {
    if (r.y1 !== undefined) {
      yValues.push(r.y1);
    }
    if (r.y2 !== undefined) {
      yValues.push(r.y2);
    }
  }
  const markers = chartMarkerProps(table);

  const marks = (yDomain, xDomain, innerWidth = 0, under) => {
    const out = [];
    for (const [i, r] of references.entries()) {
      // bklit paints children in JSX order: a ReferenceArea declared before the series sits beneath them (callers that pass `under`).
      const bandOut = under !== undefined && declaredBefore(table, r, SERIES_ROLES) ? under : out;
      bandOut.push(...referenceAreaMarks(r, { index: i, uid, xDomain, yDomain }));
    }
    for (const [i, p] of projections.entries()) {
      pushDecorative(out, projectionMark(p, { index: i, uid, xDomain, innerWidth, gradients, wipe }));
    }
    const last = rows.at(-1);
    if (last !== undefined) {
      for (const [ti, t] of terminals.entries()) {
        out.push(...terminalMarks(t, ti, last, xKey));
      }
    }
    for (const [mi, m] of markers.entries()) {
      const groups = groupMarkerItems(m.items).map((items) => ({ date: toDate(items[0].date), items }));
      out.push(eventMarkers({ id: `evtmarker:${mi}`, mi, groups, set: m }));
    }
    return out;
  };
  return { xValues, yValues, projectionYValues, gradients, marks };
}
