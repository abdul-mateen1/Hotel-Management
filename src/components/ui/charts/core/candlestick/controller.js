import { createReadyGate } from "../entrance/ready-gate";
import { erase } from "../erased-types";
import { writeLegendHover } from "../hover/host-sync";
import { createKeyboardFocusHold } from "../interaction/keyboard-hold";
import { attachPressGuard, createInteractionHandle } from "../interaction/touch-focus";
import { afterPaint } from "../lifecycle/after-paint";
import { memoCell } from "../memo";
import { createResizeBox } from "../size/resize";
import { readonly, writable } from "../store";
import { createChartSurface, surfaceOptions } from "../surface/surface";
import { candlestickA11y } from "./describe";
import { tooltipTargetStore } from "../surface/tooltip-target";
import { createCandlestickContext } from "./context";
import { createCandlestickHover } from "./hover";
import { createCandlestickPass } from "./pass";

const resetKeyOf = (
  {
    props
  }
) => props.revealSignature ?? "";

// `env.staticPreview` is not read: the candlestick's shell never took the static preview (its entrance plays in a docs preview too).
export function createCandlestickController(env, initial, options = {}) {
  const selfDriven = options.commits !== "adapter";
  const { uid } = env;
  let host = null;
  let surfaceEl = null;
  // The public context's `containerRef` (the host while attached).
  const containerRef = { current: null };
  const tooltip = tooltipTargetStore();
  // The renderer's interaction controller, captured from each draw's `onRender` (the press guard, the hold and the context's setters focus through it).
  const interactionHandle = createInteractionHandle();
  // Keyboard-held focus survives a pointer pass (interaction/keyboard-hold.ts).
  const hold = createKeyboardFocusHold(() => interactionHandle.interaction.current);
  const hover = createCandlestickHover(() => host, hold);
  const gate = createReadyGate(() => host);
  // The host's content box, rounded (bklit's react-use-measure first hop): zero until the first delivery.
  const box = createResizeBox();
  const viewVersion = writable(0);
  const contextVersion = writable(0);
  const bump = store => { store.set(store.get() + 1); };
  let latestInput = initial;
  let derived;
  // The reveal key the gate last flipped ready for (null while it runs): `loaded` while it is the current `revealSignature`.
  let readyKey = null;
  let changedFromInside = () => undefined;

  // --- One pass: the memo cells keep each value's identity while its inputs hold (as React's useMemo did) -------------------------
  const derivePass = createCandlestickPass();
  const optionsCell = memoCell();
  function onFocusChange(point) {
    hover.focusChange(point, current().pass.focus);
  }
  // After each render: the handle's capture, then the focused candle's marks the redraw dropped.
  function onRender(context) {
    interactionHandle.onRender(context);
    hover.rendered();
  }
  const derive = input => {
    const loaded = readyKey === resetKeyOf(input);
    const pass = derivePass({ props: input.props, table: input.table, uid, size: box.get(), loaded });
    const { built, renderer, aspectRatio, ariaLabel, ariaDescription } = pass;
    const surface = optionsCell([built.definition, renderer, aspectRatio, ariaLabel, ariaDescription, input.props.data, input.table], () =>
      surfaceOptions(
        { definition: built.definition, renderer: erase(renderer), aspectRatio, ariaLabel, ariaDescription, onFocusChange, onRender: erase(onRender), onTooltipBodyChange: tooltip.onChange, a11y: candlestickA11y(input.props.data, input.props.xDataKey ?? "date", input.table) },
        uid
      ));
    return { pass, loaded, options: surface };
  };
  const current = () => {
    derived ??= derive(latestInput);
    return derived;
  };

  // --- The ready gate: bklit `isLoaded` (use-chart-phase-orchestrator.ts:155-170), landed in the pass like the shell's `viaState` gate -------
  const gateRun = () => {
    const key = resetKeyOf(latestInput);
    return {
      duration: current().pass.animationDuration,
      land: (flipped) => {
        const next = flipped ? key : null;
        if (next !== readyKey) {
          readyKey = next;
          changedFromInside();
        }
      },
    };
  };
  // Each change from inside (the measured box, the gate's flag) is a new pass.
  box.subscribe(() => { changedFromInside(); });

  // --- The commit-phase work ---------------------------------------------------------------------------------------------------
  let chart;
  const surfaceOf = () => {
    chart ??= createChartSurface(current().options);
    return chart;
  };
  let ownedStyle = null;
  let overlayOff;
  // What the layout half last wrote (reset by `detach`, so a re-attach writes it again).
  let reflected;
  let placed;
  /** The gate's flag on the host (`data-bkm-ready`) in the commit that draws it, then the indicator at the draw's plot. */
  const reflectAndPlace = (
    {
      pass,
      loaded
    }
  ) => {
    if (loaded !== reflected) {
      reflected = loaded;
      gate.reflect(loaded);
    }
    if (pass.placement !== placed) {
      placed = pass.placement;
      hover.place(pass.placement);
    }
  };
  /** A commit's layout half: the owned CSS, the renderer's latest options (RendererChart.js's layout effect), the gate's flag, the indicator. */
  const layout = () => {
    const el = surfaceEl;
    if (!el || !host) {
      return;
    }
    const latest = current();
    if (ownedStyle && ownedStyle.textContent !== latest.pass.css) { ownedStyle.textContent = latest.pass.css; }
    surfaceOf().render(el, latest.options);
    reflectAndPlace(latest);
  };

  // --- Host listeners: installed after the mount's paint (the shell's passive effects) ---------------------------------------------
  let listenersOff;
  const listen = el => {
    // Touch focus plus the mouse press freeze (bklit candlestick has no hover host); the tooltip stays on a press.
    const pressOff = attachPressGuard(el, () => interactionHandle.interaction.current, false);
    const holdOff = hold.attach(el);
    // The candlestick dims by the series legend only (its shell never read the profit / loss legend).
    const legend = env.legendHover;
    const write = () => { if (legend) { writeLegendHover(el, { legend: legend.get().legend, profitLoss: null }); } };
    const legendOff = legend?.subscribe(write);
    write();
    const observeOff = box.observe(el);
    return () => {
      pressOff();
      holdOff();
      legendOff?.();
      observeOff();
    };
  };
  // The gate run's keys the passive work last restarted it for (React's effect deps); reset by `detach`, so a re-attach restarts it.
  let gateKey;
  /** A commit's passive half, in the order the shell ran these effects. */
  const committed = () => {
    if (host && !listenersOff) {
      listenersOff = listen(host);
    }
    const key = `${current().pass.animationDuration}|${resetKeyOf(latestInput)}`;
    if (key !== gateKey) {
      gateKey = key;
      // A new animationDuration or revealSignature starts the timer again once armed (and drops the flag until it flips).
      gate.restart(gateRun());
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
  let microtask = false;
  changedFromInside = () => {
    if (!selfDriven) {
      // The adapter re-renders (prepares the new pass) and its next commit hands it over.
      bump(viewVersion);
      return;
    }
    const before = derived?.pass.view;
    derived = derive(latestInput);
    if (derived.pass.view !== before) { bump(viewVersion); }
    bump(contextVersion);
    if (microtask) {
      return;
    }
    // Never inside the caller's own pass (an observer delivery, the gate's timer or its restart): the next microtask, as a port's own flush would.
    microtask = true;
    queueMicrotask(() => {
      microtask = false;
      layout();
    });
  };

  // The custom children's context: built when read, from the latest pass, the ready gate and the focus; a field keeps its object while its content holds.
  const buildContext = createCandlestickContext();
  const context = {
    get: () => buildContext({ pass: current().pass, containerRef, interaction: interactionHandle.interaction, isLoaded: gate.store.get(), focused: hover.focus.get() }),
    subscribe: (listener) => {
      const offs = [gate.store.subscribe(listener), hover.focus.subscribe(listener), contextVersion.subscribe(listener)];
      return () => { for (const off of offs) { off(); } };
    },
  };

  return {
    view: { get: () => current().pass.view, subscribe: viewVersion.subscribe },
    tooltip: readonly(tooltip),
    context,
    focus: hover.focus,
    prepare(input) {
      latestInput = input;
      derived = derive(input);
    },
    update(input) {
      const before = derived?.pass.view;
      latestInput = input;
      derived = derive(input);
      if (selfDriven) {
        if (derived.pass.view !== before) { bump(viewVersion); }
        bump(contextVersion);
      }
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
      const latest = current();
      // The owned stylesheet sits where the shell rendered it: the host's first child, before the first draw.
      ownedStyle = dom.host.ownerDocument.createElement("style");
      ownedStyle.textContent = latest.pass.css;
      dom.host.insertBefore(ownedStyle, dom.host.firstChild);
      surfaceOf().render(dom.surface, latest.options);
      // The hover indicator (crosshair, close dot, date pill) is an element the hover owns, appended to the host after the surface.
      overlayOff = hover.attach(dom.host);
      reflectAndPlace(latest);
      if (selfDriven) { schedulePassive(); }
    },
    mounted() {
      // The shell armed the gate from its mount effect (no reveal clip to wait for): the first post-paint moment.
      gate.arm(gateRun());
    },
    detach() {
      cancelPassive?.();
      cancelPassive = undefined;
      listenersOff?.();
      listenersOff = undefined;
      // The focus goes with the surface (the renderer's destroy reports the tooltip's end, not the focus's): no hover state on a re-attach.
      hover.focusChange(null, current().pass.focus);
      overlayOff?.();
      overlayOff = undefined;
      ownedStyle?.remove();
      ownedStyle = null;
      chart?.destroy();
      gate.dispose();
      gateKey = undefined;
      reflected = undefined;
      placed = undefined;
      host = null;
      surfaceEl = null;
      containerRef.current = null;
      // A re-attach mounts like the first time: the entrance marks until the gate flips again.
      if (readyKey !== null) {
        readyKey = null;
        derived = undefined;
      }
    },
    prerender: () => surfaceOf().prerender(),
  };
}
