export const IDENTITY = { k: 1, x: 0, y: 0 };

/** The camera's own transform at a `width` × `height` chart: its centre point moved to the chart's centre, scaled by `k` (bklit's `applyView`). */
export const cameraTransform = (view, width, height) => view === null ? IDENTITY : { k: view.k, x: width / 2 - view.k * view.cx, y: height / 2 - view.k * view.cy };

/** `outer` after `inner`: what bklit's camera group draws around its zoom group. */
export const compose = (outer, inner) => ({
  k: outer.k * inner.k,
  x: inner.x * outer.k + outer.x,
  y: inner.y * outer.k + outer.y
});

export const apply = (t, p) => ({
  x: p.x * t.k + t.x,
  y: p.y * t.k + t.y
});

export const invert = (t, p) => ({
  x: (p.x - t.x) / t.k,
  y: (p.y - t.y) / t.k
});

export const sameTransform = (a, b) => a.k === b.k && a.x === b.x && a.y === b.y;

/** The CSS transform of a map layer (`transform-origin` 0 0); "" at identity, so a flat map at rest carries none. */
export const transformCss = t => (t.k === 1 && t.x === 0 && t.y === 0 ? "" : `translate(${t.x}px, ${t.y}px) scale(${t.k})`);

/** Center linear, scale geometric (bklit's flight: one steady camera move instead of a swoop that overshoots on the way in). */
export const mixView = (from, to, t) => ({
  cx: from.cx + (to.cx - from.cx) * t,
  cy: from.cy + (to.cy - from.cy) * t,
  k: Math.exp(Math.log(from.k) + (Math.log(to.k) - Math.log(from.k)) * t)
});

export const mixTransform = (from, to, t) => ({
  k: Math.exp(Math.log(from.k) + (Math.log(to.k) - Math.log(from.k)) * t),
  x: from.x + (to.x - from.x) * t,
  y: from.y + (to.y - from.y) * t
});

/** The plane's CSS transform; "" when flat. */
export const planeCss = (
  {
    yaw,
    tilt,
    depth
  }
) => yaw === 0 && tilt === 0 ? "" : `translate(50%, 50%) perspective(${depth}px) translate(0, 10%) rotateX(${tilt}deg) rotateY(${yaw}deg) translate(-50%, -60%)`;

const multiply = (a, b) => {
  const out = [];
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      let sum = 0;
      for (let i = 0; i < 4; i += 1) { sum += (a[r * 4 + i] ?? 0) * (b[i * 4 + c] ?? 0); }
      out.push(sum);
    }
  }
  return out;
};

const translate3 = (x, y) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, 0, 0, 0, 0, 1];
const perspective = d => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -1 / d, 1];
const rotateX = deg => {
  const a = (deg * Math.PI) / 180;
  return [1, 0, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, 0, Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1];
};
const rotateY = deg => {
  const a = (deg * Math.PI) / 180;
  return [Math.cos(a), 0, Math.sin(a), 0, 0, 1, 0, 0, -Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1];
};

export const createPlane = (angles, width, height) => {
  if (angles.yaw === 0 && angles.tilt === 0) {return null;}
  const m = [translate3(width / 2, height / 2), perspective(angles.depth), translate3(0, height * 0.1), rotateX(angles.tilt), rotateY(angles.yaw), translate3(-width / 2, -height * 0.6)]
    .reduce(
    (acc, next) => multiply(acc, next),
    [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
  );
  const at = (r, c) => m[r * 4 + c] ?? 0;
  return {
    project: ({ x, y }) => {
      const w = at(3, 0) * x + at(3, 1) * y + at(3, 3);
      return { x: (at(0, 0) * x + at(0, 1) * y + at(0, 3)) / w, y: (at(1, 0) * x + at(1, 1) * y + at(1, 3)) / w };
    },
    unproject: ({ x: sx, y: sy }) => {
      // (m00 - sx m30) x + (m01 - sx m31) y = sx m33 - m03, and the same for y: one 2x2 solve.
      const a = at(0, 0) - sx * at(3, 0);
      const b = at(0, 1) - sx * at(3, 1);
      const c = at(1, 0) - sy * at(3, 0);
      const d = at(1, 1) - sy * at(3, 1);
      const e = sx * at(3, 3) - at(0, 3);
      const f = sy * at(3, 3) - at(1, 3);
      const det = a * d - b * c;
      if (Math.abs(det) < 1e-9) {return null;}
      return { x: (e * d - b * f) / det, y: (a * f - e * c) / det };
    },
  };
};
