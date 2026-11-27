import { sunburstCssVars } from "./colors";

/** Labels fade in once this fraction of the sweep has played. */
export const LABEL_START_RATIO = 0.85;
const DEFAULT_LABEL_FONT_SIZE = 11;
const LABEL_FONT_WEIGHT = 600;
const DEFAULT_LABEL_HALO = 2.5;

/** The mark's label decoration for the `SunburstLabels` carrier, or undefined when the chart has none. */
export const labelsOption = (labels, arcById) => labels === null
  ? undefined
  : {
      fill: labels.fill ?? sunburstCssVars.label,
      fontSize: labels.fontSize ?? DEFAULT_LABEL_FONT_SIZE,
      fontWeight: LABEL_FONT_WEIGHT,
      stroke: labels.stroke ?? sunburstCssVars.background,
      strokeWidth: labels.strokeWidth ?? DEFAULT_LABEL_HALO,
      nameOf: node => arcById.get(node.id)?.name ?? node.name,
      classOf: node => `bk-sb-l-${arcById.get(node.id)?.arcIndex ?? -1}`,
      className: labels.className === "" ? undefined : labels.className,
    };
