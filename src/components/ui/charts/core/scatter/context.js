import { createBridgedContext, focusRowOf, timeScale, valueScale } from "../cartesian/context";
import { memoCell } from "../memo";
import { innerSize } from "./pass";

/** One builder per chart, fed whenever its context is read. */
export function createScatterContext() {
  const bridged = createBridgedContext();
  const xScaleCell = memoCell();
  const yScalesCell = memoCell();
  const focusRowCell = memoCell();
  return ({ pass, size, isLoaded, focused, containerRef, interaction }) => {
    const { innerWidth, innerHeight } = innerSize(size, pass.margin);
    const { domains } = pass.built;
    const xScale = xScaleCell([domains, size.width, innerWidth], () => timeScale(domains.x(size.width), innerWidth));
    const yScales = yScalesCell([domains, innerHeight], () => Object.fromEntries(Object.entries(domains.y).map(([id, domain]) => [id, valueScale(domain, innerHeight)])));
    const focusRow = focusRowCell([containerRef, interaction, pass.pixelOf], () => focusRowOf(containerRef, interaction, pass.pixelOf));
    return bridged({
      data: pass.rows,
      margin: pass.margin,
      size,
      containerRef,
      isLoaded,
      xScale,
      yScales,
      lines: pass.lines,
      animationDuration: pass.animationDuration,
      xAccessor: pass.xAccessor,
      dateLabels: pass.dateLabels,
      focusRow,
      referenceAreas: pass.referenceAreas,
      focused,
    });
  };
}
