const GRANULAR_TRAVEL = 5;
const REST = {
  granular: { delta: 0.005, speed: 0.01 },
  px: { delta: 0.5, speed: 2 }
};
const SECONDS = 1000;

/** A damped spring from `u0` (displacement from the target) and `v0`, `t` seconds in: displacement and velocity. */
const springAt = (k, c, m, u0, v0, t) => {
  const w0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));
  if (Math.abs(zeta - 1) < 1e-6) {
    const b = v0 + w0 * u0;
    const e = Math.exp(-w0 * t);
    return { u: e * (u0 + b * t), v: e * (b - w0 * (u0 + b * t)) };
  }
  if (zeta < 1) {
    const a = zeta * w0;
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const b = (v0 + a * u0) / wd;
    const e = Math.exp(-a * t);
    const cos = Math.cos(wd * t);
    const sin = Math.sin(wd * t);
    return { u: e * (u0 * cos + b * sin), v: e * ((-a * u0 + wd * b) * cos + (-a * b - wd * u0) * sin) };
  }
  const s = w0 * Math.sqrt(zeta * zeta - 1);
  const r1 = -zeta * w0 + s;
  const r2 = -zeta * w0 - s;
  const c1 = (v0 - r2 * u0) / (r1 - r2);
  const c2 = u0 - c1;
  return { u: c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t), v: c1 * r1 * Math.exp(r1 * t) + c2 * r2 * Math.exp(r2 * t) };
};

const sample = (seg, nowMs) => {
  const elapsed = nowMs - seg.startMs;
  if (elapsed <= 0) { return { done: false, v: 0, x: seg.from }; }
  const { motion } = seg;
  if (motion.kind === "tween") {
    if (elapsed >= motion.durationMs) { return { done: true, v: 0, x: seg.target }; }
    const p = elapsed / motion.durationMs;
    const x = seg.from + (seg.target - seg.from) * motion.ease(p);
    const ahead = seg.from + (seg.target - seg.from) * motion.ease(Math.min(1, p + 0.001));
    return { done: false, v: ((ahead - x) / (motion.durationMs * 0.001)) * SECONDS, x };
  }
  const granular = Math.abs(seg.target - seg.from) < GRANULAR_TRAVEL;
  const restDelta = motion.restDelta ?? (granular ? REST.granular.delta : REST.px.delta);
  const restSpeed = motion.restSpeed ?? (granular ? REST.granular.speed : REST.px.speed);
  const { u, v } = springAt(motion.stiffness, motion.damping, motion.mass, seg.from - seg.target, seg.velocity, elapsed / SECONDS);
  if (Math.abs(u) <= restDelta && Math.abs(v) <= restSpeed) { return { done: true, v: 0, x: seg.target }; }
  return { done: false, v, x: seg.target + u };
};

/** One channel: at rest on `x`, or moving along a segment. */
class Channel {
  seg = null;
  constructor(x) { this.x = x; }
  get moving() { return this.seg !== null; }
  get target() { return this.seg?.target ?? this.x; }
  /** Where it is at `nowMs` (and settles there when the segment is done). */
  at(nowMs) {
    if (this.seg === null) { return this.x; }
    const s = sample(this.seg, nowMs);
    if (s.done) { this.seg = null; }
    this.x = s.x;
    return s.x;
  }
  to(target, nowMs, delayMs, motion) {
    const live = this.seg === null ? { v: 0, x: this.x } : sample(this.seg, nowMs);
    this.x = live.x;
    this.seg = live.x === target && live.v === 0 ? null : { from: live.x, motion, startMs: nowMs + delayMs, target, velocity: live.v };
  }
  jump(target) {
    this.seg = null;
    this.x = target;
  }
}

/** A sweep starting at (`fill`, `value`); `onFrame` is called on every frame it moves, and once at rest. */
export function createSweep(fill, value, onFrame) {
  const lit = new Channel(fill);
  const val = new Channel(value);
  let frame = 0;
  let paused = true;
  const tick = () => {
    frame = 0;
    const now = performance.now();
    const f = lit.at(now);
    const v = val.at(now);
    onFrame(f, v);
    if (lit.moving || val.moving) { frame = requestAnimationFrame(tick); }
  };
  const run = () => {
    if (!paused && frame === 0 && (lit.moving || val.moving)) { frame = requestAnimationFrame(tick); }
  };
  return {
    fill: () => lit.at(performance.now()),
    pause: () => {
      paused = true;
      cancelAnimationFrame(frame);
      frame = 0;
    },
    resume: () => {
      paused = false;
      run();
    },
    to: (nextFill, nextValue, { delayMs, instant, motion }) => {
      if (instant) {
        lit.jump(nextFill);
        val.jump(nextValue);
        onFrame(nextFill, nextValue);
        return;
      }
      const now = performance.now();
      if (lit.target !== nextFill) { lit.to(nextFill, now, delayMs, motion); }
      if (val.target !== nextValue) { val.to(nextValue, now, delayMs, motion); }
      run();
    },
    value: () => val.at(performance.now()),
  };
}
