// The live chart's per-tick frame: the types the roll is described with, and the pure helpers that read it (the y domain on
// screen under a roll, bklit's y label step).
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { pickNiceInterval } from "./live-yaxis";

/** d3 `nice()` (default 10 ticks), as bklit's yScale applies to the eased domain. */
export function niceDomain(domain) {
  const [lo, hi] = scaleLinear().domain(domain).nice().domain();
  return [lo, hi];
}

/** How far the roll has eased at frame time `time`: 1 with no roll, 0 before its start is stamped. */
export function rollEase(r, time) {
  if (!r) {
    return 1;
  }
  return r.at === null ? 0 : r.ease(Math.min(1, Math.max(0, (time - r.at) / r.dur)));
}
/** The roll's y transform at frame time `time`: from its start (`s`,`t`) to identity on its own easing, from the stamped start. */
export function rollYAt(r, time) {
  if (!r) {
    return { s: 1, t: 0 };
  }
  const e = rollEase(r, time);
  return { s: 1 + (r.s - 1) * (1 - e), t: r.t * (1 - e) };
}
export function shownDomain(y, roll, top, height) {
  const s = roll.s > 0 ? roll.s : 1;
  const at = screen => y[1] - (((screen - roll.t) / s - top) * (y[1] - y[0])) / (height || 1);
  return [at(top + height), at(top)];
}
/** Steps bklit's raw y domain one rAF tick (nextAnimFrame, live-line-chart.tsx:105-127, :383-431), from 0..100 (:349-355):
 * an edge moving outward jumps to its target, one moving inward closes `lerp` of the gap. */
export function stepRaw(p, target, lerp) {
  const raw = p.raw ?? [0, 100];
  raw[0] = target[0] < raw[0] ? target[0] : target[0] + (raw[0] - target[0]) * (1 - lerp);
  raw[1] = target[1] > raw[1] ? target[1] : target[1] + (raw[1] - target[1]) * (1 - lerp);
  p.raw = raw;
  return raw;
}
export function pickStep(p, domain, height, minGap) {
  const [lo, hi] = niceDomain(domain);
  if (hi - lo !== p.range) {
    p.range = hi - lo;
    p.interval = pickNiceInterval(p.range, height, minGap, p.interval);
  }
  return p.interval;
}
