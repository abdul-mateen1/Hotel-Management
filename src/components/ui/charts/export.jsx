// Exporting a chart on React (core/export/*): `useChartExport()`, an exporter you bind to an element holding the chart (`ref`) and call
// (`toPng`, `toSvg`, `download`), and `ChartExportButton`, a button that saves the chart nearest it (or its `exporter`'s). Every layer
// the chart draws goes into the file, at rest (no tooltip, no hover), its colours resolved for the current theme, its fonts embedded,
// on its card's background.
"use client";;
import { useState } from "react";
import { cn } from "./core/cn";
import { EXPORT_BUTTON_CLASS, EXPORT_ICON, exportButtonAttrs, exportButtonText, runExportButton } from "./core/export/button";
import { createChartExporter } from "./core/export/exporter";
import { renderMarkup } from "./runtime/markup";

export { createChartExporter } from "./core/export/exporter";

/**
 * A chart exporter: bind `ref` to an element holding the chart (its card's content, a wrapper), then save or read it.
 *
 * ```tsx
 * const exporter = useChartExport();
 * <CardContent ref={exporter.ref}><LineChart … /></CardContent>
 * <Button onClick={() => exporter.download("revenue.png")}>Download</Button>
 * ```
 */
export function useChartExport() {
  const [exporter] = useState(createChartExporter);
  return exporter;
}

const DEFAULT_ICON = /* @__PURE__ */ renderMarkup(EXPORT_ICON);

/** A button that saves the chart nearest it (its card's content), or its `exporter`'s, as a PNG or an SVG file. */
export function ChartExportButton(
  {
    format = "png",
    filename,
    exporter,
    background,
    scale,
    embedFonts,
    settle,
    label,
    className,
    children,
    onClick,
    ...rest
  }
) {
  return (
    // oxlint-disable-next-line react/jsx-props-no-spreading -- a button's own attributes, forwarded
    <button
      {...rest}
      {...exportButtonAttrs(format, children !== undefined || rest["aria-label"] !== undefined)}
      className={cn(EXPORT_BUTTON_CLASS, className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          void runExportButton(event.currentTarget, { format, filename, exporter, background, scale, embedFonts, settle, label });
        }
      }}
    >
      {children ?? (
        <>
          {DEFAULT_ICON}
          {exportButtonText(format)}
        </>
      )}
    </button>
  );
}
