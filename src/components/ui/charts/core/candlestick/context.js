// A CandlestickChart's public context (`useChart()` under its custom children), outside a framework: core/cartesian/context.ts
// `createBridgedContext` over the pass's scales and rows (pass.ts), plus the candlestick's own fields (`hoveredCandleIndex`,
// `setHoveredCandleIndex`, `columnWidth`, `bandWidth`). React: react/candlestick-chart.tsx calls it from the custom children's leaf.
import { createBridgedContext, focusRowOf } from "../cartesian/context";
import { memoCell } from "../memo";

/** The context builder: one per subscriber, fed on every render; a field keeps its object while its content holds. */
export function createCandlestickContext() {
  const build = createBridgedContext();
  const focusRowCell = memoCell();
  const extrasCell = memoCell();
  return ({ pass, containerRef, interaction, isLoaded, focused }) => {
    // `setTooltipData` / `setHoveredCandleIndex` focus a row at pass.ts `pixelOf`, as a pointer there would.
    const focusRow = focusRowCell([containerRef, interaction, pass.pixelOf], () => focusRowOf(containerRef, interaction, pass.pixelOf));
    const { columnWidth, bandWidth } = pass.slots;
    const hoveredCandleIndex = focused?.index ?? null;
    const extras = extrasCell([columnWidth, bandWidth, hoveredCandleIndex, focusRow], () => ({ columnWidth, bandWidth, hoveredCandleIndex, setHoveredCandleIndex: focusRow }));
    return build({
      data: pass.data,
      margin: pass.margin,
      size: pass.size,
      containerRef,
      isLoaded,
      xScale: pass.xScale,
      yScales: pass.yScales,
      lines: pass.lines,
      animationDuration: pass.animationDuration,
      xAccessor: pass.xAccessor,
      dateLabels: pass.dateLabels,
      focused,
      focusRow,
      referenceAreas: pass.referenceAreas,
      extras,
    });
  };
}
