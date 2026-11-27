// The ScatterChart controller (core/chart/controller.ts): carriers -> one native definition (pass.ts, definition.ts), hosted by the renderer
// adapter with the native `motion()` renderer, and everything around it (the owned <style>, the hover overlay, the listeners, the two-pass
// mount, bklit's reveal timer). Hover never re-renders an adapter: focus goes to the host, the overlay and the focus store (hover.ts; only the
// custom children's leaf subscribes) and the tooltip leaf (surface/tooltip-target.ts).
//
// Timing (bklit's is the spec). Two-pass mount: the first draw paints grid + axes only, the dots then enter as new data (native keyed enter
// + per-datum `motion` delay), because the renderer has no initial dot entrance. Both draws land before the first paint, without bklit's
// react-use-measure hop (scatter-chart.tsx:154), at the user's direction (no frame waits); the curve is unchanged. bklit's reveal timer
// (scatter-chart-shell.tsx:146-154) starts once useMeasure reports a size (scatter-chart.tsx:154,166), so with the reveal: it drives
// onPhaseChange "ready" (shell :156-158) and `canInteract` (shell :160) through `data-bkm-ready` (SCATTER_HOVER_CSS).
// An adapter drives it in one of two ways (`ScatterControllerOptions.commits`):
//   "adapter" (React): `prepare` while rendering, `update` after every commit (layout: the renderer is handed its options, as
//     RendererChart.js's layout effect did), `committed` after every commit (passive). `attach` draws the first pass and leaves the reveal
//     pending; the adapter re-renders at once from the same layout effect (a layout-effect update renders before paint, and React flushes
//     that commit's passive effects before paint too), its `prepare` reveals (the reveal clock is stamped in that render), its `update` draws
//     the dots and its `committed` starts the reveal timer: the phases the React shell's `revealed` state ran them in.
//   "self" (the ports): `attach` runs that whole reveal commit itself, the second draw and its passive work, before it returns; `update`
//     hands the renderer its options and runs its passive work after the next paint (lifecycle/after-paint.ts). Nothing changes from inside
//     after the reveal (the size the renderer measures reaches the overlay and the context through the size store), so there is no
//     microtask hand-over, and `mounted` has nothing to arm.
import { measureNoText } from "../polar/measure-no-text";
import { refreshTickVars } from "../cartesian/date-pill";
import { HoverOverlay } from "../cartesian/hover-overlay";
import { createReadyGate } from "../entrance/ready-gate";
import { erase } from "../erased-types";
import { createFocusStore } from "../hover/focus-store";
import { createKeyboardFocusHold } from "../interaction/keyboard-hold";
import { attachPressGuard, createInteractionHandle } from "../interaction/touch-focus";
import { afterPaint } from "../lifecycle/after-paint";
import { memoCell } from "../memo";
import { readonly, writable } from "../store";
import { createChartSurface, surfaceOptions } from "../surface/surface";
import { tooltipTargetStore } from "../surface/tooltip-target";
import { createScatterContext } from "./context";
import { createSizeStore } from "./definition";
import { createScatterHover } from "./hover";
import { createScatterPass } from "./pass";
import { scatterA11y } from "./describe";
import { scatterSurfaceStyle, scatterTooltipBase } from "./view";

export function createScatterController(env, initial, options = {}) {
  // bklit's ScatterChart reads no static preview, chart config or legend: `env` gives the chart its id only.
  const selfDriven = options.commits !== "adapter";
  const { uid } = env;
  let host = null;
  let surfaceEl = null;
  // The public context's `containerRef` (the host while attached).
  const containerRef = { current: null };
  // The plot size comes from TanStack's own measure (the definition's `chart` callback writes it).
  const size = createSizeStore();
  const focus = createFocusStore();
  const tooltip = tooltipTargetStore();
  // The hover indicator (crosshair, dots, date pill) is an element we own, appended to the host and moved imperatively (core/cartesian/hover-overlay.ts).
  const overlay = new HoverOverlay();
  const handle = createInteractionHandle();
  // Keyboard-held focus survives a pointer pass (interaction/keyboard-hold.ts).
  const hold = createKeyboardFocusHold(() => handle.interaction.current);
  const hover = createScatterHover({ host: () => host, size, focus, overlay, hold });
  // After each render: the renderer's interaction, and the x tick labels' fade inputs the render stripped (date-pill.ts `writeTickVar`).
  const onRender = context => {
    handle.onRender(context);
    refreshTickVars(host);
  };
  const gate = createReadyGate(() => host);
  const viewVersion = writable(0);
  const contextVersion = writable(0);
  const bump = store => { store.set(store.get() + 1); };
  let latestInput = initial;
  let pass;
  // The two-pass mount: `attach` draws the unrevealed pass and leaves the reveal pending; the reveal clock is stamped where it lands.
  let revealed = false;
  let revealPending = false;
  let clock = { mountedAt: null };

  const derivePass = createScatterPass(uid, size);
  const optionsCell = memoCell();
  const surfaceStyleCell = memoCell();
  const tooltipBaseCell = memoCell();
  const viewCell = memoCell();
  const derive = (
    {
      props,
      table
    }
  ) => {
    const p = derivePass({ props, table, revealed, revealClock: clock });
    const { built, renderer, aspectRatio, ariaLabel, ariaDescription } = p;
    // Axes use fixed margins and no label thinning, so layout never reads text metrics; skipping the DOM measurer also skips its font-load re-render (renderer.ts handleFontLoad).
    const surface = optionsCell([built.definition, aspectRatio, ariaLabel, ariaDescription, props.data, table], () =>
      surfaceOptions(erase({ definition: erase(built.definition), renderer, aspectRatio, ariaLabel, ariaDescription, onFocusChange, measureText: measureNoText, onRender, onTooltipBodyChange: tooltip.onChange, a11y: scatterA11y(props.data, props.xDataKey ?? "date", table, props.formatXLabel) }), uid));
    const surfaceStyle = surfaceStyleCell([aspectRatio], () => scatterSurfaceStyle(aspectRatio));
    const tooltipBase = tooltipBaseCell([built.series], () => scatterTooltipBase(built.series));
    const view = viewCell(
      [p.hostAttrs, p.hostStyle, surfaceStyle, table, props.data, tooltipBase, surface],
      () => ({ hostAttrs: p.hostAttrs, hostStyle: p.hostStyle, surfaceStyle, table, data: props.data, tooltipBase, surface }),
    );
    return { pass: p, options: surface, view };
  };
  const current = () => {
    pass ??= derive(latestInput);
    return pass;
  };
  function onFocusChange(point) {
    hover.focusChange(point, current().pass);
  }
  const reveal = () => {
    revealPending = false;
    revealed = true;
    // Stamped in the pass that reveals: the native enter resolves in its draw (core/size/reveal-clock.ts).
    clock.mountedAt ??= performance.now();
  };

  // --- The commit-phase work ---------------------------------------------------------------------------------------------------
  let chart;
  const surfaceOf = () => {
    chart ??= createChartSurface(current().options);
    return chart;
  };
  let ownedStyle = null;
  // Whether the renderer has drawn a revealed pass since `attach`: the reveal timer starts in the passive work after it.
  let revealDrawn = false;
  /** A commit's layout half: the owned <style> takes the pass's rules (React wrote them before its layout effects), then the renderer its options. */
  const layout = () => {
    const el = surfaceEl;
    if (!el || !host) {
      return;
    }
    const { pass: p, options: opts } = current();
    if (ownedStyle && ownedStyle.textContent !== p.ownedCss) { ownedStyle.textContent = p.ownedCss; }
    surfaceOf().render(el, opts);
    revealDrawn ||= revealed;
  };
  // What the passive work last ran for (React effects' deps): the reveal timer armed in this attach, the duration it runs, the build the
  // indicator follows. `detach` drops the arm and the follow, so a re-attach runs them again.
  let armed = false;
  let gateDuration;
  let followed;
  let followedMargin;
  let unfollow;
  const gateRun = () => ({
    duration: current().pass.animationDuration,
    onReady: () => { latestInput.props.onPhaseChange?.("ready"); }
  });
  /** A commit's passive half, in the order the React shell ran these effects. */
  const committed = () => {
    const { animationDuration, built, margin } = current().pass;
    // As React's useReadyGate did before W5: a new duration starts an armed timer again.
    if (animationDuration !== gateDuration) {
      gateDuration = animationDuration;
      if (armed) { gate.restart(gateRun()); }
    }
    // bklit's reveal timer (scatter-chart-shell.tsx:146-154), from the passive work of the commit that drew the dots.
    if (revealDrawn && !armed) {
      armed = true;
      latestInput.props.onPhaseChange?.("revealing");
      gate.arm(gateRun());
    }
    // The indicator is placed again when the build or the margin changes, and at every size the renderer measures (hover.ts `follow`).
    if (built !== followed || margin !== followedMargin) {
      unfollow?.();
      followed = built;
      followedMargin = margin;
      unfollow = hover.follow(built, margin);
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

  // --- Host listeners: touch focus and the mouse press guard (a press hides the chrome, core/interaction/touch-focus.ts), the keyboard hold --
  let listenersOff;
  const listen = el => {
    const pressOff = attachPressGuard(el, () => handle.interaction.current, true);
    const holdOff = hold.attach(el);
    return () => {
      pressOff();
      holdOff();
    };
  };

  // The custom children's context: built when read, from the size TanStack measured, the ready gate, the focus and the latest pass.
  const buildContext = createScatterContext();
  const context = {
    get: () => buildContext({ pass: current().pass, size: size.get(), isLoaded: gate.store.get(), focused: focus.get(), containerRef, interaction: handle.interaction }),
    subscribe: (listener) => {
      const offs = [size.subscribe(listener), gate.store.subscribe(listener), focus.subscribe(listener), contextVersion.subscribe(listener)];
      return () => { for (const off of offs) { off(); } };
    },
  };

  return {
    view: { get: () => current().view, subscribe: viewVersion.subscribe },
    tooltip: readonly(tooltip),
    context,
    focus,
    prepare(input) {
      latestInput = input;
      if (revealPending) { reveal(); }
      pass = derive(input);
    },
    update(input) {
      const before = pass?.view;
      latestInput = input;
      pass = derive(input);
      if (selfDriven && pass.view !== before) { bump(viewVersion); bump(contextVersion); }
      layout();
      if (selfDriven) { schedulePassive(); }
    },
    committed,
    attach(dom) {
      host = dom.host;
      surfaceEl = dom.surface;
      // SAFETY: an adapter's chart host is a <div> (the public context types the ref as one).
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
      containerRef.current = dom.host;
      // The owned stylesheet sits where React rendered it, before the surface's host element.
      let before = dom.surface;
      while (before.parentNode !== null && before.parentNode !== dom.host) { before = before.parentNode; }
      ownedStyle = dom.host.ownerDocument.createElement("style");
      ownedStyle.textContent = current().pass.ownedCss;
      dom.host.insertBefore(ownedStyle, before.parentNode === dom.host ? before : null);
      // The first pass: grid + axes only (TanStack's draw runs `chart()`, which writes the size store).
      surfaceOf().render(dom.surface, current().options);
      dom.host.append(overlay.root);
      listenersOff = listen(dom.host);
      revealPending = true;
      if (!selfDriven) {
        return;
      }
      // The reveal commit, before the first paint as React runs it: the pass that reveals, its draw, then its passive work.
      reveal();
      pass = derive(latestInput);
      bump(viewVersion);
      bump(contextVersion);
      layout();
      cancelPassive?.();
      cancelPassive = undefined;
      committed();
    },
    // React's shell arms nothing after the first paint: the reveal timer starts in the reveal commit's passive work, which React flushes before it.
    mounted: () => undefined,
    detach() {
      cancelPassive?.();
      cancelPassive = undefined;
      unfollow?.();
      unfollow = undefined;
      followed = undefined;
      followedMargin = undefined;
      listenersOff?.();
      listenersOff = undefined;
      overlay.root.remove();
      ownedStyle?.remove();
      ownedStyle = null;
      chart?.destroy();
      handle.interaction.current = null;
      gate.dispose();
      armed = false;
      revealDrawn = false;
      // A re-attach plays the two-pass mount again (StrictMode's second attach comes before the render that reveals, as the shell's remounted RendererChart did).
      revealed = false;
      revealPending = false;
      clock = { mountedAt: null };
      pass = undefined;
      host = null;
      surfaceEl = null;
      containerRef.current = null;
    },
    prerender: () => surfaceOf().prerender(),
  };
}
