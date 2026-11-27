// RadialArea (bklit-ui's radial-area.tsx): radial areas (d3's `areaRadial`) of every chart series, stacked or overlaid from the band base, or
// a single `dataKey` area (a band between `baseDataKey` and `dataKey`), with a gradient rising outward, edge strokes and a ghost area in
// future bins. Native radialArea / radialLine marks, a run per contiguous stretch of bins; on enter the areas sweep in clockwise, each bin
// rising from the base (one frame loop over the drawn paths). The active dot rides each outer edge in the overlay.
import { areaRadial, curveBasis, curveBasisClosed, curveCatmullRom, curveCatmullRomClosed, curveLinear, curveLinearClosed, lineRadial } from "d3-shape";
import { radialArea, radialLine } from "@tanstack/charts/polar";
import { createRadialEdgeLookup } from "../edge";
import { createRadialScale, radialWedgePath } from "../geometry";
import { radialNumberAt, radialSeriesColor } from "../series";
import { onFrames } from "../spring";
import { childrenOf, dimClass, dimCss, markId, resourceId } from "./common";

const CURVES = {
  catmullRom: { open: curveCatmullRom, closed: curveCatmullRomClosed },
  basis: { open: curveBasis, closed: curveBasisClosed },
  linear: { open: curveLinear, closed: curveLinearClosed },
};

/** The clockwise sweep (RadialDotBar's cascade) and each bin's rise from the base. */
const ENTER_SPREAD_MS = 750;
const ENTER_DURATION_MS = 500;
const ENTER_TOTAL_MS = ENTER_SPREAD_MS + ENTER_DURATION_MS;
const SVG_NS = "http://www.w3.org/2000/svg";

const easeOutCubic = t => 1 - (1 - t) ** 3;

/** Per-bin points split into runs; open runs extended to their bins' edges. */
const toRuns = (points, binStartAngle, isFullCircle) => {
  if (isFullCircle && points.length > 0 && points.every((p) => p !== null)) {
    return [{ points: points, closed: true }];
  }
  const runs = [];
  let current = [];
  const flush = () => {
    const first = current[0];
    const last = current.at(-1);
    if (first && last) {
      runs.push({ closed: false, points: [{ ...first, angle: binStartAngle(first.index) }, ...current, { ...last, angle: binStartAngle(last.index + 1) }] });
    }
    current = [];
  };
  for (const p of points) {
    if (p) {
      current.push(p);
    } else {
      flush();
    }
  }
  flush();
  return runs;
};

/** The points at enter progress `p` (0–1): each bin rises from the base after a clockwise delay. */
const grow = (points, p, base, binCount) => {
  if (p >= 1) {
    return points;
  }
  const t = p * ENTER_TOTAL_MS;
  return points.map((point) => {
    const delay = (point.index / Math.max(1, binCount)) * ENTER_SPREAD_MS;
    const e = easeOutCubic(Math.min(1, Math.max(0, (t - delay) / ENTER_DURATION_MS)));
    return { ...point, inner: base + (point.inner - base) * e, outer: base + (point.outer - base) * e };
  });
};

/** The enter clip: a wedge sweeping from the start angle to the end angle, then the whole disc. */
const wedgePath = (p, r, startAngle, endAngle) => {
  const t = Math.min(1, (p * ENTER_TOTAL_MS) / ENTER_SPREAD_MS);
  if (t >= 1 - 1e-4) {
    return `M0,${-r}A${r},${r},0,1,1,0,${r}A${r},${r},0,1,1,0,${-r}Z`;
  }
  return radialWedgePath(r, startAngle, startAngle + (endAngle - startAngle) * t);
};

const runRows = runs => runs.flatMap((run, r) => run.points.map((point, i) => ({ key: `${r}-${i}`, run: r, angle: point.angle, inner: point.inner, outer: point.outer })));

export function areaLayer(
  props,
  {
    shell,
    index: L,
    uid
  }
) {
  const {
    dataKey, baseDataKey, stacked = true, color, fill = true, fillOpacity = 0.32, rampFrom, stroke = "outer", strokeWidth = 1.5, strokeOpacity = 1, strokeDasharray,
    curve = "catmullRom", ghostDataKey, ghostColor = "var(--foreground)", ghostOpacity = 0.1, maxValue: maxValueProp, activeDot = true,
    activeDotMotion = "crosshair", activeDotSpring, fadedOpacity = 0.2,
  } = props;
  const { data, series, binCount, radius, innerRadius, outerRadius, futureBins, binAngle, binStartAngle, isFullCircle, startAngle, endAngle, sharedValueScale, valueScale } = shell;
  if (binCount === 0 || outerRadius <= innerRadius) {
    return { marks: [], defs: "", css: "" };
  }

  // Raw values per layer (before scaling).
  const raws = [];
  if (dataKey) {
    raws.push({
      key: `a-${dataKey}`, seriesIndex: series.findIndex((s) => s.dataKey === dataKey),
      values: data.map((d) => {
        const hi = radialNumberAt(d, dataKey);
        if (hi === null) {
          return null;
        }
        const lo = baseDataKey ? (radialNumberAt(d, baseDataKey) ?? 0) : 0;
        return { lo: Math.max(0, lo), hi: Math.max(0, hi) };
      }),
    });
  } else {
    const cumulative = data.map(() => 0);
    series.forEach((s, seriesIndex) => {
      raws.push({
        key: `s-${seriesIndex}`, seriesIndex,
        values: data.map((d, i) => {
          const v = radialNumberAt(d, s.dataKey);
          if (v === null) {
            return null;
          }
          const lo = stacked ? (cumulative[i] ?? 0) : 0;
          const hi = lo + Math.max(0, v);
          if (stacked) {
            cumulative[i] = hi;
          }
          return { lo, hi };
        }),
      });
    });
  }
  const ghost = ghostDataKey
    ? data.map((d, i) => {
      if (!futureBins[i]) {
        return null;
      }
      const v = radialNumberAt(d, ghostDataKey);
      return v === null ? null : { lo: 0, hi: Math.max(0, v) };
    })
    : null;
  let maxValue = maxValueProp ?? 0;
  if (maxValueProp === undefined) {
    for (const raw of raws) {
      for (const v of raw.values) {
        maxValue = Math.max(maxValue, v?.hi ?? 0);
      }
    }
    for (const v of ghost ?? []) {
      maxValue = Math.max(maxValue, v?.hi ?? 0);
    }
  }
  const own = createRadialScale({ maxValue, innerRadius, outerRadius });
  const scale = maxValueProp === undefined && sharedValueScale ? valueScale : value => own(value) ?? innerRadius;
  const toPoints = values => values.map((v, index) => (v ? { index, angle: binAngle(index), inner: scale(v.lo), outer: scale(v.hi) } : null));

  const layers = [];
  if (ghost) {
    const byBin = toPoints(ghost);
    const runs = toRuns(byBin, binStartAngle, isFullCircle);
    layers.push({
      key: "ghost", seriesIndex: -2, color: ghostColor, fill: true, fillOpacity: ghostOpacity, rampFrom: 0.4, stroke: "outer", strokeOpacity: Math.min(1, ghostOpacity * 2.5),
      strokeDasharray: "3 4", runs, strokeRuns: runs, byBin,
    });
  }
  for (const raw of raws) {
    const s = series[raw.seriesIndex];
    const points = toPoints(raw.values);
    // A zero-height stacked series would trace the stack top it sits on.
    const byBin = dataKey || !stacked ? points : points.map((p) => (p && p.outer > p.inner ? p : null));
    layers.push({
      key: raw.key, seriesIndex: raw.seriesIndex, color: (dataKey ? color : undefined) ?? radialSeriesColor(s, raw.seriesIndex), fill, fillOpacity: fillOpacity * (s?.opacity ?? 1),
      rampFrom: rampFrom ?? s?.rampFrom ?? 0.25, stroke, strokeOpacity: strokeOpacity * (s?.opacity ?? 1), strokeDasharray, runs: toRuns(points, binStartAngle, isFullCircle),
      strokeRuns: toRuns(byBin, binStartAngle, isFullCircle), byBin,
    });
  }

  const factories = CURVES[curve];
  const curveOf = runs => (runs[0]?.closed === true ? factories.closed : factories.open);
  const marks = [];
  const dots = [];
  let defs = "";
  let css = "";
  const dimsDone = new Set();
  /** The paths each layer's marks draw, for the entrance: which runs they follow and which edge. */
  const drawn = [];
  layers.forEach((layer, j) => {
    const dim = layer.seriesIndex >= 0 ? layer.seriesIndex : "x";
    const dimmed = dimClass(L, dim);
    if (!dimsDone.has(dimmed)) {
      dimsDone.add(dimmed);
      css += dimCss(uid, L, dim, fadedOpacity);
    }
    if (layer.fill && layer.runs.length > 0) {
      const gradient = resourceId(uid, L, `fill${j}`);
      defs += `<radialGradient id="${gradient}" cx="0" cy="0" r="${outerRadius}" gradientUnits="userSpaceOnUse"><stop offset="${innerRadius / outerRadius}" stop-color="${layer.color}" stop-opacity="${layer.fillOpacity * layer.rampFrom}"/><stop offset="1" stop-color="${layer.color}" stop-opacity="${layer.fillOpacity}"/></radialGradient>`;
      const id = markId(L, `area${j}`);
      drawn.push({ id, runs: layer.runs, kind: "area" });
      marks.push(radialArea(runRows(layer.runs), {
        angle: (r) => r.angle, className: `bkm-rd-l bkm-rd-area ${dimmed}`, curve: curveOf(layer.runs), fill: `url(#${gradient})`, fillOpacity: 1, id,
        key: (r) => r.key, motion: false, radius: (r) => r.outer, radius1: (r) => r.inner, z: (r) => `run${r.run}`,
      }));
    }
    if (layer.stroke !== "none" && layer.strokeRuns.length > 0) {
      for (const edge of layer.stroke === "both" ? (["outer", "inner"]) : (["outer"])) {
        const id = markId(L, `${edge}${j}`);
        drawn.push({ id, runs: layer.strokeRuns, kind: edge });
        marks.push(radialLine(runRows(layer.strokeRuns), {
          angle: (r) => r.angle, className: `bkm-rd-l bkm-rd-edge ${dimmed}`, curve: curveOf(layer.strokeRuns), id, key: (r) => r.key, motion: false,
          radius: (r) => (edge === "outer" ? r.outer : r.inner), stroke: layer.color, strokeDasharray: layer.strokeDasharray,
          strokeOpacity: layer.strokeOpacity === 1 ? undefined : layer.strokeOpacity, strokeWidth, z: (r) => `run${r.run}`,
        }));
      }
      if (activeDot) {
        const lookup = createRadialEdgeLookup((context) => {
          for (const run of layer.strokeRuns) {
            lineRadial().angle((d) => d.angle).radius((d) => d.outer).curve(run.closed ? factories.closed : factories.open).context(context)(run.points);
          }
        });
        dots.push({
          key: `rd${L}-dot${j}`, lookup, showsAt: (bin) => layer.byBin[bin] !== null && layer.byBin[bin] !== undefined, motion: activeDotMotion, spring: activeDotSpring,
          r: Math.max(2.5, radius * 0.009), fill: layer.color, fillOpacity: undefined, stroke: "var(--background)", strokeWidth: 1.5, dimClass: dimmed,
        });
      }
    }
  });

  const enter = env => {
    const doc = env.defs.ownerDocument;
    const clip = doc.createElementNS(SVG_NS, "clipPath");
    const clipId = resourceId(uid, L, "enter");
    clip.setAttribute("id", clipId);
    const wedge = doc.createElementNS(SVG_NS, "path");
    clip.append(wedge);
    env.defs.append(clip);
    const groups = drawn.flatMap(({ id }) => {
      const group = env.group(id);
      return group ? [group] : [];
    });
    for (const group of groups) {
      group.setAttribute("clip-path", `url(#${clipId})`);
    }
    const targets = drawn.flatMap(({ id, runs, kind }) => childrenOf(env, id).flatMap((element, r) => {
      const run = runs[r];
      return run ? [{ element, run, kind }] : [];
    }));
    const pathOf = (run, kind, p) => {
      const factory = run.closed ? factories.closed : factories.open;
      const points = grow(run.points, p, innerRadius, binCount);
      if (kind === "area") {
        return areaRadial().angle((d) => d.angle).innerRadius((d) => d.inner).outerRadius((d) => d.outer).curve(factory)(points) ?? "";
      }
      return lineRadial().angle((d) => d.angle).radius((d) => (kind === "outer" ? d.outer : d.inner)).curve(factory)(points) ?? "";
    };
    const draw = now => {
      const p = Number.isFinite(now) ? Math.min(1, Math.max(0, (now - env.start) / ENTER_TOTAL_MS)) : 1;
      wedge.setAttribute("d", wedgePath(p, radius * 1.2, startAngle, endAngle));
      for (const { element, run, kind } of targets) {
        element.setAttribute("d", pathOf(run, kind, p));
      }
      return p < 1;
    };
    draw(env.start);
    const stop = onFrames((now) => {
      if (draw(now)) {
        return true;
      }
      finish();
      return false;
    });
    const finish = () => {
      for (const group of groups) {
        group.removeAttribute("clip-path");
      }
      clip.remove();
    };
    env.onCancel(() => {
      stop();
      draw(Number.POSITIVE_INFINITY);
      finish();
    });
  };

  return { marks, defs, css, dots, enter };
}
