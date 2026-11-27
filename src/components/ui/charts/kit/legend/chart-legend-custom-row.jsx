// Custom legend row: stable hover handlers per row so the parent map never
// Allocates inline closures during render.
import { useCallback } from "react";

// Button reset (inline): full UA-chrome neutralization; the bare div had no padding/margin/color/cursor.
const LEGEND_BUTTON_RESET = {
  border: "none",
  color: "inherit",
  cursor: "inherit",
  font: "inherit",
  margin: 0,
  padding: 0,
  textAlign: "left",
};

const CustomLegendRow = (
  {
    index,
    isFaded,
    isHovered,
    item,
    onHover,
    percentage,
    renderItem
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
      data-hovered={isHovered ? "" : undefined}
      onBlur={handleBlur}
      onFocus={handleFocus}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={LEGEND_BUTTON_RESET}
      type="button"
    >
      {renderItem({ index, isFaded, isHovered, item, percentage })}
    </button>
  );
};

export { CustomLegendRow };
