// Bklit FunnelChart on TanStack Charts 1.1: one custom mark lays the stages out from the final plot bounds (concentric ring areas, gradient fill),
// hover dim, pop-out and entrance are static CSS (styles.css), and hover/keyboard focus is a cell-containment focus strategy.
// React's adapter over the funnel controller (core/funnel/controller.ts), which builds the model, hosts the renderer and owns the hover; it calls
// it at the phases the shell ran that work in: `prepare` while rendering, `update` after every commit (layout), `attach` / `detach` at mount
// (layout), `committed` after every commit's paint (passive). It renders the host, the surface and the reader's stage patterns.
"use client";;
import { Fragment, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { NO_CARRIERS } from "./core/carriers/table";
import { warnOnce } from "./core/carriers/registry";
import { createFunnelController } from "./core/funnel/controller";
import { toCamel } from "./core/style";
import { useChartConfig, useStaticChartPreview } from "./kit/cartesian/chart-config";
import { useRenderStart } from "./kit/entrance/entrance-align";
import { ResourceHost, scopeResourceIds, translatePatterns } from "./kit/resource-host";
import { useHydrating, useHydratingAttrs } from "./kit/use-hydrating";
import { useSanitizedId } from "./kit/use-sanitized-id";
import { ControllerSurface } from "./runtime/surface";

// A funnel has no tooltip.
const noTooltipBody = () => null;

const stagePatterns = (tiles, renderPattern, patternPrefix) => tiles.map(({ key, id, color, dx, dy }) => (
  <Fragment key={key}>{translatePatterns(scopeResourceIds(renderPattern(id, color), patternPrefix), dx, dy)}</Fragment>
));

/**
 * Funnel chart that shows how a value narrows across ordered stages, such as a sales pipeline. Each stage is drawn as a segment with halo rings, sized relative to the first stage, with its value, percentage and name.
 * Hovering or keyboard-focusing a stage pops it out and dims the others. Server-rendered; the entrance plays after hydration.
 */
const FunnelChart = /* @__PURE__ */ Object.assign(function FunnelChart(props) {
  const { className, style, renderPattern } = props;
  const uid = useSanitizedId();
  const staticPreview = useStaticChartPreview();
  const config = useChartConfig();
  const hydrating = useHydrating();
  const hydratingAttrs = useHydratingAttrs();
  const input = { props: { ...props, hydrating }, table: NO_CARRIERS };
  const [controller] = useState(() => createFunnelController({ uid, staticPreview, config, warn: warnOnce }, input, { commits: "adapter" }));
  controller.prepare(input);
  const view = useSyncExternalStore(controller.view.subscribe, controller.view.get, controller.view.get);
  const hostRef = useRef(null);
  const surfaceRef = useRef(null);
  const renderStart = useRenderStart();
  const shown = view !== null;
  // Every commit hands the renderer its latest options, as RendererChart.js's layout effect did.
  useLayoutEffect(() => { controller.update(input); });
  // Entrance starts on the first draw, without bklit's measure-effect re-render (funnel-chart.tsx:798-803), at the user's direction (no frame waits); the curve is unchanged.
  useLayoutEffect(() => {
    const host = hostRef.current;
    const surface = surfaceRef.current;
    if (!host || !surface) {
      return undefined;
    }
    controller.attach({ host, surface }, { renderStart: renderStart.current });
    return () => { controller.detach(); };
  }, [controller, renderStart, shown]);
  useEffect(() => { controller.committed(); });

  if (view === null) {return null;}

  return (
    <div className={className} {...view.hostAttrs} {...hydratingAttrs} ref={hostRef} style={{ ...toCamel(view.hostStyle), ...style }}>
      <ControllerSurface prerender={controller.prerender} renderTooltipBody={noTooltipBody} style={view.surfaceStyle} surfaceRef={surfaceRef} tooltip={controller.tooltip} />
      {renderPattern && view.patterns ? <ResourceHost idPrefix={view.patterns.prefix} resources={stagePatterns(view.patterns.tiles, renderPattern, view.patterns.prefix)} /> : null}
    </div>
  );
}, { displayName: "FunnelChart" });

export { FunnelChart };
