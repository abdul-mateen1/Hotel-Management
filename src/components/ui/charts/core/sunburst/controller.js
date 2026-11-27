// The SunburstChart controller (core/chart/controller.ts): the tree -> arcs -> one native `sunburst` definition inside `polar`, hosted by the
// renderer adapter with the native `motion()` entrance and drill, and everything the shell orchestrated around it: the drill-down focus (internal
// or controlled), the hover store and its host emphasis (hover-grow.ts), the keyboard hold, press focus under touch, the click guard (pointer-hold.ts),
// Escape (zoom.ts), the stage's measured width (the hover metrics), the entrance's alignment, host vars and settle (intro.ts), and the stable
// context (`useSunburstStable`). Hover never re-renders an adapter: it lives in the hover store (only leaves subscribe) and on the host.
//
// Timing (bklit's is the spec, as the shell ran it). An adapter drives it in one of two ways (`SunburstControllerOptions.commits`):
//   "adapter" (React): `prepare` while rendering (the shell's render: the hover frame, the zoom's latest focus, the entrance frame, the definition),
//     `update` after every commit (layout: the renderer is handed its options as RendererChart.js's layout effect did, a new `playKey` remounts
//     it as the keyed RendererChart did, <EntranceAlign> mounts while the entrance plays), `attach` / `detach` at mount (layout), `committed`
//     after every commit's paint (passive: the shell's effects, deduplicated by their deps). A change from inside (a click or key zoom, the stage
//     resizing, the entrance settling) is a new `view`; the adapter re-renders and its next commit hands it over.
//   "self" (the ports): `update` does all three; a change from inside is handed to the renderer in a microtask and its passive work runs after
//     the next paint (lifecycle/after-paint.ts). `mounted` has nothing to arm: the sunburst has no ready gate, its entrance runs on the sector
//     layer's clock from the mount and settles from the passive work.
import { createChartCursor } from "@tanstack/charts/cursor";
import { motion } from "@tanstack/charts/motion";
import { propsFor } from "../carriers/table";
import { userGradients } from "../gradients";
import { alignEntranceStart } from "../entrance/entrance-origin";
import { erase } from "../erased-types";
import { attachTapFocus } from "../interaction/touch-focus";
import { createKeyboardFocusHold } from "../interaction/keyboard-hold";
import { afterPaint } from "../lifecycle/after-paint";
import { memoCell } from "../memo";
import { readonly, writable } from "../store";
import { createChartSurface, surfaceOptions } from "../surface/surface";
import { sunburstA11y } from "./describe";
import { descriptionOf } from "../a11y/layer";
import { createResizeBox } from "../size/resize";
import { buildArcs } from "./arcs";
import { hoveredArcId, sunburstStableValue } from "./context";
import { buildDefinition } from "./definition";
import { applyControlledCursor, createSunburstHover, reapplyPushOnPaint, reportSunburstFocus, watchHoverGrow } from "./hover-grow";
import { createSunburstIntro, SUNBURST_ENTRANCE_ORIGINS, sweepOf } from "./intro";
import { createPointerHold } from "./pointer-hold";
import { DEFAULT_ARIA_DESCRIPTION, DEFAULT_HOVER_POP, DEFAULT_SIZE, resolveFocus, sceneCenter, sunburstAriaLabel, sunburstHostStyle, sunburstMetrics, sunburstStageStyle } from "./shell";
import { createSectorFeed, createSectorLayer } from "./sunburst-layer";
import { createSunburstZoom, zoomToNode } from "./zoom";
import { SUNBURST_ROLES, SUNBURST_SURFACE_STYLE } from "./view";

/** The last `SunburstSegment` per arc index and the last `SunburstLabels` win, as the shell's children read did. */
const carriersOf = table => {
  const segments = new Map();
  for (const segment of propsFor(table, SUNBURST_ROLES.segment)) {
    segments.set(segment.index, segment);
  }
  const labels = propsFor(table, SUNBURST_ROLES.labels).at(-1) ?? null;
  const gradients = userGradients(table);
  const center = propsFor(table, SUNBURST_ROLES.center).at(-1);
  return { centerClass: center?.className === "" ? undefined : center?.className, gradients, gradientsKey: JSON.stringify(gradients), hasCenter: propsFor(table, SUNBURST_ROLES.center).length > 0, labels, labelsKey: JSON.stringify(labels), segmentKey: JSON.stringify([...segments.values()]), segments };
};

const sameKeys = (a, b) => b !== undefined && a.length === b.length && a.every((value, i) => Object.is(value, b[i]));

export function createSunburstController(env, initial, options = {}) {
  // The shell never read `staticPreview` or the chart config, so `env` gives the sunburst only its id.
  const selfDriven = options.commits !== "adapter";
  const { uid } = env;
  let host = null;
  let stage = null;
  let surfaceEl = null;
  const viewVersion = writable(0);
  const contextVersion = writable(0);
  const bump = store => { store.set(store.get() + 1); };
  let latestInput = initial;
  let pass;
  let changedFromInside = () => undefined;

  // --- What the renderer reports back, read by the definition's lazy getters, the listeners and the zoom ---------------------------------
  let interaction = null;
  let scene = null;
  let center = null;
  // Where this play's render began (performance.now): the sector layer's entrance clock, <EntranceAlign>'s origin and the entrance hit test's.
  const renderStart = { current: null };
  // The arcs of the last hover path written to the host (`data-bk-path`), for the zoom's snap.
  const hoverPath = { current: [] };
  const registry = new Map();
  const pushes = new Map();
  const trail = new Map();
  const cursor = createChartCursor();
  const renderer = motion({ initial: "always" });
  const tooltip = writable(null);
  // bklit's sunburst has no tooltip (the hint names the hovered path): the surface reports no body, so `tooltip` stays empty.

  // --- The shell's state and its neutral parts -------------------------------------------------------------------------------------------
  let internalFocusId;
  const setInternalFocusId = id => {
    if (id !== internalFocusId) {
      internalFocusId = id;
      changedFromInside();
    }
  };
  const hover = createSunburstHover();
  const hold = createKeyboardFocusHold(() => erase(interaction));
  const zoom = createSunburstZoom();
  const pointerHold = createPointerHold(() => interaction, zoom.zoomable);
  const entrance = createSunburstIntro(() => { changedFromInside(); });
  // The stage's measured box (bklit's react-use-measure, first hop; size/resize.ts): bklit draws in a size-unit viewBox, so the hover padding and
  // pop shrink with its width. It starts at the first `size`, as the shell's useResizeBox did.
  const firstSize = initial.props.size ?? DEFAULT_SIZE;
  const stageBox = createResizeBox({ height: firstSize, width: firstSize });
  stageBox.subscribe(() => { changedFromInside(); });

  // --- One pass: the memo cells keep each value's identity while its inputs hold (as the shell's useMemo did) ---------------------------
  const modelCell = memoCell();
  const sweepCell = memoCell();
  const arcByIdCell = memoCell();
  const zoomToCell = memoCell();
  const feedCell = memoCell();
  const layerCell = memoCell();
  const definitionCell = memoCell();
  const optionsCell = memoCell();
  const stableCell = memoCell();
  const attrsCell = memoCell();
  const hostStyleCell = memoCell();
  const stageStyleCell = memoCell();
  const viewCell = memoCell();

  const current = () => {
    pass ??= derive(latestInput);
    return pass;
  };

  function onRender(context) {
    interaction = erase(context.interaction);
    ({ scene } = context);
    center = sceneCenter(context.scene);
    zoom.handFocusOver(context.scene);
  }
  function onChartFocus(point) {
    const { arcById, frame } = current();
    reportSunburstFocus(point, { arcById, holdFocus: hold, host, setHoveredArcIndex: frame.setHoveredArcIndex });
  }

  function derive(
    {
      props,
      table
    }
  ) {
    const { data, size = DEFAULT_SIZE, playKey = 0, focusId: focusIdProp, onFocusChange, hoveredIndex, onHoverChange, hoverPop = DEFAULT_HOVER_POP, padding, enterTransition, enterStaggerScale = 1, ariaLabel, ariaDescription } = props;
    const model = modelCell([data], () => buildArcs(data));
    // The shell's useState(model.rootId): the first pass's root.
    internalFocusId ??= model.rootId;
    const isFocusControlled = focusIdProp !== undefined;
    const { focus, focusId } = resolveFocus(model, isFocusControlled ? focusIdProp : internalFocusId);
    const arcById = arcByIdCell([model.arcs], () => new Map(model.arcs.map((arc) => [arc.id, arc])));
    const { segments, segmentKey, labels, labelsKey, hasCenter, centerClass, gradients, gradientsKey } = carriersOf(table);
    const frame = hover.update({ arcs: model.arcs, hoveredIndex, onHoverChange });
    const { growPadding, popPx } = sunburstMetrics({ hoverPop, maxDepth: model.maxDepth, padding, size, stageWidth: stageBox.get().width });
    // Keyed on the transition's values (a bezier by its numbers: an inline array is a new one every render).
    const ease = enterTransition?.ease;
    const sweep = sweepCell([enterTransition?.type, enterTransition?.duration, Array.isArray(ease) ? ease.join(",") : ease, enterTransition?.stiffness, enterTransition?.damping, enterTransition?.mass], () => sweepOf(enterTransition));
    const sweepMs = sweep.ms;
    const { setHoveredArcIndex } = frame;
    const zoomTo = zoomToCell([focusId, model.focusById, isFocusControlled, onFocusChange, setHoveredArcIndex], () => nextId => {
      zoomToNode({ focusById: model.focusById, focusId, host, hoverPath: hoverPath.current, isFocusControlled, onFocusChange, setHoveredArcIndex, setInternalFocusId }, nextId);
    });
    zoom.update({ arcById, focus, holdFocus: hold, model, zoomTo });
    const { hostVars, introMs, settled } = entrance.update({ arcs: model.arcs, enterStaggerScale, playKey, sweepCss: sweep.css, sweepMs });
    // One feed and layer per chart: the layer's composition must be a stable object across definition rebuilds (a changed renderer remounts it).
    const feed = feedCell([size], () => createSectorFeed(size));
    const sectorRenderer = layerCell([feed], () => createSectorLayer(feed, renderStart));
    const definition = definitionCell([model, arcById, focus, segmentKey, labelsKey, gradientsKey, hasCenter, centerClass, sweepMs, sweep, enterStaggerScale, feed, sectorRenderer, popPx, growPadding, frame.isHoverControlled], () =>
      (focus === undefined || model.maxDepth === 0
        ? null
        : buildDefinition({
          center: () => center,
          centerClass,
          controlled: frame.isHoverControlled,
          controller: cursor,
          enterStaggerScale,
          feed,
          focus,
          gradients,
          hasCenter,
          hoverPop: popPx,
          idPrefix: uid,
          hoveredId: () => hoveredArcId(hover.store),
          introAt: () => renderStart.current,
          isIntro: entrance.isIntro,
          labels,
          model,
          moving: pointerHold.moving,
          noteSource: zoom.noteSource,
          padding: growPadding,
          pushes,
          registry,
          scene: () => scene,
          sectorRenderer,
          segments,
          sweepEase: sweep.fn,
          sweepMs,
          trail,
        })));
    const label = sunburstAriaLabel(data, ariaLabel);
    const surface = definition === null
      ? null
      : optionsCell([definition, label, ariaDescription, data, table], () => {
        // The summary of its data, then its own keyboard help (zoom included), unless the reader describes it.
        const a11y = sunburstA11y(data, table);
        const described = ariaDescription ?? [descriptionOf(a11y.describe)?.summary, DEFAULT_ARIA_DESCRIPTION].filter(Boolean).join(" ");
        return surfaceOptions(erase({ ariaDescription: described, ariaLabel: label, aspectRatio: 1, definition, onFocusChange: onChartFocus, onRender, onSelect: zoom.selectZoom, renderer, a11y }), uid);
      });
    const stable = stableCell([data, focus, focusId, model, size, zoomTo], () => sunburstStableValue({ data, focus, focusId, model, size, zoomTo }));
    const hostAttrs = attrsCell([settled], () => ({ "data-bk-intro": settled ? undefined : "" }));
    const hostStyle = hostStyleCell([size, JSON.stringify(hostVars)], () => sunburstHostStyle(size, hostVars));
    const stageStyle = stageStyleCell([size], () => sunburstStageStyle(size));
    const view = viewCell([stable !== null, definition !== null, hostAttrs, hostStyle, stageStyle, surface], () => ({
      drawn: definition !== null,
      hostAttrs,
      hostStyle,
      shown: stable !== null,
      stageStyle,
      surface,
      surfaceStyle: SUNBURST_SURFACE_STYLE,
    }));
    return { arcById, definition, feed, focusDepth: focus?.depth ?? 0, frame, hoveredIndex, introMs, model, options: surface, playKey, popPx, settled, stable, view };
  }

  // --- The commit-phase work ---------------------------------------------------------------------------------------------------
  let chart;
  const surfaceOf = opts => {
    chart ??= createChartSurface(opts);
    return chart;
  };
  // The play the mounted chart shows: the shell keyed its RendererChart by `playKey`, so a new one mounts a fresh chart (the entrance replays).
  let mountedPlay;
  let cancelAlign;
  let syncing = false;
  /** A commit's layout half: <EntranceAlign> while the entrance plays (it rendered before the renderer), then the renderer gets the latest options. */
  const layout = () => {
    const el = surfaceEl;
    if (!el || !host) {
      return;
    }
    const { definition, settled, options: opts, playKey } = current();
    const aligning = definition !== null && !settled;
    if (aligning && cancelAlign === undefined) {
      cancelAlign = alignEntranceStart(() => host, SUNBURST_ENTRANCE_ORIGINS, renderStart.current ?? "frame", true);
    } else if (!aligning && cancelAlign !== undefined) {
      cancelAlign();
      cancelAlign = undefined;
    }
    if (opts === null) {
      return;
    }
    if (playKey !== mountedPlay) {
      mountedPlay = playKey;
      chart?.destroy();
    }
    syncing = true;
    try {
      surfaceOf(opts).render(el, opts);
    } finally {
      syncing = false;
    }
  };

  // The deps the passive work last ran for (the shell's effects'); reset by `detach`, so a re-attach runs it again.
  let syncedHover;
  let listenersOff;
  let played;
  let cancelPlay;
  let pushedFeed;
  let pushOff;
  let cursorDeps;
  let growDeps;
  let growOff;
  /** The mount listeners: the stage's size, press focus under touch (UPSTREAM-GAPS #39), the keyboard hold (#42), Escape, the click guard and move flag. */
  const listen = (el, stageEl) => {
    const offs = [stageBox.observe(stageEl), attachTapFocus(el, () => erase(interaction), "press"), hold.attach(el), zoom.attach(el), pointerHold.attach(el, stageEl)];
    return () => { for (const off of offs) { off(); } };
  };
  /** A commit's passive half, in the order the shell ran these effects. */
  const committed = () => {
    const { frame, hoveredIndex, playKey, introMs, feed, definition, model, focusDepth, popPx } = current();
    // A controlled hoveredIndex is committed into the store.
    const hoverKeys = [frame.isHoverControlled, hoveredIndex];
    if (!sameKeys(hoverKeys, syncedHover)) {
      syncedHover = hoverKeys;
      hover.syncControlled(hoveredIndex);
    }
    if (listenersOff === undefined && host !== null && stage !== null) {
      listenersOff = listen(host, stage);
    }
    // The settle timer of this play (intro.ts `play`).
    const playKeys = [playKey, introMs];
    if (!sameKeys(playKeys, played)) {
      played = playKeys;
      cancelPlay?.();
      cancelPlay = entrance.play(playKey, introMs);
    }
    if (feed !== pushedFeed) {
      pushedFeed = feed;
      pushOff?.();
      pushOff = reapplyPushOnPaint(feed, () => host);
    }
    // A controlled hoveredIndex addresses its sector through the cursor, after each change of it or of the definition.
    const controlledId = frame.hoveredArc?.id ?? null;
    const cursorKeys = [controlledId, frame.isHoverControlled, definition];
    if (!sameKeys(cursorKeys, cursorDeps)) {
      cursorDeps = cursorKeys;
      if (frame.isHoverControlled) { applyControlledCursor(cursor, registry, controlledId); }
    }
    // The host emphasis, watched again when the scene is rebuilt so the hover is re-applied to the new sectors.
    const growKeys = [host, model.arcs, definition, focusDepth, model.maxDepth, popPx];
    if (!sameKeys(growKeys, growDeps)) {
      growDeps = growKeys;
      growOff?.();
      growOff = watchHoverGrow({ arcs: model.arcs, focusDepth, host: () => host, hoverPath, hoverPop: popPx, hoverStore: hover.store, maxDepth: model.maxDepth, pushes });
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
  const notify = (before, after) => {
    if (after.view !== before?.view) { bump(viewVersion); }
    if (after.stable !== before?.stable) { bump(contextVersion); }
  };
  changedFromInside = () => {
    const before = pass;
    pass = derive(latestInput);
    notify(before, pass);
    if (!selfDriven || microtask) {
      return;
    }
    // Never inside the renderer's own callbacks (a select's zoom, a focus report): the next microtask, as a port's own flush would.
    microtask = true;
    queueMicrotask(() => {
      microtask = false;
      if (!syncing) { layout(); }
      schedulePassive();
    });
  };

  return {
    view: { get: () => current().view, subscribe: viewVersion.subscribe },
    tooltip: readonly(tooltip),
    context: {
      get: () => current().stable,
      subscribe: contextVersion.subscribe
    },
    hover: hover.store,
    prepare(input, clock) {
      latestInput = input;
      renderStart.current = clock.renderStart;
      pass = derive(input);
    },
    update(input) {
      // A replay's clock starts at the update that brings it, as the keyed remount took its render's start.
      if (selfDriven && (input.props.playKey ?? 0) !== (latestInput.props.playKey ?? 0)) { renderStart.current = performance.now(); }
      const before = pass;
      latestInput = input;
      pass = derive(input);
      if (selfDriven) { notify(before, pass); }
      layout();
      if (selfDriven) { schedulePassive(); }
    },
    committed,
    flushPassive() {
      if (cancelPassive === undefined) {
        return;
      }
      cancelPassive();
      cancelPassive = undefined;
      committed();
    },
    attach(dom, clock) {
      host = dom.host;
      stage = dom.stage;
      surfaceEl = dom.surface;
      renderStart.current = clock.renderStart;
      mountedPlay = current().playKey;
      // Mount: <EntranceAlign>, then TanStack's draw.
      layout();
      if (selfDriven) { schedulePassive(); }
    },
    mounted() {
      // Nothing to arm (see the head of this file).
    },
    detach() {
      cancelPassive?.();
      cancelPassive = undefined;
      cancelAlign?.();
      cancelAlign = undefined;
      cancelPlay?.();
      cancelPlay = undefined;
      listenersOff?.();
      listenersOff = undefined;
      pushOff?.();
      pushOff = undefined;
      growOff?.();
      growOff = undefined;
      chart?.destroy();
      syncedHover = undefined;
      played = undefined;
      pushedFeed = undefined;
      cursorDeps = undefined;
      growDeps = undefined;
      interaction = null;
      scene = null;
      center = null;
      host = null;
      stage = null;
      surfaceEl = null;
    },
    prerender: () => {
      const opts = current().options;
      return opts === null ? "" : surfaceOf(opts).prerender();
    },
  };
}
