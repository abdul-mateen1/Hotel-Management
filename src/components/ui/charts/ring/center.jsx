"use client";;
import { PolarCenter } from "../kit/polar/center-shell";
import { defaultCenterStatFormat } from "../core/polar/center";
import { ringCenterOf } from "../core/ring/center";
import { useScheduledHoverIndex } from "../kit/polar/polar-hover";
import { useRingHoverCoordinator, useRingStable } from "./model";

/**
 * Shows the sum of all ring values in the middle of the rings, and the hovered ring's value and label while a ring is hovered or keyboard-focused. This is how rings report values instead of a tooltip.
 * Customise the text with `defaultLabel`, `prefix`, `suffix` and `formatOptions`, or take over the hovered content with a `children` render function.
 */
const RingCenter = /* @__PURE__ */ Object.assign(function RingCenter(
  {
    defaultLabel = "Total",
    formatOptions = defaultCenterStatFormat,
    children,
    className,
    valueClassName,
    labelClassName,
    prefix,
    suffix
  }
) {
  const stable = useRingStable();
  const hoveredIndex = useScheduledHoverIndex(useRingHoverCoordinator());
  const center = ringCenterOf(stable, hoveredIndex);
  return (
    <PolarCenter
      className={className}
      valueClassName={valueClassName}
      labelClassName={labelClassName}
      prefix={prefix}
      suffix={suffix}
      defaultLabel={defaultLabel}
      formatOptions={formatOptions}
      hoveredData={center.hoveredData}
      innerRadius={center.innerRadius}
      totalValue={center.totalValue}>
      {children}
    </PolarCenter>
  );
}, { displayName: "RingCenter" });

export { RingCenter };
