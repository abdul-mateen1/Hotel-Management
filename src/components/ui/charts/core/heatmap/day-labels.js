/** Abbreviated weekday names, Sunday first. */
export const HEATMAP_DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** First row of the grid — `0` = Sunday (GitHub default). */
const WEEKDAY_SUNDAY = 0;
const WEEKDAY_MONDAY = 1;
const WEEKDAY_TUESDAY = 2;
const WEEKDAY_WEDNESDAY = 3;
const WEEKDAY_THURSDAY = 4;
const WEEKDAY_FRIDAY = 5;
const WEEKDAY_SATURDAY = 6;

/**
 * Day labels with row 0 aligned to `weekStartDay`.
 * @internal
 */
export const getHeatmapDayLabels = (weekStartDay = 0) => {
  if (weekStartDay === 0) {return HEATMAP_DAY_LABELS;}
  return [...HEATMAP_DAY_LABELS.slice(weekStartDay), ...HEATMAP_DAY_LABELS.slice(0, weekStartDay)];
}

/** @internal */
export const formatHeatmapYAxisLabel = (label, labelFormat) => labelFormat === "initial" ? label.charAt(0) : label;


/** @internal */
export const shouldShowHeatmapYAxisTick = (row, tickFilter) => {
  switch (tickFilter) {
    case "all": {
      return true;
    }
    case "odd": {
      return row % 2 === 1;
    }
    case "even": {
      return row % 2 === 0;
    }
    default: {
      return row % 2 === 1;
    }
  }
}
