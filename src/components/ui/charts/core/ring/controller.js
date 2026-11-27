// The RingChart controller (core/chart/controller.ts): the Ring carriers and props -> the ring model (model.ts) -> one native definition,
// hosted on TanStack's plain svg renderer through the renderer adapter (core/surface/surface.ts; every mark is `motion: false`, so `motion()`
// would have nothing to drive), and everything around it: the fluid width, the entrance alignment, the hover (the focus report, a controlled
// `hoveredIndex`, the host's `data-hover` and the ring springs), the keyboard hold, tap focus, and the public context (`useRing()`).
// Hover never re-renders an adapter: the index goes to the hover source (polar/hover.ts), which the host mirror, the springs and the centre read.
//
// Timing (bklit's is the spec). A fluid chart mounts at the width ParentSize's chain delivers (bklit ring-chart.tsx:465: ResizeObserver ->
// rAF, size/fluid-width.ts), so the surface mounts after `attach`, once the view shows it: the adapter renders the surface elements and hands the
// surface element to `setSurface`; a fixed `size` shows it from the first pass. An adapter drives it in one of two ways (`commits`):
//   "adapter" (React): `prepare` while rendering, `update` after every commit (layout: the surface mounts or is destroyed, the renderer is
//     handed its options as RendererChart.js's layout effect did, the width follow re-attaches), `committed` after every commit's paint
//     (passive: the first measure, tap focus, the controlled hover, the keyboard hold, the host's hover mirror, in the shell's effect order).
//     A width change from inside is a new `view`; the adapter re-renders and its next commit hands it over.
//   "self" (the ports): `update` does all three; a change from inside (a width) or a new surface element reaches the renderer in a microtask
//     and its passive work runs after the next paint (lifecycle/after-paint.ts).
// The ring has no reveal gate: its entrance starts with the first draw (the tracks' CSS keyframes, the progress layer's sweep), aligned to
// motion's clock when the surface mounts (entrance-origin.ts), so `mounted` has nothing to arm.
import { createSvgChartRenderer } from "@tanstack/charts/svg/renderer";
import { propsFor } from "../carriers/table";
import { alignEntranceStart } from "../entrance/entrance-origin";
import { createKeyboardFocusHold } from "../interaction/keyboard-hold";
import { attachTapFocus } from "../interaction/touch-focus";
import { afterPaint } from "../lifecycle/after-paint";
import { memoCell } from "../memo";
import { createPolarHover, polarHoverValue, watchHostHover } from "../polar/hover";
import { measureNoText } from "../polar/measure-no-text";
import { MAX_INDEX } from "../polar/polar-dim";
import { INITIAL_WIDTH_PX, createFluidWidth } from "../size/fluid-width";
import { writable } from "../store";
import { createChartSurface, surfaceOptions } from "../surface/surface";
import { ringA11y } from "../polar/describe";
import { createRingContext, ringContextValue } from "./context";
import { RING_GRID_CARRIER, RING_LABELS_CARRIER } from "./decor-roles";
import { ringIndexOf } from "./definition";
import { MIN_RING_SIZE_PX, RING_ENTRANCE_ORIGINS, createRingModel } from "./model";
import { RING_HOST_ATTRS, ringSurfaceStyle } from "./view";

/** The carrier role of `Ring` in the table: React reads its children (ring/model.tsx `classifyRingChildren`), a port registers each `Ring`. */
export const RING_CARRIER = "ring";
export { RING_GRID_CARRIER, RING_LABELS_CARRIER };

const NONE = [];
// The ring reports values in its centre (RingCenter), not a tooltip: the definition has `tooltip: false`.
const NO_TOOLTIP = { get: () => null, subscribe: () => () => undefined };
// The width follow drops changes under half a pixel (size/fluid-width.ts `follow`).
const FOLLOW_EPSILON_PX = 0.5;

const isFixed = size => size !== undefined && size !== 0;

export function createRingController(env, initial, options = {}) {
  const selfDriven = options.commits !== "adapter";
  // Only the id is read: the ring's entrance and hover take no chart config, and a static preview plays the entrance as a live chart does.
  const { uid } = env;
  let host = null;
  // The surface element handed over (`setSurface`) and the one the renderer is mounted in.
  let surfaceEl = null;
  let mountedIn = null;
  // The public context's `containerRef`, and the host the hit test reads its live ring scale from (definition.ts `scaleOf`).
  const containerRef = { current: null };
  let clock;
  // "self": when a pass after `attach` showed the surface (the port renders it in that task, as React's mounting render starts), so a fluid
  // chart's entrance counts from there, not from setup. React's clock is live (its latest render's start).
  let surfaceShownAt;
  // `performance.now()` at the start of the pass that mounts the surface: motion's creation clock for the progress sweep and the tracks' entrance.
  const renderStart = {
    get current() {
      return surfaceShownAt ?? clock?.renderStart ?? null;
    },
  };
  const viewVersion = writable(0);
  const contextVersion = writable(0);
  const bump = store => { store.set(store.get() + 1); };
  // The first width on ParentSize's chain, then the host's own observer (size/fluid-width.ts); a fixed chart is ready from the start.
  const fluid = createFluidWidth(INITIAL_WIDTH_PX, isFixed(initial.props.size));
  const hover = createPolarHover(ringIndexOf);
  // The mounted chart's interaction controller (from each draw's `onRender`), read at event time by the hold and tap focus.
  let interaction = null;
  // Keyboard-held focus survives a pointer pass (interaction/keyboard-hold.ts, gap #42).
  const hold = createKeyboardFocusHold(() => interaction);
  const ringModel = createRingModel();
  const ringContext = createRingContext();
  // TanStack's React `Chart` (dist/react/Chart.js): the svg renderer over `renderChartSvg`.
  const renderer = createSvgChartRenderer();
  let latestInput = initial;
  let pass;

  function onFocusChange(point) {
    hold(point);
    hover.focusChange(point);
  }
  function onRender(context) {
    interaction = context.interaction;
  }

  // --- One pass: the memo cells keep each value's identity while its inputs hold (as React's useMemo did) -------------------------
  const optionsCell = memoCell();
  const surfaceStyleCell = memoCell();
  const viewCell = memoCell();

  const derive = (
    {
      props,
      table
    }
  ) => {
    const {
      data, size: fixedSize, strokeWidth = 12, ringGap = 6, baseInnerRadius = 60, startAngle = -Math.PI / 2, endAngle = (3 * Math.PI) / 2,
      enterTransition, enterStaggerScale = 1, geometryScrubbing = false, hoveredIndex, onHoverChange, ariaLabel = "Ring chart", ariaDescription, padding,
    } = props;
    const fixed = isFixed(fixedSize);
    const { width, ready } = fluid.get();
    const size = fixed ? fixedSize : width;
    hover.update({ hoveredIndex, onHoverChange });
    // The Ring carriers' props in declaration order; none keeps one empty list, so the model's cells hold.
    const rings = table.has(RING_CARRIER) ? propsFor(table, RING_CARRIER) : NONE;
    // The first RingGrid and RingLabels, as bklit renders whichever it is given (a second draws twice there; one here).
    const grid = table.has(RING_GRID_CARRIER) ? propsFor(table, RING_GRID_CARRIER).at(0) : undefined;
    const labels = table.has(RING_LABELS_CARRIER) ? propsFor(table, RING_LABELS_CARRIER).at(0) : undefined;
    const model = ringModel({
      baseInnerRadius, data, endAngle, enterStaggerScale, enterTransition, fixedSize, geometryScrubbing, grid, labels, padding,
      hostRef: containerRef, hoverSource: hover.source, renderStart, ringGap, rings, size, startAngle, strokeWidth,
    });
    const stable = ringContext({
      baseInnerRadius, containerRef, data, endAngle, enterStaggerScale, enterTransition, fit: model.fit, geometryScrubbing,
      getColor: model.getColor, getRingRadii: model.getRingRadii, ringGap, size, startAngle, strokeWidth, totalValue: model.totalValue,
    });
    // TanStack's `Chart` options (dist/react/Chart.js over RendererChart.js:42-62): the chart drawn at `size` px square, no text to measure.
    const surface = optionsCell([model.definition, size, ariaLabel, ariaDescription, data, table], () => surfaceOptions({
      ariaDescription, ariaLabel, definition: model.definition, height: size, initialWidth: size, measureText: measureNoText, onFocusChange, onRender, renderer, width: size,
      a11y: ringA11y(data, table),
    }, uid));
    const { collapsed } = model;
    const showSurface = ready && !collapsed;
    const surfaceStyle = surfaceStyleCell([size], () => ringSurfaceStyle(size));
    const hostStyle = collapsed ? model.boxStyle : model.hostStyle;
    const view = viewCell([hostStyle, collapsed, showSurface, surfaceStyle, surface], () => ({ hostAttrs: RING_HOST_ATTRS, hostStyle, collapsed, showSurface, surfaceStyle, surface }));
    return { fixed, ready, fluidCollapsed: width < MIN_RING_SIZE_PX, hoveredIndex, geometryScrubbing, collapsed, ringSprings: model.ringSprings, stable, options: surface, view };
  };

  const current = () => {
    pass ??= derive(latestInput);
    return pass;
  };

  // --- The commit-phase work ---------------------------------------------------------------------------------------------------
  let chart;
  const surfaceOf = () => {
    chart ??= createChartSurface(current().options);
    return chart;
  };
  let cancelAlign;
  let followed;
  let unfollow;
  const unmountSurface = () => {
    cancelAlign?.();
    cancelAlign = undefined;
    chart?.destroy();
    mountedIn = null;
    interaction = null;
  };
  /** A commit's layout half, in the shell's order: the surface's own layout effects (EntranceAlign, then RendererChart's), then the width follow. */
  const layout = () => {
    const el = host;
    if (!el) {
      return;
    }
    if (mountedIn !== null && mountedIn !== surfaceEl) {
      unmountSurface();
    }
    if (surfaceEl !== null) {
      if (mountedIn === null) {
        // EntranceAlign's layout effect, before the renderer mounts: the tracks' CSS entrance re-stamped to motion's clock (entrance/entrance-origin.ts).
        cancelAlign = alignEntranceStart(() => host, RING_ENTRANCE_ORIGINS, renderStart.current ?? "frame");
        mountedIn = surfaceEl;
      }
      // Every commit hands the renderer its latest options and mounts it the first time (RendererChart.js's layout effect).
      surfaceOf().render(surfaceEl, current().options);
    }
    // useFluidWidth's follow (its layout effect, keyed on enabled, ready and the fluid collapse).
    const { fixed, ready, fluidCollapsed } = current();
    const key = `${fixed}|${ready}|${fluidCollapsed}`;
    if (key !== followed) {
      followed = key;
      unfollow?.();
      unfollow = !fixed && ready ? fluid.follow(el, FOLLOW_EPSILON_PX) : undefined;
    }
  };
  // The keys the passive work last ran for (the shell's effects' deps); reset by `detach`, so a re-attach runs it again.
  let measuredKey;
  let cancelMeasure;
  let tapOff;
  let controlled;
  let holdOff;
  let watchedKey;
  let unwatch;
  /** A commit's passive half, in the order the shell ran these effects. */
  const committed = () => {
    const el = host;
    if (!el) {
      return;
    }
    const { fixed, ready, hoveredIndex, geometryScrubbing, collapsed } = current();
    // useFluidWidth's first measure (keyed on enabled and ready).
    const measure = `${fixed}|${ready}`;
    if (measure !== measuredKey) {
      measuredKey = measure;
      cancelMeasure?.();
      cancelMeasure = !fixed && !ready ? fluid.measure(el) : undefined;
    }
    // A tap focuses the ring under it, under touch (UPSTREAM-GAPS #39).
    tapOff ??= attachTapFocus(el, () => interaction, "tap");
    // A controlled `hoveredIndex` into the source (usePolarHover's effect on the prop).
    if (controlled === undefined || !Object.is(controlled.index, hoveredIndex)) {
      controlled = { index: hoveredIndex };
      hover.control(hoveredIndex);
    }
    holdOff ??= hold.attach(el);
    // The host's `data-hover` mirror and the springs retargeted from it (useHostHoverAttr, keyed on enabled and the collapse).
    const watch = `${geometryScrubbing}|${collapsed}`;
    if (watch !== watchedKey) {
      watchedKey = watch;
      unwatch?.();
      unwatch = watchHostHover(hover.source, () => host, !geometryScrubbing, MAX_INDEX, (target, previous, next) => { current().ringSprings(target, previous, next); });
    }
  };
  let cancelPassive;
  let microtask = false;
  const schedulePassive = () => {
    cancelPassive?.();
    cancelPassive = afterPaint(() => {
      cancelPassive = undefined;
      committed();
    });
  };
  /** "self": a change reaches the renderer in a microtask, never inside the renderer's or the observer's callbacks, and its passive work runs
   * after the paint. A surface element the port renders for the change arrives through `setSurface`, which schedules again if this one ran. */
  const scheduleLayout = () => {
    if (!selfDriven || microtask) {
      return;
    }
    microtask = true;
    queueMicrotask(() => {
      microtask = false;
      if (host) {
        layout();
        schedulePassive();
      }
    });
  };
  /** A new pass for `input`; "self": tells the port's view and context, and stamps a surface the change shows once attached (its render starts now). */
  const advance = input => {
    const before = pass;
    latestInput = input;
    pass = derive(input);
    if (!selfDriven) {
      return;
    }
    if (host !== null && pass.view.showSurface && before?.view.showSurface !== true) {
      surfaceShownAt = performance.now();
    }
    if (pass.view !== before?.view) { bump(viewVersion); }
    if (pass.stable !== before?.stable) { bump(contextVersion); }
  };
  // A width from the measure or the follow: a new pass, as useFluidWidth's state update re-rendered the shell ("adapter": the view tells it).
  fluid.subscribe(() => {
    const before = pass?.view;
    advance(latestInput);
    if (!selfDriven && pass?.view !== before) { bump(viewVersion); }
    scheduleLayout();
  });

  // The public context: built when read, from the latest pass's stable half and the hovered ring; the same object while both hold.
  const contextCell = memoCell();
  const context = {
    get: () => {
      const { stable } = current();
      const hovered = hover.source.getHovered();
      return contextCell([stable, hovered], () => ringContextValue(stable, polarHoverValue(hover.source, hovered)));
    },
    subscribe: (listener) => {
      const offs = [hover.source.subscribe(listener), contextVersion.subscribe(listener)];
      return () => { for (const off of offs) { off(); } };
    },
  };

  return {
    view: { get: () => current().view, subscribe: viewVersion.subscribe },
    tooltip: NO_TOOLTIP,
    context,
    stable: { get: () => current().stable, subscribe: contextVersion.subscribe },
    hover: hover.source,
    setSurface: (surface) => {
      if (surface === surfaceEl) {
        return;
      }
      surfaceEl = surface;
      if (host) { scheduleLayout(); }
    },
    prepare(input) {
      latestInput = input;
      pass = derive(input);
    },
    update(input) {
      advance(input);
      layout();
      if (selfDriven) { schedulePassive(); }
    },
    committed,
    attach(dom, nextClock) {
      host = dom.host;
      // SAFETY: an adapter's chart host is a <div> (the public context types the ref as one).
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
      containerRef.current = dom.host;
      clock = nextClock;
      layout();
      if (selfDriven) { schedulePassive(); }
    },
    // Nothing to arm (see the head of this file): the centre's roll-in is its own leaf's (polar/center.ts `createFlowIntro`).
    mounted: () => undefined,
    detach() {
      cancelPassive?.();
      cancelPassive = undefined;
      unmountSurface();
      unfollow?.();
      unfollow = undefined;
      followed = undefined;
      cancelMeasure?.();
      cancelMeasure = undefined;
      measuredKey = undefined;
      tapOff?.();
      tapOff = undefined;
      controlled = undefined;
      holdOff?.();
      holdOff = undefined;
      unwatch?.();
      unwatch = undefined;
      watchedKey = undefined;
      host = null;
      containerRef.current = null;
    },
    prerender: () => surfaceOf().prerender(),
  };
}
