import { decorative } from "@tanstack/charts/mark/decorative";
import { DEFAULT_Y_AXIS_ID, axisId } from "./series";

/** Appends `mark` wrapped in `decorative()` (never takes focus), so call sites stay within the nesting limit. */
export const pushDecorative = (marks, mark) => {
  marks.push(decorative(mark));
};

export const keyAttr =value => value.replaceAll(/["\\\n]/g, String.raw`\$&`);

/** The mark option that binds a mark to a secondary y scale (`y:<id>`, see definition buildYScales); the default axis needs none. */
export const yScaleForAxis = id => {
  const axis = axisId(id);
  return axis === DEFAULT_Y_AXIS_ID ? {} : { yScale: `y:${axis}` };
};

export const yScaleOf = s => yScaleForAxis(s.yAxisId);
