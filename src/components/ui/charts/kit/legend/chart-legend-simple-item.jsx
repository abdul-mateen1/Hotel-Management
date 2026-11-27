"use client";;
import { useMemo } from "react";
import { cn } from "../../core/cn";

const SimpleItem = (
  {
    item,
    showMarker,
    showValue,
    formatValue,
    labelClassName,
    valueClassName
  }
) => {
  const markerStyle = useMemo(() => ({
    backgroundColor: item.color
  }), [item.color]);
  return (
    <div className="bk-legend-row" data-slot="legend-item">
      {showMarker && (
        <div
          className="bk-marker-size bk-legend-marker"
          style={markerStyle}
        />
      )}

      <span className={cn("bk-legend-grow bk-legend-fg", labelClassName)}>
        {item.label}
      </span>

      {showValue && (
        <span className={cn("bk-legend-muted-fg", valueClassName)}>
          {formatValue(item.value)}
        </span>
      )}
    </div>
  );
};

export { SimpleItem };
