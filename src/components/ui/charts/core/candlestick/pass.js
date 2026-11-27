// One CandlestickChart pass, outside a framework: everything the chart derives from its props, its carriers, the host's measured box and the
// ready gate's flag (the native definition and renderer, the plot's scales, the hover inputs, the public context's fields, the owned CSS, the
// view). Each value keeps its object while its inputs hold (memo cells, as the React shell's useMemo / useCallback did), so the definition
// rebuilds, the hover indicator re-lays out and the context's fields change only on a real change. controller.ts derives one per input.
import { motion } from "@tanstack/charts/motion";
import { referenceAreasKey, referenceAreasOfKey, timeScale, valueScale } from "../cartesian/context";
import { pillFadeHalf } from "../cartesian/date-pill";
import { DEFAULT_Y_AXIS_ID, toDate } from "../cartesian/series";
import { overlayResourcesFor } from "../cartesian/features";
import { shortDateFmt } from "../format";
import { memoCell } from "../memo";
import { DEFAULT_ANIMATION_MS, DEFAULT_MARGIN, parseAspectRatio } from "../theme";
import { buildCandlestickDefinition, candlestickDomains, windowRows } from "./definition";
import {
  CANDLESTICK_TOOLTIP_BASE,
  candlestickCss,
  candlestickHostAttrs,
  candlestickHostStyle,
  candlestickLines,
  candlestickSurfaceStyle,
} from "./view";

/** A chart's pass builder: one per chart, called on every render (or reactive run) with the latest input. */
export function createCandlestickPass() {
  const lines = candlestickLines();
  const marginCell = memoCell();
  const visibleCell = memoCell();
  const builtCell = memoCell();
  const rendererCell = memoCell();
  const domainsCell = memoCell();
  const xScaleCell = memoCell();
  const yScalesCell = memoCell();
  const placementCell = memoCell();
  const rowIndexCell = memoCell();
  const xAccessorCell = memoCell();
  const dateLabelsCell = memoCell();
  const slotsCell = memoCell();
  const referenceAreasCell = memoCell();
  const pixelOfCell = memoCell();
  const focusCell = memoCell();
  const cssCell = memoCell();
  const attrsCell = memoCell();
  const hostStyleCell = memoCell();
  const surfaceStyleCell = memoCell();
  const resourcesCell = memoCell();
  const viewCell = memoCell();
  return ({ props, table, uid, size, loaded }) => {
    const {
      data,
      xDataKey = "date",
      margin: marginProp,
      animationDuration = DEFAULT_ANIMATION_MS,
      enterTransition,
      aspectRatio = "2 / 1",
      candleWidth,
      candleGap = 0.2,
      xDomain,
      xDomainSlotCount,
      style,
      ariaLabel = "Candlestick chart",
      ariaDescription,
    } = props;
    const margin = marginCell([marginProp], () => ({ ...DEFAULT_MARGIN, ...marginProp }));
    const innerWidth = Math.max(0, size.width - margin.left - margin.right);
    // The candles an `xDomain` window draws (all without one): their count is the slot count unless `xDomainSlotCount` sets it.
    const visibleCount = visibleCell([data, xDataKey, xDomain], () => windowRows(data, xDataKey, xDomain).length);
    const slotWidth = innerWidth / Math.max(xDomainSlotCount ?? visibleCount, 1);
    // bklit's body is `min(candleWidth ?? slot * (1 - candleGap), slot)` (candlestick-chart.tsx:182, candlestick.tsx:321). Native
    // bars on a time scale are already 80% of the closest spacing (one slot), which is bklit's default gap, so only a wider gap
    // needs a cap. A gap below 0.2 cannot widen them: `resolveBarThickness` only shrinks (UPSTREAM-GAPS #24), accepted.
    const bodyWidth = candleWidth ?? (candleGap > 0.2 && slotWidth > 0 ? slotWidth * (1 - candleGap) : undefined);
    const built = builtCell(
      [data, xDataKey, table, margin, uid, animationDuration, enterTransition, xDomain, xDomainSlotCount, bodyWidth, loaded],
      () =>
        buildCandlestickDefinition({
          data,
          xKey: xDataKey,
          table,
          margin,
          uid,
          animationDuration,
          enterTransition,
          xDomain,
          xDomainSlotCount,
          candleWidth: bodyWidth,
          entrance: !loaded,
        }),
    );
    // `initial: "always"` replays the entrance on hydrated (server-rendered) SVG too.
    const renderer = rendererCell([animationDuration], () => motion({ initial: "always", transition: { type: "tween", duration: animationDuration } }));
    const innerHeight = Math.max(0, size.height - margin.top - margin.bottom);
    const domains = domainsCell([data, xDataKey, xDomain, xDomainSlotCount], () => candlestickDomains(data, xDataKey, xDomain, xDomainSlotCount));
    const xScale = xScaleCell([domains.x, innerWidth], () => timeScale(domains.x, innerWidth));
    const yScales = yScalesCell([domains.y, innerHeight], () => ({ left: valueScale(domains.y, innerHeight) }));
    const placement = placementCell([built, size.height, innerWidth, innerHeight, margin], () => ({
      model: built.overlay,
      plot: { height: size.height, innerWidth, innerHeight, xDomain: built.plotDomains.x, yDomains: { [DEFAULT_Y_AXIS_ID]: built.plotDomains.y } },
      margin,
      pillFade: built.pillTicks.active ? pillFadeHalf(built.pillTicks.reachPx) : null,
    }));
    const rowIndex = rowIndexCell([data], () => new Map(data.map((row, i) => [row, i])));
    const xAccessor = xAccessorCell([xDataKey], () => d => toDate(d[xDataKey]));
    const dateLabels = dateLabelsCell([data, xAccessor], () => data.map((row) => shortDateFmt.format(xAccessor(row))));
    const slots = slotsCell([xDomainSlotCount, visibleCount, innerWidth, candleWidth, candleGap], () => {
      const count = xDomainSlotCount ?? visibleCount;
      const columnWidth = count > 0 ? innerWidth / count : 0;
      return { columnWidth, bandWidth: candleWidth ?? columnWidth * (1 - candleGap) };
    });
    const bandsKey = referenceAreasKey(table);
    const referenceAreas = referenceAreasCell([bandsKey], () => referenceAreasOfKey(bandsKey));
    // Rows are focused at their data x on the plot's middle line; nearest-x snaps like a pointer move.
    const pixelOf = pixelOfCell([data, margin, xScale, xAccessor, innerHeight], () => (index) => {
      const row = data[index];
      return row === undefined ? null : { x: margin.left + xScale(xAccessor(row)), y: margin.top + innerHeight / 2 };
    });
    const fadeOn = built.hoverFadeOpacity !== null;
    const focus = focusCell([rowIndex, data, fadeOn, built.pillTicks, innerWidth, xDataKey], () => ({ rows: data, rowIndex, xDataKey, pillTicks: built.pillTicks, innerWidth, fadeOn }));
    // bklit: an explicit height (or aspectRatio: unset) wins over the aspect ratio.
    const fillHeight = style?.aspectRatio === "unset" || style?.height !== undefined;
    const surfaceAspect = fillHeight ? undefined : parseAspectRatio(aspectRatio);
    const css = cssCell([uid, built.pillTicks], () => candlestickCss(uid, built.pillTicks));
    // A ready flip or a slot-width change rebuilds the definition, not what the host shows: the view keeps its object while its content holds.
    const hostAttrs = attrsCell([uid, JSON.stringify(built.gridAttrs)], () => candlestickHostAttrs(uid, built));
    const hostStyle = hostStyleCell([built.fadedOpacity], () => candlestickHostStyle(built.fadedOpacity));
    const surfaceStyle = surfaceStyleCell([surfaceAspect, fillHeight], () => candlestickSurfaceStyle(surfaceAspect, fillHeight));
    const resources = resourcesCell([table, uid], () => overlayResourcesFor(table, uid));
    const view = viewCell([hostAttrs, hostStyle, surfaceStyle, resources, table, data], () => ({ hostAttrs, hostStyle, surfaceStyle, resources, table, data, tooltipBase: CANDLESTICK_TOOLTIP_BASE }));
    return { data, animationDuration, margin, size, built, renderer, placement, focus, xScale, yScales, lines, xAccessor, dateLabels, referenceAreas, pixelOf, slots, aspectRatio: surfaceAspect, ariaLabel, ariaDescription, css, view };
  };
}
