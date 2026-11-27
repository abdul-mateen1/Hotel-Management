import { range } from "../range";

/** funnel.css carries one index rule per stage up to this count. */
const MAX_STAGES = 24;
const MAX_LAYERS = 8;

/** Per-layer resting transform of a hot ring (`--bkm-hot<layer>`): the scale on the pop axis, precomputed so no hover rule evaluates a calc. */
const funnelHoverVars = (layers, horizontal, pop) => {
  const vars = [];
  for (const layer of range(Math.min(layers, MAX_LAYERS))) {
    const scale = 1 + pop(layer, layers);
    vars.push([`--bkm-hot${layer}`, horizontal ? `scale(1, ${scale})` : `scale(${scale}, 1)`]);
  }
  return Object.fromEntries(vars);
};

/** Entrance duration, easing, grow origin and stage stagger (the stage index is `--bkm-fi` in funnel.css). */
const funnelEntranceVars = input => Object.fromEntries([
  ["--bkm-e-dur", `${Math.round(input.curve.durationMs)}ms`],
  ["--bkm-e-ease", input.curve.ease],
  ["--bkm-e-origin", input.horizontal ? "0% 50%" : "50% 0%"],
  ["--bkm-e-stagger", `${Math.round(input.staggerDelaySec * 1000)}ms`],
]);

export { funnelEntranceVars, funnelHoverVars, MAX_STAGES };
