// Default legend row: stable hover handlers per row so the parent map never
// Allocates inline closures during render.
import { useCallback } from "react";
import { cn } from "../../core/cn";
import { ProgressItem } from "./chart-legend-progress-item";
import { SimpleItem } from "./chart-legend-simple-item";

// A missing or zero maximum means the item has no progress scale to draw.
const EMPTY_PROGRESS_MAXIMUM = 0;

// Button reset (inline): only the UA chrome the div never had; padding/cursor/background come from classes (an inline background would defeat the hovered bk-legend-item-hovered).
const LEGEND_BUTTON_RESET = {
  border: "none",
  color: "inherit",
  font: "inherit",
  margin: 0,
  textAlign: "left",
};

const renderDefaultLegendBody = options => {
  const { displayPercentage, formatValue, item, labelClassName, showMarker, showProgress, showValue, valueClassName } = options;
  if (showProgress && (item.maxValue ?? EMPTY_PROGRESS_MAXIMUM) !== EMPTY_PROGRESS_MAXIMUM) {
    return (
      <ProgressItem
        formatValue={formatValue}
        item={item}
        labelClassName={labelClassName}
        showMarker={showMarker}
        showPercentage={displayPercentage}
        showValue={showValue}
        valueClassName={valueClassName}
      />
    );
  }
  return (
    <SimpleItem
      formatValue={formatValue}
      item={item}
      labelClassName={labelClassName}
      showMarker={showMarker}
      showValue={showValue}
      valueClassName={valueClassName}
    />
  );
};

const DefaultLegendRow = (
  {
    displayPercentage,
    formatValue,
    index,
    isFaded,
    isHovered,
    item,
    itemClassName,
    labelClassName,
    onHover,
    showMarker,
    showProgress,
    showValue,
    valueClassName
  }
) => {
  const handleMouseEnter = useCallback(() => {
    onHover?.(index);
  }, [index, onHover]);
  const handleMouseLeave = useCallback(() => {
    onHover?.(null);
  }, [onHover]);
  const handleFocus = useCallback(() => {
    onHover?.(index);
  }, [index, onHover]);
  const handleBlur = useCallback(() => {
    onHover?.(null);
  }, [onHover]);
  return (
    <button
      className={cn(
        "bk-legend-item",
        isHovered && "bk-legend-item-hovered",
        isFaded && "bk-faded",
        itemClassName
      )}
      data-hovered={isHovered ? "" : undefined}
      onBlur={handleBlur}
      onFocus={handleFocus}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={LEGEND_BUTTON_RESET}
      type="button"
    >
      {renderDefaultLegendBody({
        displayPercentage,
        formatValue,
        item,
        labelClassName,
        showMarker,
        showProgress,
        showValue,
        valueClassName,
      })}
    </button>
  );
};

export { DefaultLegendRow };
