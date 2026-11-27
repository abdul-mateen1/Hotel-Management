import { el } from "../markup/node";
import { bklitSurfaceStyle } from "../theme";
import { seriesLabels } from "../tooltip/series-labels";
import { rangeTooltipFor } from "./features";
import { cartesianHostVars } from "./host-style";
import { loadingHostVars } from "./loading";

/** The base with the chart's Band rows after the series' (bklit lists line rows, then band ranges); the base itself without a Band. */
export const withRangeRows = (base, table) => {
  const bands = rangeTooltipFor(table);
  if (!bands || bands.order.length === 0) {
    return base;
  }
  return { order: [...base.order, ...bands.order], colors: { ...base.colors, ...bands.colors }, labels: { ...base.labels, ...bands.labels }, ranges: bands.ranges };
};

/** The host's style before the reader's: the `--bkm-*` custom properties the scoped CSS reads that do not depend on the plot size, and the surface tokens. */
export const cartesianHostStyle = (
  {
    animationDuration,
    margin,
    clipped,
    enterEase
  }
) => ({
  width: "100%",
  position: "relative",
  ...cartesianHostVars({ animationDuration, margin, clipped }),
  ...(enterEase === undefined ? null : { "--bkm-enter-ease": enterEase }),
  "user-select": "none",
  "-webkit-user-select": "none",
  ...bklitSurfaceStyle
});

/** The loading host's style after the reader's: inert to the pointer, then the core's custom properties (loading.ts). */
export const loadingHostStyle = grid => ({
  "pointer-events": "none",
  ...loadingHostVars(grid)
});

/** bklit ChartBrushTrackOverlay: the strip outside the selection is blurred, faded out toward the outer ends. Static (not hover). */
export const brushPanes = fade => (["left", "right"]).map((edge) => el("div", { "aria-hidden": "true", class: "bkm-brush-pane", "data-edge": edge, "data-fade": fade ? "" : undefined }));

/** The panes mount with the size the draw published, once the x domain spans time. */
export const brushPanesShown = snapshot => snapshot !== null && snapshot.size.innerWidth > 0 && snapshot.built.domains.x[1].getTime() > snapshot.built.domains.x[0].getTime();

/** A row's dot colour: the series stroke; a ProfitLossLine's row takes the hovered value's sign colour. Accepted divergence: bklit's default row reads the
 * stroke of the hidden `Line` bklit pairs with a ProfitLossLine (docs profit-loss-line.md), so its demos colour the row in `rows`; here the ProfitLossLine is
 * the series, and its stroke alone would paint a loss in the profit colour. */
export const rowColorOf = s => {
  const pl = s.profitLoss;
  return pl ? value => (value >= 0 ? pl.positive : pl.negative) : s.stroke;
};

/** Rows follow the declared Area / Line order: resolveSeries lists pattern areas first (their paint order), and a PatternArea under an Area of the same dataKey
 * would otherwise lift that row above the series declared before it. A pattern-only key still gets a slot, after them. */
export const tooltipBaseOf = series => {
  const named = [...series.filter((s) => s.kind !== "pattern"), ...series.filter((s) => s.kind === "pattern")];
  return {
    order: [...new Set(named.map((s) => s.dataKey))],
    colors: Object.fromEntries(named.toReversed().map(s => [s.dataKey, rowColorOf(s)])),
    labels: seriesLabels(named),
  };
};
