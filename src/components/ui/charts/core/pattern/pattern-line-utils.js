import { joinClasses } from "../cn";
import {
  FIVE_QUARTER_FRACTION,
  HALF_DIVISOR,
  QUARTER_DIVISOR,
  THREE_QUARTER_FRACTION,
} from "./pattern-geometry";

const cx = joinClasses;

const PatternOrientation = {
  diagonal: "diagonal",
  diagonalRightToLeft: "diagonalRightToLeft",
  horizontal: "horizontal",
  vertical: "vertical"
};

const VERTICAL_ORIENTATION = ["vertical"];

const pathForOrientation = (
  {
    height,
    orientation
  }
) => {
  if (orientation === PatternOrientation.horizontal) {
    return `M 0,${height / HALF_DIVISOR} l ${height},0`;
  }
  if (orientation === PatternOrientation.diagonal) {
    return `M 0,${height} l ${height},${-height} M ${-height / QUARTER_DIVISOR},${height / QUARTER_DIVISOR} l ${height / HALF_DIVISOR},${-height / HALF_DIVISOR}
            M ${THREE_QUARTER_FRACTION * height},${FIVE_QUARTER_FRACTION * height} l ${height / HALF_DIVISOR},${-height / HALF_DIVISOR}`;
  }
  if (orientation === PatternOrientation.diagonalRightToLeft) {
    return `M 0,0 l ${height},${height}
      M ${-height / QUARTER_DIVISOR},${THREE_QUARTER_FRACTION * height} l ${height / HALF_DIVISOR},${height / HALF_DIVISOR}
      M ${THREE_QUARTER_FRACTION * height},${-height / QUARTER_DIVISOR} l ${height / HALF_DIVISOR},${height / HALF_DIVISOR}`;
  }
  return `M ${height / HALF_DIVISOR}, 0 l 0, ${height}`;
}

export { cx, pathForOrientation, VERTICAL_ORIENTATION };
