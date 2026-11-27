import {
  createRadialScale,
  defaultRadialLayout,
  degreesToRadians,
  isFullArc,
  niceRadialDomain,
  radialArcBounds,
  radialArcFraction,
} from "./geometry";
import { radialNumberAt, radialTimeOf } from "./series";

/** Room around the centre of a cropped partial arc for the hole and the centre content (unit radius). */
const ARC_PAD = 0.12;

/** The stage's box in units of the chart radius: the unit square of a full circle, else the arc's bounds (with the centre's room). */
export function radialStageBounds(startAngle, endAngle, fitArc) {
  if (isFullArc(startAngle, endAngle) || !fitArc) {
    return { minX: -1, maxX: 1, minY: -1, maxY: 1 };
  }
  const b = radialArcBounds(startAngle, endAngle);
  return { minX: Math.min(b.minX, -ARC_PAD), maxX: Math.max(b.maxX, ARC_PAD), minY: Math.min(b.minY, -ARC_PAD), maxY: Math.max(b.maxY, ARC_PAD) };
}

/** The smallest and largest value of any key, and the largest per-bin series stack. */
function scanValues(data, series, keys) {
  let lo = Number.POSITIVE_INFINITY;
  let hi = 0;
  let stack = 0;
  for (const d of data) {
    for (const key of keys) {
      const v = radialNumberAt(d, key);
      if (v !== null) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
    let sum = 0;
    for (const s of series) {
      sum += Math.max(0, radialNumberAt(d, s.dataKey) ?? 0);
    }
    stack = Math.max(stack, sum);
  }
  return { lo: Number.isFinite(lo) ? lo : 0, hi, stack };
}

/** The shared value domain (bklit-ui's `computeValueDomain`). */
export function radialValueDomain(input) {
  const { data, series, valueKeys, maxValue, minValue, nice } = input;
  const keys = [...series.map((s) => s.dataKey), ...valueKeys];
  const { lo, hi, stack } = scanValues(data, series, keys);
  const autoMin = minValue === "auto";
  const fixedMax = typeof maxValue === "number";
  const min = autoMin ? lo : minValue;
  let max = Math.max(hi, maxValue === "stacked" ? stack : 0);
  if (fixedMax) {
    max = maxValue;
  }
  if (!nice || (fixedMax && !autoMin)) {
    return [min, max];
  }
  const [niceMin, niceMax] = niceRadialDomain([min, Math.max(max, min)]);
  return [autoMin ? niceMin : min, fixedMax ? max : niceMax];
}

/** The shell of one pass: `width` is the stage's measured width (0 before the first measure). */
export function createRadialShell(props, width, reducedMotion) {
  const {
    data, xDataKey = "time", series, layout: layoutProp, angleType = "clock", orientation = "radial", startAngle: startDeg = 0, endAngle: endDeg,
    fitArc = true, trackNow: trackNowProp, nowIndex: nowIndexProp, maxValue: maxValueProp, minValue = 0, valueKeys, niceValues = true,
    ringGap = 0.3, animate = true,
  } = props;
  const layout = { ...defaultRadialLayout, ...layoutProp };

  // The arc and the stage --------------------------------------------------------------------------------------------------------
  const startAngle = degreesToRadians(startDeg);
  const endAngle = degreesToRadians(endDeg ?? startDeg + 360);
  const isFullCircle = isFullArc(startAngle, endAngle);
  const span = endAngle - startAngle;
  const bounds = radialStageBounds(startAngle, endAngle, fitArc);
  const boundsWidth = bounds.maxX - bounds.minX;
  const boundsHeight = bounds.maxY - bounds.minY;
  const stageWidth = Math.max(0, width);
  const radius = stageWidth / boundsWidth;
  const stage = {
    aspectRatio: boundsWidth / boundsHeight, boundsWidth, boundsHeight, width: stageWidth, height: radius * boundsHeight, cx: -bounds.minX * radius, cy: -bounds.minY * radius,
  };

  // Data ------------------------------------------------------------------------------------------------------------------------
  const binCount = data.length;
  const trackNow = trackNowProp ?? angleType === "clock";
  const futureBins = data.map((d) => trackNow && series.every((s) => radialNumberAt(d, s.dataKey) === null));
  let nowIndex = binCount - 1;
  if (nowIndexProp === undefined) {
    for (let i = binCount - 1; i >= 0; i--) {
      if (series.some((s) => radialNumberAt(data[i], s.dataKey) !== null)) {
        nowIndex = i;
        break;
      }
    }
  } else {
    nowIndex = nowIndexProp;
  }
  const totals = {};
  for (const s of series) {
    totals[s.dataKey] = 0;
  }
  data.forEach((d, i) => {
    if (futureBins[i]) {
      return;
    }
    for (const s of series) {
      totals[s.dataKey] = (totals[s.dataKey] ?? 0) + (radialNumberAt(d, s.dataKey) ?? 0);
    }
  });

  // The value scale --------------------------------------------------------------------------------------------------------------
  const sharedValueScale = maxValueProp !== undefined || orientation === "angular";
  const valueDomain = radialValueDomain({ data, series, valueKeys: valueKeys ?? [], maxValue: maxValueProp ?? "stacked", minValue, nice: niceValues });
  const innerRadius = radius * layout.bandInner;
  const outerRadius = radius * layout.bandOuter;
  const scale = createRadialScale({ minValue: valueDomain[0], maxValue: valueDomain[1], innerRadius, outerRadius });
  const valueScale = value => scale(value) ?? innerRadius;
  const valueToAngle = value => {
    const [lo, hi] = valueDomain;
    const t = hi > lo ? (value - lo) / (hi - lo) : 0;
    return startAngle + Math.min(1, Math.max(0, t)) * span;
  };
  const ringBand = index => {
    const step = (outerRadius - innerRadius) / Math.max(1, binCount);
    const gap = step * Math.min(0.95, Math.max(0, ringGap));
    const inner = innerRadius + index * step + gap / 2;
    const outer = innerRadius + (index + 1) * step - gap / 2;
    return { inner, outer, center: (inner + outer) / 2 };
  };

  // Time --------------------------------------------------------------------------------------------------------------------------
  let timeDomain = null;
  if (angleType === "time" && binCount > 0) {
    const first = radialTimeOf(data[0]?.[xDataKey]);
    const last = radialTimeOf(data[binCount - 1]?.[xDataKey]);
    if (first !== null && last !== null) {
      const step = binCount > 1 ? (last - first) / (binCount - 1) : 1;
      timeDomain = [first, first + step * binCount];
    }
  }
  const timeToAngle = time => {
    if (!timeDomain) {
      return null;
    }
    const t = typeof time === "number" ? time : time.getTime();
    const [t0, t1] = timeDomain;
    if (t < t0 || t > t1 || t1 <= t0) {
      return null;
    }
    return startAngle + ((t - t0) / (t1 - t0)) * span;
  };

  // Angles --------------------------------------------------------------------------------------------------------------------------
  const binWidth = binCount > 0 ? span / binCount : 0;
  const binStartAngle = index => startAngle + (index / Math.max(1, binCount)) * span;
  const binAngle = index => startAngle + ((index + 0.5) / Math.max(1, binCount)) * span;
  const fractionToAngle = fraction => startAngle + fraction * span;
  const angleToBin = angle => {
    const fraction = radialArcFraction(angle, startAngle, endAngle);
    if (fraction === null || binCount === 0) {
      return null;
    }
    return Math.min(binCount - 1, Math.floor(fraction * binCount));
  };

  return {
    data, xDataKey, series, binCount, size: radius * 2, radius, layout, stage, centerRadius: radius * layout.center, innerRadius, outerRadius,
    futureBins, nowIndex, trackNow, totals, animate: animate && !reducedMotion, reducedMotion, angleType, orientation, startAngle, endAngle,
    isFullCircle, binWidth, binAngle, binStartAngle, angleToBin, fractionToAngle, timeToAngle, timeDomain, valueDomain, maxValue: valueDomain[1],
    sharedValueScale, valueScale, valueToAngle, ringBand,
  };
}
