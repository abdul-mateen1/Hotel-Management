// The plot families' hover emphasis as static, chart-scoped CSS (the controller's owned <style>), built so a pointer move costs no style
// work: while the pointer is on the chart (`data-bkm-hover`, raised once on enter and dropped on leave) whole mark groups dim, one opacity
// per group (never a write or a rule per node); the hovered item comes back at full strength as the renderer's own focus layer
// (`whenFocused(mark, { match: "key" })`, core/plot/definition.ts `focusCopy`), which the renderer shows by toggling a few `visibility`
// attributes. Moving from item to item therefore changes no attribute any rule reads. A legend row dims the other series the same way
// (`data-bkm-legend`). bklit dims everything but the hovered category to 0.3 over its 150ms ease (the snappy variant: the hover profile).
import { HOVER_TRANSITION_CSS } from "../motion/springs";

/** bklit's bar dim (core/bar/model.ts FADED_OPACITY). */
export const PLOT_FADED_OPACITY = 0.3;

/** A mark's group in the marks layer (its `id`; a line with a `z` channel keys its group `id:<z>`), not its focus copy. */
export const markGroup = id => `.ts-chart__marks>g:is([data-ts-key="${id}"],[data-ts-key^="${id}:"]):not([data-ts-focus-layer])`;

/** The hover dims: each group fades to its `dim` while the pointer is on the chart. */
export function hoverDimCss(scope, groups, dim = PLOT_FADED_OPACITY) {
  if (groups.length === 0) {
    return "";
  }
  const rules = [];
  const whole = groups.filter((g) => g.lines === undefined);
  if (whole.length > 0) {
    rules.push(`${scope} :is(${whole.map((g) => markGroup(g.id)).join(",")}){transition:opacity ${HOVER_TRANSITION_CSS}}`);
  }
  for (const group of groups) {
    const value = group.dim ?? dim;
    if (group.lines === undefined) {
      rules.push(`${scope}[data-bkm-hover] ${markGroup(group.id)}{opacity:${value}}`);
    } else {
      const nodes = `${markGroup(group.id)}>*`;
      rules.push(`${scope} ${nodes}{transition:stroke-opacity ${HOVER_TRANSITION_CSS}}`, `${scope}[data-bkm-hover] ${nodes}{stroke-opacity:${Math.round(value * (group.lines.strokeOpacity ?? 1) * 1000) / 1000}}`);
    }
  }
  return rules.join("");
}

/** A legend row hovered (and the pointer off the chart): every series' groups but the row's dim. `series[s]` lists series `s`'s mark ids. */
export function legendDimCss(scope, series, dim = PLOT_FADED_OPACITY) {
  const rules = [];
  for (const [s] of series.entries()) {
    const others = series.flatMap((ids, o) => (o === s ? [] : ids.map(markGroup)));
    if (others.length > 0) {
      rules.push(`${scope}[data-bkm-legend="${s}"]:not([data-bkm-hover]) :is(${others.join(",")}){opacity:${dim}}`);
    }
  }
  return rules.join("");
}

/** `@keyframes bkm-plot-fade`: what a late part (arrows, labels, a status rule) fades in with, after the marks' entrance. */
export const PLOT_FADE_KEYFRAMES = "@keyframes bkm-plot-fade{from{opacity:0}}";

/** Mark groups fading in `delayMs` after the first paint (`backwards`: nothing is held once it has played, so the hover dims stay live). */
export const lateFadeCss = (scope, ids, delayMs, durationMs = 400) => ids.length === 0 ? "" : `${scope} :is(${ids.map(markGroup).join(",")}){animation:bkm-plot-fade ${durationMs}ms ease-out ${Math.round(delayMs)}ms backwards}`;

/** `@keyframes bkm-plot-pop`: a dot's entrance (the renderer gives dots none on a first paint): it scales up from its centre as it fades in. */
export const PLOT_POP_KEYFRAMES = "@keyframes bkm-plot-pop{from{opacity:0;transform:scale(0)}}";

/** Each `tag` node of mark `id` pops in at its own delay (`delays[i]` ms for the i-th node, the mark's rows in order), over `durationMs`. */
export function popInCss(scope, id, tag, delays, durationMs = 420) {
  const nodes = `${scope} ${markGroup(id)}>${tag}`;
  const rules = [`${nodes}{transform-box:fill-box;transform-origin:center}`];
  for (const [i, delay] of delays.entries()) {
    rules.push(`${nodes}:nth-child(${i + 1}){animation:bkm-plot-pop ${durationMs}ms cubic-bezier(.34,1.4,.64,1) ${Math.round(delay)}ms backwards}`);
  }
  return rules.join("");
}

/** `@keyframes bkm-plot-wipe`: bklit's line and area reveal, left to right (its ChartRevealClip), as a clip on the marks' groups. */
export const PLOT_WIPE_KEYFRAMES = "@keyframes bkm-plot-wipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}";

/** The marks layer revealed left to right over `durationMs` from the first paint, on bklit's reveal ease (one clip for every mark, so
 * series that start or end at different times reveal together). */
export const wipeInCss = (scope, durationMs) => `${scope} .ts-chart__marks{animation:bkm-plot-wipe ${Math.round(durationMs)}ms cubic-bezier(.85,0,.15,1) backwards}`;
