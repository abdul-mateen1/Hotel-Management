// The choropleth tooltip's content as data: the feature a tooltip shows, its title and its value row (react/choropleth/tooltip.tsx renders
// them in bklit's panel inside the native tooltip shell; where it anchors: tooltip-anchor.ts).
import { intFmt } from "../format";
import { FEATURES_ID, MARKERS_ID } from "./projection";

/** bklit's TOOLTIP_HIDE_DELAY_MS (tooltip/use-delayed-tooltip-data.ts). */
const DEFAULT_HIDE_DELAY_MS = 120;

export const tooltipCardConfig = props => ({
  formatValue: props.formatValue ?? intFmt,
  hideDelay: Math.max(0, props.hideDelay ?? DEFAULT_HIDE_DELAY_MS),
  props,
  valueLabel: props.valueLabel ?? "Value"
});

/** The feature a tooltip's points show: the first point's, when it is a feature (else the native default body shows). */
export const tooltipFeatureOf = points => {
  const first = points.at(0);
  return first === undefined || first.markId !== FEATURES_ID ? undefined : { feature: first.datum, index: first.datumIndex };
};

/** The default body's title: `getFeatureName`, else the feature's name, else "Feature <index>". */
export const featureTitle = (
  {
    getFeatureName
  },
  feature,
  index
) => getFeatureName ? getFeatureName(feature, index) : (feature.properties?.name ?? `Feature ${index}`);

/** The default body's value row; none when the feature has no value. */
export const featureValueRows = (value, valueLabel, formatValue) => value === undefined ? [] : [{ color: "var(--chart-1)", label: valueLabel, value: formatValue(value) }];

/** The marker a tooltip's points show (a point of the hidden markers mark), else undefined. */
export const tooltipMarkerOf = points => {
  const first = points.at(0);
  // SAFETY: the markers mark's datum carries its marker's tooltip data (definition.ts `markerFeature`).
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
  return first?.markId === MARKERS_ID ? (first.datum.properties).marker : undefined;
};

/** A marker's tooltip row: its latitude and longitude (bklit's choropleth-tooltip.tsx:83-95). */
export const markerRows = (
  {
    coordinates: [lon, lat]
  }
) => [
  { color: "var(--chart-foreground-muted)", label: "Location", value: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°` },
];
