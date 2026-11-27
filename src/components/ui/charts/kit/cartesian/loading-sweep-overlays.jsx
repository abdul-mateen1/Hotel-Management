// The sweep loading style (bklit line.tsx:173-186 / area.tsx:294-355): each sweep series draws its own skeleton silhouette under the shimmer band, over the plot area.
import { useMemo } from "react";
import { LineLoadingSweep } from "../loading/line-sweep";
import { usePlotSnapshot } from "./plot-size";

const OVERLAY_STYLE = { position: "absolute", pointerEvents: "none", overflow: "visible", zIndex: 1 };

export const LoadingSweepOverlays = (
  {
    series,
    exiting,
    margin,
    store
  }
) => {
  const size = usePlotSnapshot(store)?.size;
  const innerWidth = size?.innerWidth ?? 0;
  const innerHeight = size?.innerHeight ?? 0;
  const style = useMemo(
    () => ({ ...OVERLAY_STYLE, left: margin.left, top: margin.top }),
    [margin.left, margin.top]
  );
  const sweeping = series.filter((s) => s.loading?.style === "sweep");
  if (sweeping.length === 0 || innerWidth <= 0 || innerHeight <= 0) {
    return null;
  }
  return (
    <svg
      aria-hidden="true"
      width={innerWidth}
      height={innerHeight}
      style={style}
    >
      {sweeping.map((s) => (
        <LineLoadingSweep
          key={s.id}
          curve={s.curve}
          withArea={s.kind === "area"}
          mode={exiting ? "exit" : (s.loading?.mode ?? "loop")}
          stroke={s.loading?.stroke}
          strokeOpacity={s.loading?.strokeOpacity}
          strokeWidth={s.strokeWidth}
          innerWidth={innerWidth}
          innerHeight={innerHeight}
        />
      ))}
    </svg>
  );
};
