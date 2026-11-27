import { alignEntranceStart } from "../entrance/entrance-origin";
import { attachTapFocus } from "../interaction/touch-focus";
import { createKeyboardFocusHold } from "../interaction/keyboard-hold";
import { afterPaint } from "../lifecycle/after-paint";
import { memoCell } from "../memo";
import { readonly, writable } from "../store";
import { createChartSurface, surfaceBox, surfaceHostStyle, surfaceOptions } from "../surface/surface";
import { funnelA11y } from "./describe";
import { createFunnelHover } from "./hover";
import { createFunnelModel, FUNNEL_ENTRANCE_ORIGINS, FUNNEL_RENDERER, FUNNEL_SURFACE_STYLE, funnelPatternTiles } from "./model";
import { resolveFunnelProps } from "./props";
import { FUNNEL_HOST_ATTRS } from "./view";

export function createFunnelController(env, initial, options = {}) {
  const selfDriven = options.commits !== "adapter";
  const { uid } = env;
  const build = createFunnelModel();
  let host = null;
  let surfaceEl = null;
  const hover = createFunnelHover(() => host);
  // Keyboard-held focus survives a pointer pass (interaction/keyboard-hold.ts).
  const hold = createKeyboardFocusHold(hover.interaction);
  const viewVersion = writable(0);
  let latestInput = initial;
  let pass;
  // The plot width the latest draw reported: only a renderPattern reads it (the tiles' origins per stage).
  let plotWidth = 0;

  // --- One pass: the memo cells keep each value's identity while its inputs hold (as React's memoised hooks did) -------------------
  const optionsCell = memoCell();
  const surfaceStyleCell = memoCell();
  const tilesCell = memoCell();
  const viewCell = memoCell();

  const derive = (
    {
      props
    }
  ) => {
    const resolved = resolveFunnelProps(props);
    const { data, color, gap, hoveredIndex, onHoverChange, ariaDescription } = resolved;
    hover.setProps(hoveredIndex, onHoverChange);
    const model = build({ hydrating: props.hydrating === true, idPrefix: uid, resolved });
    const { aspect, horizontal, patternPrefix } = model;
    const hasPattern = resolved.renderPattern !== undefined;
    const surface = optionsCell([model.definition, aspect, model.ariaLabel, ariaDescription, data, resolved.formatValue, resolved.formatPercentage, props.dataTable], () =>
      surfaceOptions({ definition: model.definition, renderer: FUNNEL_RENDERER, aspectRatio: aspect, ariaLabel: model.ariaLabel, ariaDescription, onFocusChange, onRender, a11y: funnelA11y(data, resolved.formatValue, resolved.formatPercentage, props.dataTable) }, uid));
    const surfaceStyle = surfaceStyleCell([aspect], () => surfaceHostStyle(surfaceBox({ aspectRatio: aspect }), FUNNEL_SURFACE_STYLE));
    const tiles = tilesCell([hasPattern, aspect, color, data, gap, horizontal, patternPrefix, plotWidth], () =>
      (hasPattern ? funnelPatternTiles({ aspect, color, data, gap, horizontal, patternPrefix, plotWidth }) : null));
    const view = data.length === 0
      ? null
      : viewCell([model.hostStyle, surfaceStyle, tiles, patternPrefix], () => ({
          hostAttrs: FUNNEL_HOST_ATTRS,
          hostStyle: model.hostStyle,
          surfaceStyle,
          patterns: tiles === null ? null : { prefix: patternPrefix, tiles },
        }));
    return { resolved, model, hasPattern, options: surface, view };
  };

  const current = () => {
    pass ??= derive(latestInput);
    return pass;
  };

  // --- What a draw and a focus change hand back -------------------------------------------------------------------------------------
  function onRender(context) {
    hover.rendered(context, current().hasPattern ? setPlotWidth : undefined);
  }
  function onFocusChange(point) {
    hold(point);
    hover.focusChanged(point);
  }
  // A new plot width lays the tiles out again: a new view, which the adapter renders (the renderer's options do not depend on it).
  function setPlotWidth(width) {
    if (width === plotWidth) { return; }
    plotWidth = width;
    const before = pass?.view;
    pass = derive(latestInput);
    if (pass.view !== before) { viewVersion.set(viewVersion.get() + 1); }
  }

  // --- The commit-phase work ---------------------------------------------------------------------------------------------------
  let chart;
  const surfaceOf = () => {
    chart ??= createChartSurface(current().options);
    return chart;
  };
  /** A commit's layout half: the renderer gets the latest options (RendererChart.js's layout effect). */
  const layout = () => {
    if (surfaceEl) { surfaceOf().render(surfaceEl, current().options); }
  };
  // The keys the passive work last ran for (React effects' deps); reset by `detach`, so a re-attach runs it again.
  let popLayout;
  let disposePop;
  let cancelEnterComplete;
  let hoveredApplied;
  /** A commit's passive half, in the order React ran these effects. */
  const committed = () => {
    if (!host) { return; }
    const { model, resolved } = current();
    const { horizontal, layers } = model;
    if (`${horizontal}|${layers}` !== popLayout) {
      disposePop?.();
      popLayout = `${horizontal}|${layers}`;
      disposePop = hover.attachPop({ horizontal, layers });
    }
    // Once per mount, with the mount's stages and timing.
    cancelEnterComplete ??= hover.scheduleEnterComplete({ durationSec: model.enterDurationSec, staggerDelaySec: resolved.staggerDelay, stages: resolved.data.length });
    if (hoveredApplied === undefined || !Object.is(hoveredApplied.index, resolved.hoveredIndex)) {
      hoveredApplied = { index: resolved.hoveredIndex };
      hover.hoveredChanged(resolved.hoveredIndex);
    }
  };
  let cancelPassive;
  const schedulePassive = () => {
    cancelPassive?.();
    cancelPassive = afterPaint(() => {
      cancelPassive = undefined;
      committed();
    });
  };

  let cancelAlign;
  let listenersOff;
  const listen = el => {
    // Tap focus under touch (interaction/touch-focus.ts, UPSTREAM-GAPS #39), then the keyboard hold (UPSTREAM-GAPS #42), as the shell installed them.
    const tapOff = attachTapFocus(el, hover.interaction, "tap");
    const holdOff = hold.attach(el);
    return () => {
      tapOff();
      holdOff();
    };
  };

  return {
    view: { get: () => current().view, subscribe: viewVersion.subscribe },
    tooltip: readonly(writable(null)),
    context: readonly(writable(null)),
    prepare(input) {
      latestInput = input;
      pass = derive(input);
    },
    update(input) {
      const before = pass?.view;
      latestInput = input;
      pass = derive(input);
      if (selfDriven && pass.view !== before) { viewVersion.set(viewVersion.get() + 1); }
      layout();
      if (selfDriven) { schedulePassive(); }
    },
    committed,
    attach(dom, clock) {
      host = dom.host;
      surfaceEl = dom.surface;
      // The stage grow and the label fade are CSS (styles.css funnel rules), restamped to motion's clock from the mounting pass's start.
      cancelAlign = alignEntranceStart(() => host, FUNNEL_ENTRANCE_ORIGINS, clock.renderStart);
      // Mount: TanStack's draw reports the scene and its interaction controller (`onRender`).
      surfaceOf().render(dom.surface, current().options);
      listenersOff = listen(dom.host);
      if (selfDriven) { schedulePassive(); }
    },
    // No reveal to arm: the entrance plays from the first draw and was aligned by `attach`.
    mounted() {},
    detach() {
      cancelPassive?.();
      cancelPassive = undefined;
      cancelAlign?.();
      cancelAlign = undefined;
      listenersOff?.();
      listenersOff = undefined;
      disposePop?.();
      disposePop = undefined;
      popLayout = undefined;
      cancelEnterComplete?.();
      cancelEnterComplete = undefined;
      hoveredApplied = undefined;
      chart?.destroy();
      host = null;
      surfaceEl = null;
    },
    prerender: () => surfaceOf().prerender(),
  };
}
