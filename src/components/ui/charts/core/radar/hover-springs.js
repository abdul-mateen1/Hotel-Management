// Radar series hover scale on HOVER_SPRING (the snappy hover spring; bklit's is 400/25) (radar-area.tsx / radar-labels.tsx: 1.05 about the bbox centre, dots included), on WAAPI so a reversal keeps velocity.
// The static rules in hover-css.ts hold the hot value, the dim tween and the instant fill/stroke/dot-radius snaps.
import { isMotionNode } from "../renderer-dom";
import { springDriver } from "../motion/spring-animate";
import { HOVER_SPRING } from "../motion/springs";
import { HOVER_SCALE_DELTA, MAX_SERIES } from "./hover-css";

// Groups are queried by our own documented `className` (radar/definition.ts:199,216) and sprung with WAAPI (gaps #20/#36: no transform
// channel in `states`); a mid-tween node keeps its tween (#50).
const targetOf = (series, hovered) => (series === hovered ? HOVER_SCALE_DELTA : 0);

const springSeries = (host, series, previous, next) => {
  const rest = targetOf(series, previous);
  const target = targetOf(series, next);
  if (rest === target) { return; }
  // The area group's entrance is a native tween on its transform (role marker present): the spring only runs once that is gone.
  const area = host.querySelector(`g.bkm-radar-area.bkm-radar-s${series}`);
  if (area !== null && !isMotionNode(area)) {
    springDriver.play({ affine: true, el: area, frame: (value) => ({ transform: `scale(${1 + value})` }), rest, spring: HOVER_SPRING, target });
  }
  const dots = host.querySelector(`g.bkm-radar-dot.bkm-radar-s${series}`);
  if (dots !== null) {
    springDriver.play({ affine: true, el: dots, frame: (value) => ({ transform: `scale(${1 + value})` }), rest, spring: HOVER_SPRING, target });
  }
};

/** Retargets the previous and the new hovered series' area and dot groups from their live scale and velocity. */
const springRadarHover = (host, previous, next) => {
  for (const series of new Set([previous, next])) {
    if (series !== null && series < MAX_SERIES) { springSeries(host, series, previous, next); }
  }
};

export { springRadarHover };
