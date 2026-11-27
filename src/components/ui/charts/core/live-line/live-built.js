import { memoCell } from "../memo";
import { buildLiveDefinition, smoothStepsFor } from "./definition";
import { commitSteps, headLabels, introEasing, sampledEasing } from "./head-ease";
import { liveCss } from "./live-css";

/** The live chart's injected rules (live-css.ts): the same for every chart. */
const LIVE_CSS = /* @__PURE__ */ liveCss();

/** One chart's render derivations: call it with the latest inputs on every render. */
export function createLiveBuilt() {
  const xTickTimesCell = memoCell();
  const hoverBoundsCell = memoCell();
  const padCell = memoCell();
  const labelsCell = memoCell();
  const introEaseCell = memoCell();
  const introEaseCssCell = memoCell();
  const builtCell = memoCell();
  return ({ frame, width, margin, plotMargin, innerHeight, windowSecs, numXTicks, lerpSpeed, pxPerMs, stepSecs, uid, dataKey: key, momentumStroke, dotColor, line, xAxis, yAxis, tooltipCfg, tooltipEnabled, tooltipUse, tailSink, grid, background, references, formatValue, formatTime }) => {
    // bklit's x labels are `numTicks` fixed slots at 0..100% of the live window; only their text re-derives as it rolls.
    // The labels under the hover pill fade natively (tickLabels.opacity reads the pointer; see live-line/definition.ts).
    const xTickTimes = xTickTimesCell([frame, xAxis?.numTicks, numXTicks, windowSecs], () => {
      const n = Math.max(2, xAxis?.numTicks ?? numXTicks);
      const start = frame?.xDomain[0] ?? 0;
      // xDomain is the view at the end of the roll; the labels' clock starts rollMs earlier, at the sample (live-xlabels.ts).
      return Array.from({ length: n }, (_, i) => start + (i * windowSecs * 1000) / (n - 1) - (frame?.rollMs ?? 0));
    });
    // Only the left/right/top/bottom of bklit's hover area: the plot inside the *requested* margin (the native plot is wider).
    const hoverBounds = hoverBoundsCell([margin, width, innerHeight], () => ({ left: margin.left, right: (width || 800) - margin.right, top: margin.top, bottom: margin.top + innerHeight }));

    // Left path cut in px, applied by CSS clip-path in the path's own coordinates (so it rides the rolling transform):
    // the left pad rows are invisible; the path starts at the first real sample (bklit's fade mask is a cut at the dot).
    const pad = padCell([frame, pxPerMs], () => {
      // The drawn path spans rows[1..length-2] (see smoothRows): the end rows only seed its tangents.
      const rows = frame?.rows ?? [];
      const first = rows.findIndex((r) => !r.pad);
      const start = rows.at(1);
      const firstReal = rows.at(first);
      return first > 1 && firstReal !== undefined && start !== undefined ? Math.round((firstReal.t - start.t) * pxPerMs * 10) / 10 : 0;
    });
    const labels = labelsCell([frame, lerpSpeed, formatValue], () => (frame ? headLabels(frame.disp0, frame.tip?.v ?? 0, lerpSpeed, formatValue) : []));

    const introEase = introEaseCell([lerpSpeed, frame?.rollMs], () => introEasing(lerpSpeed, frame?.rollMs ?? 600));
    // The same easing as a CSS timing function, for the tail's intro slide (live-css.ts).
    const introEaseCss = introEaseCssCell([introEase], () => sampledEasing(introEase));
    const built = builtCell(
      [frame, plotMargin, uid, key, momentumStroke, dotColor, line, formatValue, formatTime, xAxis, yAxis, xTickTimes, hoverBounds, innerHeight, tooltipCfg, tooltipEnabled, tooltipUse, grid, background, references, introEase, labels.at(0)?.text, pxPerMs, stepSecs],
      () =>
        frame
          ? buildLiveDefinition({
              rows: frame.rows,
              xDomain: frame.xDomain,
              yDomain: frame.yDomain,
              areaFloor: frame.areaFloor,
              margin: plotMargin,
              uid,
              dataKey: key,
              stroke: momentumStroke,
              strokeWidth: line?.strokeWidth ?? 2,
              dotColor,
              dotSize: line?.dotSize ?? 4,
              fill: line?.fill !== false,
              badge: line?.badge !== false,
              badgeLabel: labels.at(0)?.text ?? "",
              // bklit's ring rides the dot; the intro's tip follows the chart's own tween, so the ring waits for the first settle.
              pulse: line?.pulse !== false && !frame.intro && !frame.seed,
              badgeParity: frame.parity,
              dispV: frame.disp0,
              pxPerMs,
              smoothSteps: smoothStepsFor(stepSecs * 1000 * pxPerMs),
              still: frame.seed,
              tipEase: !frame.intro && !frame.seed,
              yJump: frame.jump,
              tip: frame.tip,
              rollMs: frame.rollMs,
              easing: frame.intro ? introEase : (p) => Math.floor(p * commitSteps(frame.rollMs)) / commitSteps(frame.rollMs),
              xTickTimes,
              hoverBounds,
              formatTime,
              formatValue: yAxis?.formatValue ?? formatValue,
              yPosition: yAxis?.position ?? "left",
              plotHeight: innerHeight,
              tooltipEnabled,
              tooltipUse,
              tailSink,
              tooltipBox: tooltipCfg,
              grid,
              background,
              references,
            })
          : null,
    );

    return { built, badgeLabels: labels, xTickTimes, hoverBounds, pad, headCss: LIVE_CSS, introEase, introEaseCss };
  };
}
