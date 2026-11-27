import { TooltipContent } from "../kit/tooltip/tooltip-primitives";
import { tooltipRows } from "../kit/tooltip/tooltip-body";
import { barTooltipPoints } from "../core/bar/tooltip";

export const BarTooltipBody = (
  {
    points,
    options
  }
) => {
  if (points.length === 0) {
    return null;
  }
  const oriented = barTooltipPoints(points, options.horizontal === true);
  const [primary] = oriented;
  const sorted = tooltipRows(oriented, options.format, options.colors, options.labels, options.order);
  const rows = options.rows === undefined ? sorted : options.rows(sorted, primary);
  if (options.content !== undefined) {
    return options.content({ point: primary, rows });
  }
  return (
    <TooltipContent className={options.className} rows={rows} title={String(primary.xValue)}>
      {options.footer}
    </TooltipContent>
  );
};
