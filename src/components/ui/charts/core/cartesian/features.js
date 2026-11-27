// Optional cartesian children register their builders here when the chart uses them (enable-overlays.ts, enable-background.ts), so a chart bundles overlays, event markers and the Background pattern only when used,
// with the resources (the hidden defs, as markup trees) each one renders beside the chart's svg.
import { userGradients } from "../gradients";
import { propsFor } from "../carriers/table";

let overlayFeature;
let crosshairFeature;
let rangeFeature;
let backdropFeature;
let trendFeature;
let valueLabelsFeature;
let backgroundFeature;

export const registerOverlays = feature => {
  overlayFeature = feature;
};
export const registerBackground = feature => {
  backgroundFeature = feature;
};
export const registerRanges = feature => {
  rangeFeature = feature;
};
export const registerCrosshair = feature => {
  crosshairFeature = feature;
};

export function createCrosshairSlot() {
  let view;
  let host = null;
  return {
    attach(el) {
      host = el;
      view?.attach(el);
    },
    detach() {
      view?.detach();
      host = null;
    },
    update(table, plot) {
      const props = propsFor(table, "chartCrosshair").at(0) ?? null;
      if (props && !view && crosshairFeature && typeof document !== "undefined") {
        view = crosshairFeature.create();
        if (host) {
          view.attach(host);
        }
      }
      view?.update(props, plot);
    },
    snap(x) {
      view?.snap(x);
    },
  };
}

/** The Band / Deadline / Weekends marks and what they add; without the feature (none used), nothing. */
export const rangesFor = input => (rangeFeature && input.table.size > 0 ? rangeFeature.build(input) : undefined);

/** The bands' tooltip rows (group keys, labels, colors, edge keys); undefined without the feature. */
export const rangeTooltipFor = table => rangeFeature?.tooltipBase(table);

/** The bands' edge dots for the hover overlay. */
export const rangeDotsFor = (...args) => rangeFeature?.dots(...args) ?? [];

/** The overlays' pattern tiles' defs host; null without the feature or a pattern fill. */
export const rangeResourcesFor = (table, uid) => rangeFeature?.resources(table, uid) ?? null;

export const registerBackdrop = feature => {
  backdropFeature = feature;
};
export const registerTrend = feature => {
  trendFeature = feature;
};

/** The LineBackdrop marks (under the series); none without the feature. */
export const backdropMarksFor = ctx => backdropFeature?.marks(ctx) ?? [];

/** The TrendLine marks (over the series); none without the feature. */
export const trendMarksFor = ctx => trendFeature?.marks(ctx) ?? [];

/** The overlay marks and the extents they widen; without the feature, only the user's gradients remain. */
export const overlaysFor = (...args) => overlayFeature?.build(...args) ?? { xValues: [], yValues: [], projectionYValues: new Map(), gradients: [...userGradients(args[0])], marks: () => [] };

export const markerListsFor = table => overlayFeature?.markerLists(table) ?? [];

export const installMarkers = (...args) => overlayFeature?.installSprings(...args);

export const backgroundMarksFor = (table, uid) => backgroundFeature?.marks(table, uid) ?? [];

export const backgroundCssFor = (scope, table) => backgroundFeature?.css(scope, table) ?? "";

/** The overlays' hidden defs host (ReferenceArea patterns); null without the feature or a pattern fill. */
export const overlayResourcesFor = (table, uid) => overlayFeature?.resources(table, uid) ?? null;

/** The Background's hidden defs host; null without the feature or a preset pattern. */
export const backgroundResourcesFor = (table, uid) => backgroundFeature?.resources(table, uid) ?? null;

/** Registered by the Area carrier (enable-value-labels.ts): a chart without an Area never bundles the value labels' layout. */
export const registerValueLabels = feature => {
  valueLabelsFeature = feature;
};

/** The `showValue` labels' mark; none without the feature or a series that shows them. */
export const valueLabelsMarkFor = (...args) => valueLabelsFeature?.(...args);
