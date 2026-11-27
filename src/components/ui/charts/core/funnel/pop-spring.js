// Gap #16 (states carry no transform key, so the pop cannot be a state; posted #194): bklit HRing's velocity-keeping spring (funnel-chart.tsx:171-202)
// on the shared WAAPI driver (kit/motion/spring-animate.ts); the resting transform stays static CSS (funnel.css), the animation only draws the travel.
import { readHoverIndex } from "../host-write";
import { springDriver as driver } from "../motion/spring-animate";
import { criticalSpring, SNAPPY_HOVER_OMEGA, SNAPPY_HOVER_SPRING } from "../motion/springs";
import { range } from "../range";

const MAX_LAYERS = 8;
const MAX_STAGES = 24;
const DIM_PERCENT = 60;
/** bklit's per-stage label overlay: a motion opacity spring (funnel-chart.tsx:1011-1017) both ways. Snappy variant: SNAPPY_HOVER_SPRING (bklit: stiffness 300, damping 24). */
const LABEL_SPRING = SNAPPY_HOVER_SPRING;

/** bklit HRing: stiffness 300 - 60i, damping 24 - 3i (clamped so the outer rings of a deep funnel stay a valid spring), so each ring lands after the one inside it.
 * Snappy variant: critically damped, ring 0 on SNAPPY_HOVER_SPRING and each outer ring slower by bklit's frequency ratio (sqrt of its stiffness over 300). */
const ringSpring = layer => criticalSpring(SNAPPY_HOVER_OMEGA * Math.sqrt(Math.max(60, 300 - layer * 60) / 300));

/** The stage's group in the funnel mark (marks.ts), by stage order. */
const stageGroup = (host, stage) => host.querySelector(".bkm-stages")?.children[stage];

const ringsOf = (host, stage, layers) => {
  const rings = [];
  const group = stageGroup(host, stage);
  for (let layer = 0; layer < Math.min(layers, MAX_LAYERS); layer += 1) {
    for (const el of group?.querySelectorAll(`.bkm-l${layer}`) ?? []) { rings.push({ el, layer }); }
  }
  return rings;
};

const dimOf = (stage, hovered) => (hovered !== null && hovered !== stage ? 1 : 0);

const createFunnelPop = (host, options) => {
  // Picks up a hover already painted on the host: this pop is rebuilt when `horizontal`/`layers` change, and a fresh `null` would make the
  // next leave a no-op while the rings still sit at the hot value. The shared driver keeps the live state of the elements across the rebuild.
  let current = readHoverIndex(host);
  const targetOf = (stage, layer, hovered) => (stage === hovered ? options.popOf(layer, options.layers) : 0);
  const scaleOf = value => (options.horizontal ? `scale(1,${1 + value})` : `scale(${1 + value},1)`);
  const play = (el, layer, rest, target, from) => {
    driver.play({ affine: true, el, frame: (value) => ({ transform: scaleOf(value) }), from, rest, spring: ringSpring(layer), target });
  };

  // The label layer fades as one element, like bklit's per-stage overlay (the pill's shadow and text dim with it): `dim` 0 = full, 1 = bklit's 0.4.
  const playLabels = (stage, previous, next) => {
    const el = stageGroup(host, stage)?.querySelector(".bkm-fl");
    if (el) { driver.play({ affine: true, el, frame: (value) => ({ opacity: String(1 - (value * DIM_PERCENT) / 100) }), rest: dimOf(stage, previous), spring: LABEL_SPRING, target: dimOf(stage, next) }); }
  };

  return {
    dispose: () => { current = null; },
    restart: (stage) => {
      if (stage !== current) { return; }
      for (const { el, layer } of ringsOf(host, stage, options.layers)) { play(el, layer, 0, targetOf(stage, layer, current), 0); }
    },
    to: (stage) => {
      const previous = current;
      if (stage === previous) { return; }
      current = stage;
      // Every stage's label dims or restores when the hover enters or leaves the chart; otherwise only the two stages involved change.
      const labelled = previous === null || stage === null ? range(MAX_STAGES) : [previous, stage];
      for (const label of labelled) { playLabels(label, previous, stage); }
      for (const touched of new Set([previous, stage])) {
        if (touched !== null) {
          for (const { el, layer } of ringsOf(host, touched, options.layers)) { play(el, layer, targetOf(touched, layer, previous), targetOf(touched, layer, current)); }
        }
      }
    },
  };
};

export { createFunnelPop };
