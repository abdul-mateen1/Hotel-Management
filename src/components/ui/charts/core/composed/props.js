// A ComposedChart's props and SeriesBar carriers, resolved to what its build reads (controller.ts).
import { propsFor } from "../carriers/table";
import { axisId } from "../cartesian/series";
import { DEFAULT_LINE_STROKE } from "../theme";

/** `barGap`'s default: px between grouped SeriesBar columns. */
export const DEFAULT_BAR_GAP = 4;

/** The entrance span in ms: `enterTransition.duration` (seconds, as in bklit-ui) overrides `animationDuration`. */
export const enterDurationMs = (animationDuration, enterTransition) => enterTransition?.duration === undefined ? animationDuration : enterTransition.duration * 1000;

/** First non-empty colour, like `a || b || c` on optional strings. */
const firstColor = (...colors) => colors.find((c) => c !== undefined && c !== "");

/** The SeriesBar carriers in tree order, with their defaults; one without a dataKey draws nothing. */
export const seriesBarSpecs = table => propsFor(table, "seriesBar").flatMap((p) =>
  p.dataKey === ""
    ? []
    : [
        {
          dataKey: p.dataKey,
          label: p.label,
          yAxisId: axisId(p.yAxisId),
          fill: p.fill ?? DEFAULT_LINE_STROKE,
          dotColor: firstColor(p.stroke, p.fill) ?? DEFAULT_LINE_STROKE,
          radius: p.radius ?? 0,
          animate: p.animate ?? true,
          fadedOpacity: p.fadedOpacity ?? 0.3,
        },
      ],
);
