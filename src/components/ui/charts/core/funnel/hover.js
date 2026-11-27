import { writeHoverIndex } from "../host-write";
import { FUNNEL_FOCUS_LAYER } from "./focus";
import { MAX_STAGES } from "./host-vars";
import { popExtra } from "./marks";
import { createFunnelPop } from "./pop-spring";

/** The hover of the funnel on `host` (read at each call). */
export function createFunnelHover(host) {
  let pop = null;
  let interaction = null;
  let scene = null;
  let hovered;
  let onHoverChange;
  let lastStage = null;

  const applyHover = stage => {
    const el = host();
    if (!el) { return; }
    // Beyond the rule cap a stage has no emphasis rules: leave the host un-hovered rather than dimming everything.
    const capped = stage === null || stage >= MAX_STAGES ? null : stage;
    writeHoverIndex(el, capped);
    pop?.to(capped);
  };

  // Controlled hover: drive the same native focus the pointer would.
  const applyControlledHover = () => {
    const target = hovered;
    if (!interaction || target === undefined) {return;}
    if (target === null) {
      interaction.setControlledFocus(null);
      return;
    }
    const point = scene?.points.find((candidate) => candidate.datum.stage === target && candidate.datum.layer === FUNNEL_FOCUS_LAYER);
    if (point) {interaction.setControlledFocus(point);}
  };

  return {
    attachPop: ({ horizontal, layers }) => {
      const el = host();
      if (!el) { return () => undefined; }
      // Ring pop springs (pop-spring.ts): velocity-preserving retarget on a hover change; the resting pop is static CSS.
      const created = createFunnelPop(el, { horizontal, layers, popOf: popExtra });
      pop = created;
      return () => {
        created.dispose();
        if (pop === created) { pop = null; }
      };
    },
    focusChanged: (point) => {
      // A rebuild with new datum objects re-reports the same stage (core dedupes only on identity + Object.is datum); one commit per stage.
      const stage = point ? point.datum.stage : null;
      if (stage === lastStage) {return;}
      lastStage = stage;
      applyHover(stage);
      onHoverChange?.(stage);
    },
    hoveredChanged: (hoveredIndex) => {
      if (hoveredIndex !== undefined) { applyHover(hoveredIndex); }
      applyControlledHover();
    },
    interaction: () => interaction,
    rendered: (context, onPlotWidth) => {
      interaction = context.interaction;
      scene = context.scene;
      onPlotWidth?.(context.scene.width);
      applyControlledHover();
    },
    // A stage's rings remount at its bklit enterComplete, stage * staggerDelay + duration (funnel-chart.tsx:241-244,268-269 vs :319-320, use-enter-complete.ts:12-27, use-mount-progress.ts:21-24):
    // a hovered stage springs up from rest again then.
    scheduleEnterComplete: ({ stages, staggerDelaySec, durationSec }) => {
      const timers = [];
      for (let stage = 0; stage < Math.min(stages, MAX_STAGES); stage += 1) {
        // Per-stage enterComplete at stage * staggerDelay + duration: use-enter-complete.ts:12-27, funnel-chart.tsx:244,268 (UPSTREAM-GAPS #38).
        timers.push(setTimeout(() => { pop?.restart(stage); }, (stage * staggerDelaySec + durationSec) * 1000));
      }
      return () => { for (const timer of timers) { clearTimeout(timer); } };
    },
    setProps: (nextHovered, nextOnHoverChange) => {
      hovered = nextHovered;
      onHoverChange = nextOnHoverChange;
    },
  };
}
