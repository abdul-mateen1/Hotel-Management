"use client";;
// React's chart surface: TanStack's React RendererChart (dist/react/RendererChart.js) on the core's surface (core/surface/surface.ts), at
// its phases: the adapter made on the first render, the markup prerendered while hydrating, `update` then `mount` in a layout effect,
// `destroy` on unmount. Its tooltip body is a leaf (core/surface/tooltip-target.ts): react-charts' RendererChart re-renders the whole
// chart on every target change; here only <TooltipBodyLeaf> subscribes, and portals the body into the target's element.
import { forwardRef, memo, useEffect, useId, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { defaultTooltipBody } from "../core/surface/default-body";
import { createChartSurface, SURFACE_CLASS, SURFACE_STYLE, surfaceBox, surfaceHostClass, surfaceIdPrefix, surfaceOptions } from "../core/surface/surface";
import { tooltipTargetStore } from "../core/surface/tooltip-target";
import { toCamel } from "../core/style";
import { renderMarkup } from "./markup";

const subscribeToHydration = () => () => {};
const clientSnapshot = () => false;
const serverSnapshot = () => true;
// RendererChart.js:9: no layout effects on a server.
const useIsomorphicLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;
const SURFACE_CSS = /* @__PURE__ */ toCamel(SURFACE_STYLE);

// Memoised never to re-render: the renderer owns the markup once it mounts (RendererChart.js:10-23).
const ChartSurfaceElement = /* @__PURE__ */ memo(
  /* @__PURE__ */ forwardRef(function ChartSurfaceElement({ markup }, ref) {
    // oxlint-disable-next-line react/no-danger -- the renderer's own markup, as react-charts serves it
    return <div ref={ref} className={SURFACE_CLASS} style={SURFACE_CSS} dangerouslySetInnerHTML={{ __html: markup }} />;
  }),
  () => true,
);

const SurfaceHost = props => {
  const { className, style } = props;
  const generatedId = useId();
  const options = surfaceOptions(props, surfaceIdPrefix(props.idPrefix, generatedId));
  const surfaceRef = useRef(null);
  surfaceRef.current ??= createChartSurface(options);
  const surface = surfaceRef.current;
  const needsInitialMarkup = useSyncExternalStore(subscribeToHydration, clientSnapshot, serverSnapshot);
  const initialMarkupRef = useRef(null);
  initialMarkupRef.current ??= needsInitialMarkup ? surface.prerender() : "";
  const containerRef = useRef(null);
  // Every render hands the chart its latest options, as RendererChart.js's effect on a fresh `hostOptions` does.
  useIsomorphicLayoutEffect(() => {
    const container = containerRef.current;
    if (container) {
      surface.render(container, options);
    }
  }, [surface, options]);
  useIsomorphicLayoutEffect(() => () => {
    surface.destroy();
  }, [surface]);
  const box = surfaceBox(props);
  return (
    <div className={surfaceHostClass(className)} style={{ position: "relative", width: box.width, height: box.height, aspectRatio: box.aspectRatio, ...style }}>
      <ChartSurfaceElement ref={containerRef} markup={initialMarkupRef.current} />
    </div>
  );
};

/** The default body handed to a reader's `renderTooltipBody` (core/surface/default-body.ts), rendered only where the reader places it. */
const DefaultTooltipBody = (
  {
    content
  }
) => renderMarkup(defaultTooltipBody(content));

const nothing = () => null;

const TooltipBodyLeaf = (
  {
    store,
    render
  }
) => {
  const target = useSyncExternalStore(store.subscribe, store.get, nothing);
  if (target === null) {
    return null;
  }
  return createPortal(render({ ...target.body, defaultBody: <DefaultTooltipBody content={target.body.content} /> }), target.element);
};

/** Drop-in for `@tanstack/charts/react/tooltip` RendererChart (incl. `defaultBody`): hover never re-renders the chart. */
export const RendererChart = props => {
  const { renderTooltipBody, tooltipEqual, ...rest } = props;
  const storeRef = useRef(null);
  storeRef.current ??= tooltipTargetStore(tooltipEqual);
  const store = storeRef.current;
  // SAFETY: kit charts erase the datum generics, and the store only hands the reported target back to the leaf that portals it.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
  const render = renderTooltipBody;
  return (
    <>
      {/* oxlint-disable-next-line react/jsx-props-no-spreading -- a drop-in wrapper forwards every chart prop untouched */}
      <SurfaceHost {...rest} onTooltipBodyChange={render === undefined ? undefined : store.onChange} />
      {render === undefined ? null : <TooltipBodyLeaf render={render} store={store} />}
    </>
  );
};

/** The surface of a chart whose controller hosts the renderer (core/chart/controller.ts): the elements `RendererChart` renders, the controller mounting
 * into them from `attach` (core/surface/surface.ts is the adapter it drives), and the tooltip leaf. */
export const ControllerSurface = (
  {
    surfaceRef,
    className,
    style,
    prerender,
    tooltip,
    renderTooltipBody
  }
) => {
  const needsInitialMarkup = useSyncExternalStore(subscribeToHydration, clientSnapshot, serverSnapshot);
  const initialMarkupRef = useRef(null);
  initialMarkupRef.current ??= needsInitialMarkup ? prerender() : "";
  return (
    <>
      <div className={surfaceHostClass(className)} style={toCamel(style)}>
        <ChartSurfaceElement ref={surfaceRef} markup={initialMarkupRef.current} />
      </div>
      <TooltipBodyLeaf render={renderTooltipBody} store={tooltip} />
    </>
  );
};
