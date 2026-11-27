// Native left-to-right reveal (bklit ChartRevealClip): marks wrapped in keyed `wipe-` groups that `motion()` tweens.
import { areaY as areaYRaw, createMark, lineY as lineYRaw } from "@tanstack/charts";
import { REVEAL_EASING } from "../motion/easing";
import { resumeEnter } from "../motion/resume-enter";
import { erase } from "../erased-types";

export const wipeAt = (spec, size) => ({
  p: spec.progress(size),
  w: size.innerWidth,
  h: Math.max(0, size.innerHeight),
  pad: spec.pad?.(size),
  ms: spec.ms,
  armedAt: spec.armedAt
});

/** Composed bar rects (`bar:<dataKey>`) sit under bklit's one shared reveal clip; their hover dot guides (`bar:<dataKey>:dot`) do not. */
export const isBarRect = id => id !== undefined && id.startsWith("bar:") && !id.endsWith(":dot");

/** Keys of the wipe groups; `motion()` gives them the reveal tween (bklit's duration and cubic-bezier(0.85, 0, 0.15, 1)). */
export const WIPE_KEY = "wipe-";
export const wipeMotion = (ms, armedAt, easing = REVEAL_EASING) => {
  // bklit's clip tween starts in the effect that arms it (chart-reveal-clip.tsx:81-85); ours starts a commit later, so it resumes from the arm.
  const resumed = armedAt?.current == null ? false : resumeEnter({ delay: 0, duration: ms, easing }, armedAt.current);
  return resumed === false ? { transition: { type: "tween", duration: ms, easing } } : erase(resumed);
};

const resolveMotion = (own, context) => typeof own === "function" ? own(context) : own;

/** Wraps a mark in two keyed groups: the outer carries a static clip (x 0 .. margin-left + plot width) and translates by -(1 - p) * W, the inner back by +(1 - p) * W.
 * Keyed groups tween `transform` (a clip rect would snap). Built with `createMark`, delegating to the wrapped mark's `initialize`. */
export function wipeWrap(mark, tag, wipe, margin) {
  const pad = wipe.pad ?? 0;
  const shift = (1 - wipe.p) * (wipe.w + 2 * pad);
  const wrapScene = scene => ({
    ...scene,

    nodes: [
      {
        kind: "group",
        key: `${WIPE_KEY}o:${tag}`,
        className: "bkm-wipe-o",
        translateX: -shift,
        clip: { x: 0, y: 0, width: margin.left + wipe.w + pad, height: wipe.h + margin.top + margin.bottom },
        children: [{ kind: "group", key: `${WIPE_KEY}i:${tag}`, className: "bkm-wipe-i", translateX: shift, children: scene.nodes }],
      },
    ]
  });
  const wrapRender = render => (c) => wrapScene(render(c));
  // A mark that carries its own `motion` (composed bars: grow + stagger; `false` when not animated) would also own its top-level
  // node, the `wipe-o` group: route the wipe keys to the reveal tween and leave everything else to the mark.
  const routeMotion = own => own === undefined
    ? undefined
    : context => (context.key.startsWith(WIPE_KEY) ? wipeMotion(wipe.ms, wipe.armedAt) : resolveMotion(own, context));
  const markMotion = routeMotion(mark.motion);
  // Documented custom-mark factory (reference/custom-extensions.md "Custom marks"): the inner mark's public `initialize` result is re-rendered inside the groups.
  return erase(
    createMark((ctx) => {
      const init = erase(mark.initialize(ctx));
      const { resolveLayout } = init;
      const wrapped = { ...init, render: wrapRender(init.render) };
      const motion = routeMotion(init.motion ?? mark.motion);
      if (motion !== undefined) {
        wrapped.motion = motion;
      }
      if (resolveLayout) {
        wrapped.resolveLayout = lc => {
          const out = resolveLayout(lc);
          return { ...out, render: wrapRender(out.render) };
        };
      }
      return wrapped;
    }, markMotion),
  );
}

/** lineY / areaY that wrap each mark they build in the next numbered wipe group (`l0`, `a1`, ...) when the chart reveals. */
export function wipedMarkFactories(wipe, margin) {
  let seq = 0;
  const nextTag = prefix => {
    seq += 1;
    return `${prefix}${seq - 1}`;
  };
  const lineY = erase((rows, o) => {
    const mark = lineYRaw(rows, o);
    return wipe ? wipeWrap(erase(mark), nextTag("l"), wipe, margin) : mark;
  });
  const areaY = erase((rows, o) => {
    const mark = areaYRaw(rows, o);
    return wipe ? wipeWrap(erase(mark), nextTag("a"), wipe, margin) : mark;
  });
  return { lineY, areaY };
}
