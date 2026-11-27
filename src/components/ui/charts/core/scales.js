import { tickIncrement, ticks, timeTickInterval, timeTicks } from "./scale-ticks";

function create(kind, initial, initialRange) {
  let [d0, d1] = initial;
  let [r0, r1] = initialRange;
  let clamped = false;
  let rounded = false;
  let unknownValue;
  const temporal = kind !== "linear";

  const normalize = (x, a, b) => (b - a ? (x - a) / (b - a) : Number.isNaN(b - a) ? Number.NaN : 0.5);
  const clampX = (x) => (clamped ? Math.max(Math.min(d0, d1), Math.min(Math.max(d0, d1), x)) : x);
  const toNumber = (value) => (value instanceof Date ? +value : temporal ? +new Date(+(value)) : +(value));
  const present = (t) => (temporal ? new Date(t) : t);
  // d3-scale `continuous.js` bimap: a descending input interval is normalized and interpolated reversed, which keeps its rounding.
  const map = (x, a0, a1, b0, b1, round) => {
    const [from0, from1, to0, to1] = a1 < a0 ? [a1, a0, b1, b0] : [a0, a1, b0, b1];
    const t = normalize(x, from0, from1);
    const v = to0 * (1 - t) + to1 * t;
    return round ? Math.round(v) : v;
  };

  const scale = x => {
    const v = x == null ? Number.NaN : +(x);
    return Number.isNaN(v) ? unknownValue : map(clampX(v), d0, d1, r0, r1, rounded);
  };
  scale.invert = (y) => present(clampX(map(y, r0, r1, d0, d1, false)));
  scale.domain = (...args) => {
    if (args.length === 0) return [present(d0), present(d1)];
    d0 = toNumber(args[0][0]);
    d1 = toNumber(args[0][1]);
    return scale;
  };
  scale.range = (...args) => {
    if (args.length === 0) return [r0, r1];
    r0 = args[0][0];
    r1 = args[0][1];
    return scale;
  };
  scale.rangeRound = (value) => {
    r0 = value[0];
    r1 = value[1];
    rounded = true;
    return scale;
  };
  scale.clamp = (...args) => {
    if (args.length === 0) return clamped;
    clamped = !!args[0];
    return scale;
  };
  scale.unknown = (...args) => {
    if (args.length === 0) return unknownValue;
    unknownValue = args[0];
    return scale;
  };
  scale.ticks = (count) => {
    if (kind === "linear") return ticks(d0, d1, count ?? 10);
    return timeTicks(kind === "utc", new Date(d0), new Date(d1), count ?? 10);
  };
  scale.nice = (count) => {
    if (temporal) {
      const interval = timeTickInterval(kind === "utc", d0, d1, count ?? 10);
      if (!interval) return scale;
      // d3-scale `nice.js`: floor the lower end and ceil the upper end of the (possibly reversed) domain.
      if (d1 < d0) [d0, d1] = [interval.ceil(d0), interval.floor(d1)];
      else [d0, d1] = [interval.floor(d0), interval.ceil(d1)];
      return scale;
    }
    // d3-scale `linear.js` nice: iterate tickIncrement until the step stops changing.
    let start = Math.min(d0, d1);
    let stop = Math.max(d0, d1);
    let prestep;
    for (let iteration = 0; iteration < 10; iteration++) {
      const step = tickIncrement(start, stop, count ?? 10);
      if (step === prestep) {
        [d0, d1] = d1 < d0 ? [stop, start] : [start, stop];
        return scale;
      }
      if (step > 0) {
        start = Math.floor(start / step) * step;
        stop = Math.ceil(stop / step) * step;
      } else if (step < 0) {
        start = Math.ceil(start * step) / step;
        stop = Math.floor(stop * step) / step;
      } else return scale;
      prestep = step;
    }
    // d3-scale leaves the domain untouched when the step never settles (domains straddling zero at count 1 oscillate).
    return scale;
  };
  scale.copy = () => {
    const next = create(kind, [d0, d1], [r0, r1]);
    next.clamp(clamped);
    next.unknown(unknownValue);
    if (rounded) next.rangeRound([r0, r1]);
    return next;
  };
  return scale;
}

export const scaleLinear = () => create("linear", [0, 1], [0, 1]);
export const scaleTime = () => create("time", [+new Date(2000, 0, 1), +new Date(2000, 0, 2)], [0, 1]);
export const scaleUtc = () => create("utc", [Date.UTC(2000, 0, 1), Date.UTC(2000, 0, 2)], [0, 1]);
