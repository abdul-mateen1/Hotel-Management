// The size-dependent half of the bar chart: bklit's loading skeleton (core/bar/skeleton.ts) and the custom children under the public
// `useChart()` context (core/bar/controller.ts `contextAt`). Mounted only when one of them exists, so a plain bar never measures its host or
// re-renders on resize. The host box is React state (kit/size/use-resize-box.ts): an observer delivery commits after paint, as bklit's did.
import { useMemo } from "react";
import { FocusLayer } from "../kit/cartesian/focus-layer";
import { useGateReady } from "../kit/entrance/reveal-arm";
import { BarLoadingSkeleton } from "../kit/loading/bar-skeleton";
import { useResizeBox } from "../kit/size/use-resize-box";
import { toCamel } from "../core/style";
import { BarDepthConfigProvider } from "./depth-entries";
import { barInnerSize } from "../core/bar/context";

export const BarSizedLayer = (
  {
    controller,
    view,
    host,
    custom
  }
) => {
  const { skeleton } = view;
  // SAFETY: the core's style objects hold CSS properties only.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
  const skeletonStyle = useMemo(() => (skeleton ? (toCamel(skeleton.style)) : undefined), [skeleton]);
  const size = useResizeBox(host, undefined, true);
  const { innerWidth, innerHeight } = barInnerSize(size, view.margin);
  // Public `useChart()` context, derived from the native focus + resolved domains; isLoaded follows the chart's ready gate.
  const useContextValue = () => {
    useGateReady(controller.ready);
    return controller.contextAt(size);
  };
  return (
    <>
      {skeleton ? (
        <svg aria-hidden="true" height={innerHeight} style={skeletonStyle} width={innerWidth}>
          <BarLoadingSkeleton barCount={skeleton.barCount} fill={skeleton.fill} innerHeight={innerHeight} innerWidth={innerWidth} />
        </svg>
      ) : null}
      <FocusLayer store={controller.focus} useContextValue={useContextValue}>
        <BarDepthConfigProvider value={view.depthConfig}>{custom}</BarDepthConfigProvider>
      </FocusLayer>
    </>
  );
};
