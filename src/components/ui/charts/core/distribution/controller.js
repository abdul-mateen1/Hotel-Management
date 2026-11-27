import { motion } from "@tanstack/charts/motion";
import { erase } from "../erased-types";
import { clearAttribute, writeAttribute } from "../host-write";
import { writeLegendHover } from "../hover/host-sync";
import { createKeyboardFocusHold } from "../interaction/keyboard-hold";
import { attachTapFocus, createInteractionHandle } from "../interaction/touch-focus";
import { loadingLabelBox } from "../loading/label-box";
import { memoCell } from "../memo";
import { measureNoText } from "../polar/measure-no-text";
import { readonly, writable } from "../store";
import { createChartSurface, surfaceBox, surfaceHostStyle, surfaceOptions } from "../surface/surface";
import { tooltipTargetStore } from "../surface/tooltip-target";
import { bklitSurfaceStyle } from "../theme";
import { createConceal } from "./conceal";
import { createLive } from "./frame";
import { createOverlay } from "./overlay";
import { DATA_TABLE_ROLE } from "../a11y/data-table";
import { propsFor } from "../carriers/table";
import { loadingDescription } from "../a11y/describe";

// The data-update glide (a keyed rect or path moves from its painted geometry); the first paint is the CSS entrance, so no native one.
const DISTRIBUTION_RENDERER = /* @__PURE__ */ motion({ initial: false, transition: { type: "tween", duration: 500, easing: "ease-out" }, respectReducedMotion: true });

const HOST_STYLE = /* @__PURE__ */ (() => ({ position: "relative", ...bklitSurfaceStyle }))();

const sameProps = (a, b) => {
  if (a === b) {
    return true;
  }
  const ak = Object.keys(a);
  const bk = Object.keys(b);
  // SAFETY: both are plain prop records; reading a key of either is sound.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
  return ak.length === bk.length && ak.every((key) => Object.is((a)[key], (b)[key]));
};

export function createDistributionController(env, initial, family) {
  const { uid } = env;
  const live = createLive();
  const tooltip = tooltipTargetStore();
  const handle = createInteractionHandle();
  const hold = createKeyboardFocusHold(() => handle.interaction.current);
  const overlay = createOverlay();
  const conceal = createConceal();
  const viewVersion = writable(0);
  let latest = initial;
  let derivedFrom;
  let pass;
  /** The status of the latest pass and of the latest draw: a change between passes is a flip, a draw from ready to loading conceals. */
  let passLoading = false;
  let drawnLoading;
  let host = null;
  let surfaceEl = null;
  let ownedStyle = null;
  let chart;
  let focused = null;

  const current = () => {
    // Read once and kept as values: Solid's first input is getters over the live props, which would compare equal to every later input.
    const { props, table } = latest;
    if (pass === undefined || derivedFrom === undefined || derivedFrom.table !== table || !sameProps(derivedFrom.props, props)) {
      const loading = props.status === "loading";
      const phase = { loading, flip: pass !== undefined && loading !== passLoading };
      pass = family.pass({ props, table, uid, live, phase });
      passLoading = loading;
      derivedFrom = { props, table };
    }
    return pass;
  };

  // --- Hover: the host's `data-hover`, the overlay ----------------------------------------------------------------------------
  const showFocus = () => {
    const el = host;
    if (el === null) {
      return;
    }
    const index = focused === null ? null : current().hoverIndex(focused);
    if (index === null) {
      clearAttribute(el, "data-hover");
    } else {
      writeAttribute(el, "data-hover", String(index));
    }
    overlay.show(focused);
  };
  function onFocusChange(point) {
    const next = point;
    hold(next);
    if (next === focused) {
      return;
    }
    const sameItem = next !== null && focused !== null && next.key === focused.key && next.markId === focused.markId;
    focused = next;
    if (sameItem) {
      // The same item after a redraw: only its pixels moved.
      overlay.show(next);
      return;
    }
    showFocus();
  }
  function onRender(context) {
    handle.onRender(context);
    overlay.drawn(live.chart);
    conceal.after(context.container);
  }

  // --- One pass's renderer options and view, kept while the pass holds ----------------------------------------------------------
  const optionsCell = memoCell();
  const viewCell = memoCell();
  const hostAttrs = {
    "data-bkm-chart": family.chart,
    "data-bkm-d": uid,
    "data-slot": "chart",
    "data-bkm-static": env.staticPreview ? "" : undefined
  };
  const loadingHostAttrs = {
    ...hostAttrs,
    "data-bkm-status": "loading",
    "aria-busy": "true"
  };
  const optionsOf = p => optionsCell([p.definition, p.aspectRatio, p.ariaLabel, p.ariaDescription, p.describe, passLoading, latest.table], () =>
    surfaceOptions(
      erase({
        a11y: { describe: passLoading ? () => loadingDescription(p.ariaLabel ?? family.ariaLabel) : p.describe, dataTable: propsFor(latest.table, DATA_TABLE_ROLE)[0] },
        definition: p.definition,
        renderer: DISTRIBUTION_RENDERER,
        aspectRatio: p.aspectRatio,
        ariaLabel: p.ariaLabel ?? family.ariaLabel,
        ariaDescription: p.ariaDescription,
        measureText: measureNoText,
        onFocusChange,
        onRender,
        onTooltipBodyChange: tooltip.onChange,
      }),
      uid,
    ));
  const viewOf = p => {
    const label = passLoading ? (latest.props.loadingLabel ?? "").trim() : "";
    return viewCell([p.aspectRatio, p.tooltip, p.tooltipProps, passLoading, label, p.margin], () => ({
      hostAttrs: passLoading ? loadingHostAttrs : hostAttrs,
      hostStyle: HOST_STYLE,
      surfaceStyle: surfaceHostStyle(surfaceBox({ aspectRatio: p.aspectRatio })),
      tooltip: p.tooltip,
      tooltipProps: p.tooltipProps,
      loadingLabel: label === "" ? null : { text: label, boxStyle: loadingLabelBox(p.margin) },
    }));
  };

  // --- The renderer and the host ---------------------------------------------------------------------------------------------
  const surfaceOf = () => {
    chart ??= createChartSurface(optionsOf(current()));
    return chart;
  };
  const draw = () => {
    const p = current();
    if (ownedStyle !== null && ownedStyle.textContent !== p.css) {
      ownedStyle.textContent = p.css;
    }
    overlay.model(p.overlay);
    if (surfaceEl !== null) {
      // Ready -> loading: the drawn marks fade out over the skeleton; back to ready drops what is left of them.
      if (passLoading && drawnLoading === false && !env.staticPreview) {
        conceal.before(surfaceEl);
      } else if (!passLoading) {
        conceal.clear();
      }
      drawnLoading = passLoading;
      surfaceOf().render(surfaceEl, optionsOf(p));
    }
  };

  let listenersOff;
  const listen = el => {
    const tapOff = attachTapFocus(el, () => handle.interaction.current, "press");
    const holdOff = hold.attach(el);
    const legend = env.legendHover;
    const legendOff = legend === undefined ? undefined : legend.subscribe(() => { writeLegendHover(el, legend.get()); });
    if (legend !== undefined) {
      writeLegendHover(el, legend.get());
    }
    return () => {
      tapOff();
      holdOff();
      legendOff?.();
    };
  };

  return {
    view: { get: () => viewOf(current()), subscribe: viewVersion.subscribe },
    tooltip: readonly(tooltip),
    context: readonly(writable(null)),
    update(input) {
      const before = pass;
      latest = input;
      const p = current();
      if (p !== before) {
        viewVersion.set(viewVersion.get() + 1);
        if (passLoading) {
          // The skeleton has no points: whatever was focused goes.
          focused = null;
        }
        if (focused !== null || passLoading) {
          // The items may have moved: the focus is the renderer's again on its next report.
          showFocus();
        }
      }
      if (host !== null) {
        draw();
      }
    },
    attach(dom) {
      host = dom.host;
      surfaceEl = dom.surface;
      ownedStyle = dom.host.ownerDocument.createElement("style");
      ownedStyle.textContent = current().css;
      dom.host.prepend(ownedStyle);
      draw();
      dom.host.append(overlay.root(dom.host.ownerDocument));
      listenersOff = listen(dom.host);
    },
    mounted() {
      // The entrance is CSS from the first paint: nothing to arm.
    },
    detach() {
      listenersOff?.();
      listenersOff = undefined;
      overlay.remove();
      conceal.clear();
      drawnLoading = undefined;
      ownedStyle?.remove();
      ownedStyle = null;
      chart?.destroy();
      handle.interaction.current = null;
      if (host !== null) {
        clearAttribute(host, "data-hover");
      }
      focused = null;
      host = null;
      surfaceEl = null;
    },
    prerender: () => surfaceOf().prerender(),
  };
}
