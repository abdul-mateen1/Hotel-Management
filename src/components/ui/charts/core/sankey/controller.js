import { propsFor } from "../carriers/table";
import { alignEntranceStart } from "../entrance/entrance-origin";
import { createReadyGate } from "../entrance/ready-gate";
import { clearAttribute, raiseAttribute } from "../host-write";
import { createKeyboardFocusHold } from "../interaction/keyboard-hold";
import { attachTapFocus } from "../interaction/touch-focus";
import { afterPaint } from "../lifecycle/after-paint";
import { memoCell } from "../memo";
import { afterFrames, createResizeBox } from "../size/resize";
import { readonly, writable } from "../store";
import { createChartSurface, surfaceOptions } from "../surface/surface";
import { sankeyA11y } from "./describe";
import { DATA_TABLE_ROLE } from "../a11y/data-table";
import { tooltipTargetStore } from "../surface/tooltip-target";
import { applyPanelStyle } from "../tooltip/panel-style";
import { createSankeyContext, createSankeyFocusStore } from "./context";
import { SANKEY_ENTRANCE_ORIGINS } from "./entrance";
import { createSankeyHover } from "./hover";
import { sankeyHoverCss } from "./hover-css";
import { createSankeyPass, SANKEY_RENDERER } from "./pass";
import {
  SANKEY_HOLD_ATTR,
  SANKEY_SETTLED_ATTR,
  sankeyHostAttrs,
  sankeySettleMs,
  sankeySurfaceStyle,
} from "./view";

/** The table roles of the config carriers; the last of each role configures the chart (React reads them by displayName, react/sankey/data.ts). */
export const SANKEY_ROLES = {
  link: "sankeyLink",
  node: "sankeyNode",
  tooltip: "sankeyTooltip"
};

const NO_LINK = {};
const NO_NODE = {};
const REVERSED_ATTR = "data-bkm-reversed";
const NO_BOX = { width: 0, height: 0, observed: false };
/** bklit's node and label animations start two frames after its commit while its flows run from the render (styles.css, the flow draw):
 * the hold is released this many frames after the mount's passive moment, never mid-frame (an animation would start partway through). */
const HOLD_FRAMES = 2;

export function createSankeyController(env, initial, options = {}) {
  const selfDriven = options.commits !== "adapter";
  // The sankey reads neither `staticPreview` nor `config`: it plays its entrance in a static docs preview too.
  const { uid } = env;
  let host = null;
  let surfaceEl = null;
  const containerRef = { current: null };
  const tooltip = tooltipTargetStore();
  const focus = createSankeyFocusStore();
  let staticStyle = null;
  const hover = createSankeyHover({ focus, host: () => host, surface: () => surfaceEl });
  // Keyboard-held focus survives a pointer pass (interaction/keyboard-hold.ts).
  const hold = createKeyboardFocusHold(() => hover.interaction());
  const passOf = createSankeyPass(uid, () => host);
  const viewVersion = writable(0);
  const contextVersion = writable(0);
  const bump = store => { store.set(store.get() + 1); };
  let latestInput = initial;
  let pass;

  // The SankeyTooltip's `panelStyle`, set inline on the panel (the native tooltip's body) as each body is handed to the leaf.
  let panelStyle;
  let styled = null;
  const onTooltipBody = (target) => {
    if (target !== null && (styled === null || styled.panel !== target.element || styled.style !== panelStyle)) {
      const previous = styled?.panel === target.element ? styled.names : [];
      styled = { names: applyPanelStyle(target.element, panelStyle, previous), panel: target.element, style: panelStyle };
    }
    tooltip.onChange(target);
  };

  const onFocusChange = point => {
    hold(point);
    hover.focusChange(point);
  };

  // --- One pass: the memo cells keep each value's identity while its inputs hold ---------------------------------------------------
  const hostAttrs = sankeyHostAttrs();
  const optionsCell = memoCell();
  const surfaceStyleCell = memoCell();
  const viewCell = memoCell();
  const derive = (
    {
      props,
      table
    }
  ) => {
    const link = propsFor(table, SANKEY_ROLES.link).at(-1) ?? NO_LINK;
    const node = propsFor(table, SANKEY_ROLES.node).at(-1) ?? NO_NODE;
    const tooltipProps = propsFor(table, SANKEY_ROLES.tooltip).at(-1);
    panelStyle = tooltipProps?.panelStyle;
    const sankey = passOf({ props, carriers: { link, node, tooltip: tooltipProps } });
    // The hover reads the latest pass (React: assigned while rendering).
    hover.latest({ data: sankey.data, dim: sankey.dim, hoveredNodeIndex: props.hoveredNodeIndex, onNodeHoverChange: props.onNodeHoverChange });
    const surface = optionsCell([sankey.definition, sankey.aspectRatio, sankey.ariaLabel, sankey.ariaDescription, props.data, table], () =>
      surfaceOptions({
        definition: sankey.definition, renderer: SANKEY_RENDERER, aspectRatio: sankey.aspectRatio, ariaLabel: sankey.ariaLabel, ariaDescription: sankey.ariaDescription, onFocusChange, onRender: hover.onRender, onTooltipBodyChange: onTooltipBody,
        a11y: sankeyA11y(props.data, tooltipProps?.formatValue, tooltipProps?.valueLabel, propsFor(table, DATA_TABLE_ROLE)[0]),
      }, uid));
    const surfaceStyle = surfaceStyleCell([sankey.aspectRatio], () => sankeySurfaceStyle(sankey.aspectRatio));
    const { patterns } = link;
    const shownPatterns = patterns === undefined || patterns === null || patterns === false ? null : patterns;
    const view = viewCell([sankey.hostStyle, surfaceStyle, sankey.renderTooltipBody, shownPatterns], () => ({ hostAttrs, hostStyle: sankey.hostStyle, surfaceStyle, renderTooltipBody: sankey.renderTooltipBody, patterns: shownPatterns }));
    return { sankey, revealSignature: props.revealSignature, revealKey: props.revealSignature ?? "", hoveredNodeIndex: props.hoveredNodeIndex, options: surface, view };
  };
  const current = () => {
    pass ??= derive(latestInput);
    return pass;
  };

  // --- The useSankey() context: live while subscribed --------------------------------------------------------------------------
  // bklit's isLoaded timer (sankey-chart.tsx:130-136), exposed only through `useSankey()`: it gates no hover.
  const gate = createReadyGate(() => host);
  const buildContext = createSankeyContext();
  let subscribers = 0;
  let box = null;
  let boxOff;
  let observeOff;
  // One per passive run on new keys; it outlives a re-subscription, so StrictMode's effect re-run counts as React's state counted it.
  let revealEpoch = 0;
  // The passive key (animationDuration, reset key) the gate and the epoch last ran for; undefined: the gate is not armed.
  let contextKey;
  // The reset key the gate last flipped for: a new key reads not-loaded until the gate flips again.
  let loadedFor = null;
  /** The context's passive work, in React's effect order: the size observer, the gate armed at the first run and restarted on a new
   * duration or reset key, the epoch bumped on the same keys (its first run included). */
  const contextPassive = () => {
    if (subscribers === 0 || host === null || box === null) {
      return;
    }
    observeOff ??= box.observe(host);
    const { sankey: { animationDuration }, revealKey } = current();
    const key = `${animationDuration}|${revealKey}`;
    if (key === contextKey) {
      return;
    }
    // The flip lands the flag and `data-bkm-ready` together ("adapter": in the commit that renders it, `contextCommitted`), without the
    // ready-origin alignment (the sankey has no ready entrance).
    const run = {
      duration: animationDuration,
      land: (ready) => {
        loadedFor = ready ? revealKey : null;
        if (selfDriven) { gate.reflect(ready); }
        bump(contextVersion);
      },
    };
    if (contextKey === undefined) {
      gate.arm(run);
    } else {
      gate.restart(run);
    }
    contextKey = key;
    revealEpoch += 1;
    bump(contextVersion);
  };
  /** What a detach undoes; the next passive moment after an attach runs it again while still subscribed. */
  const contextStop = () => {
    observeOff?.();
    observeOff = undefined;
    gate.dispose();
    loadedFor = null;
    contextKey = undefined;
  };
  let schedulePassive = () => undefined;
  const activate = () => {
    box = createResizeBox();
    boxOff = box.subscribe(() => { bump(contextVersion); });
    // "adapter": a layer mounting later re-renders the chart, whose next passive moment runs it; "self": the next paint.
    if (selfDriven && host !== null) { schedulePassive(); }
  };
  const deactivate = () => {
    contextStop();
    boxOff?.();
    boxOff = undefined;
    box = null;
  };
  const context = {
    get: () => {
      const { sankey, revealKey, hoveredNodeIndex } = current();
      return buildContext({
        data: sankey.data,
        size: box?.get() ?? NO_BOX,
        margin: sankey.margin,
        nodeWidth: sankey.nodeWidth,
        nodePadding: sankey.nodePadding,
        animationDuration: sankey.animationDuration,
        enterTransition: sankey.enterTransition,
        hoveredNodeIndex,
        focus: focus.get(),
        focusNode: hover.focusNode,
        focusLink: hover.focusLink,
        containerRef,
        isLoaded: loadedFor === revealKey,
        revealEpoch,
      });
    },
    subscribe: (listener) => {
      subscribers += 1;
      if (subscribers === 1) { activate(); }
      const offs = [focus.subscribe(listener), contextVersion.subscribe(listener)];
      let subscribed = true;
      return () => {
        if (!subscribed) { return; }
        subscribed = false;
        for (const off of offs) { off(); }
        subscribers -= 1;
        if (subscribers === 0) { deactivate(); }
      };
    },
  };

  // --- The commit-phase work ---------------------------------------------------------------------------------------------------
  let chart;
  const surfaceOf = () => {
    chart ??= createChartSurface(current().options);
    return chart;
  };
  // The revealSignature the mounted renderer was drawn for, and the one the hold was last released for; reset by `detach`.
  let mountedReveal;
  let released;
  let cancelRelease;
  let cancelSettle;
  let cancelAlign;
  /** The renderer's mount, after the hold is re-raised (before paint) and the CSS entrances are re-stamped to motion's clock from the first
   * frame's timestamp, not the render start (bklit's commit precedes the migrated one by more than motion's stale limit, entrance-origin.ts). */
  const mount = el => {
    cancelSettle?.();
    cancelSettle = undefined;
    clearAttribute(host, SANKEY_SETTLED_ATTR);
    raiseAttribute(host, SANKEY_HOLD_ATTR);
    cancelAlign?.();
    cancelAlign = alignEntranceStart(() => host, SANKEY_ENTRANCE_ORIGINS, "frame");
    const { options: opts, revealSignature } = current();
    mountedReveal = { signature: revealSignature };
    hover.reset();
    surfaceOf().render(el, opts);
  };
  /** A commit's layout half: the renderer gets the latest options (RendererChart.js's layout effect), or a new revealSignature remounts it
   * (the old chart destroyed with its tooltip, a fresh one mounted, held and aligned). */
  const layout = () => {
    const el = surfaceEl;
    if (!el || !mountedReveal) {
      return;
    }
    if (Object.is(mountedReveal.signature, current().revealSignature)) {
      surfaceOf().render(el, current().options);
      return;
    }
    cancelRelease?.();
    cancelRelease = undefined;
    surfaceOf().destroy();
    tooltip.onChange(null);
    mount(el);
  };
  // The keys the passive work last ran for (React effects' deps); reset by `detach`, so a re-attach runs it again.
  let controlled;
  let listenersOff;
  const listen = el => {
    // Tap focus under touch (UPSTREAM-GAPS #39), then the keyboard hold (#42).
    const tapOff = attachTapFocus(el, () => hover.interaction(), "tap");
    const holdOff = hold.attach(el);
    return () => {
      tapOff();
      holdOff();
    };
  };
  /** A commit's passive half, in React's effect order: the hold release (keyed on the revealSignature), the context's, then the controlled
   * hover (on `hoveredNodeIndex`), the tap focus and the keyboard hold. */
  const committed = () => {
    const el = host;
    if (el === null) {
      return;
    }
    const { revealSignature, hoveredNodeIndex } = current();
    if (!released || !Object.is(released.signature, revealSignature)) {
      released = { signature: revealSignature };
      cancelRelease?.();
      cancelRelease = afterFrames(HOLD_FRAMES, () => {
        clearAttribute(el, SANKEY_HOLD_ATTR);
        // The entrance runs from here; once it has ended its finished animations are dropped (styles.css).
        cancelSettle?.();
        const timer = setTimeout(() => {
          cancelSettle = undefined;
          raiseAttribute(el, SANKEY_SETTLED_ATTR);
        }, sankeySettleMs(current().sankey.entranceMs));
        cancelSettle = () => { clearTimeout(timer); };
      });
    }
    contextPassive();
    // Controlled hover: drive the same native focus the pointer would.
    if (!controlled || !Object.is(controlled.index, hoveredNodeIndex)) {
      controlled = { index: hoveredNodeIndex };
      hover.applyControlled();
    }
    listenersOff ??= listen(el);
  };
  let cancelPassive;
  schedulePassive = () => {
    cancelPassive?.();
    cancelPassive = afterPaint(() => {
      cancelPassive = undefined;
      committed();
    });
  };

  return {
    view: { get: () => current().view, subscribe: viewVersion.subscribe },
    tooltip: readonly(tooltip),
    context,
    focus: readonly(focus),
    prepare(input) {
      latestInput = input;
      pass = derive(input);
    },
    update(input) {
      const before = pass?.view;
      latestInput = input;
      pass = derive(input);
      if (selfDriven) {
        if (pass.view !== before) { bump(viewVersion); }
        bump(contextVersion);
      }
      layout();
      if (selfDriven) { schedulePassive(); }
    },
    committed,
    contextCommitted() {
      if (subscribers > 0) { gate.reflect(loadedFor === current().revealKey); }
    },
    attach(dom) {
      host = dom.host;
      surfaceEl = dom.surface;
      // SAFETY: an adapter's chart host is a <div> (the public context types the ref as one).
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
      containerRef.current = dom.host;
      // The owned stylesheet sits first in the host, before the surface's host element.
      let before = dom.surface;
      while (before.parentNode !== null && before.parentNode !== dom.host) { before = before.parentNode; }
      const doc = dom.host.ownerDocument;
      staticStyle = doc.createElement("style");
      staticStyle.textContent = sankeyHoverCss();
      dom.host.insertBefore(staticStyle, before.parentNode === dom.host ? before : null);
      // Mount: TanStack's draw lays the scene out (and sets the flow direction on the host, definition.ts).
      mount(dom.surface);
      if (selfDriven) { schedulePassive(); }
    },
    mounted() {
      // The first post-paint moment: the passive half now (the hold release is the sankey's reveal; self mode scheduled it from `attach` too).
      cancelPassive?.();
      cancelPassive = undefined;
      committed();
    },
    detach() {
      cancelPassive?.();
      cancelPassive = undefined;
      cancelRelease?.();
      cancelRelease = undefined;
      cancelSettle?.();
      cancelSettle = undefined;
      cancelAlign?.();
      cancelAlign = undefined;
      listenersOff?.();
      listenersOff = undefined;
      contextStop();
      staticStyle?.remove();
      staticStyle = null;
      hover.detach();
      chart?.destroy();
      // The destroyed renderer's tooltip element goes with it: no leaf portals into it.
      tooltip.onChange(null);
      clearAttribute(host, REVERSED_ATTR);
      clearAttribute(host, SANKEY_SETTLED_ATTR);
      mountedReveal = undefined;
      released = undefined;
      controlled = undefined;
      host = null;
      surfaceEl = null;
      containerRef.current = null;
    },
    prerender: () => surfaceOf().prerender(),
  };
}
