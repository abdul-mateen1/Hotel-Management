import { geoShape } from "@tanstack/charts/geo";
import { decorative } from "@tanstack/charts/mark/decorative";
import { geoCentroid, geoEqualEarth, geoGraticule, geoMercator, geoNaturalEarth1, geoOrthographic } from "d3-geo";
import { erase } from "../erased-types";

/** The world, as a fit target. */
const SPHERE = { type: "Sphere" };

const FACTORIES = {
  "equal-earth": geoEqualEarth,
  mercator: geoMercator,
  "natural-earth": geoNaturalEarth1,
  orthographic: geoOrthographic,
};

export const createGeoProjectionHolder = frame => {
  let built = null;
  return {
    at(chart) {
      const f = frame();
      const key = `${chart.x}|${chart.y}|${chart.width}|${chart.height}`;
      if (built !== null && built.key === key && built.frame === f) {
        return built.projection;
      }
      const [l = 0, p = 0, g = 0] = f.rotate;
      const projection = FACTORIES[f.projection]().rotate([l, p, g]);
      const { inset } = f;
      projection.fitExtent([[chart.x + inset, chart.y + inset], [chart.x + chart.width - inset, chart.y + chart.height - inset]], f.fit);
      built = { key, projection, frame: f };
      return projection;
    },
    current: () => built?.projection ?? null,
  };
};

/** A layer's `projection` option: the holder's projection for the plot TanStack resolved. */
export const projectionOption = (holder) => context => holder.at(context.chart);

/** What a map fits: the geography or the data's places when asked (and there are some), else the world. */
export const fitTarget = (fit, geography, places) => {
  if (fit === "geography" && geography !== undefined) {
    return erase(geography);
  }
  if (fit === "data" && places.length > 0) {
    return { type: "MultiPoint", coordinates: places.map(([lon, lat]) => [lon, lat]) };
  }
  return SPHERE;
};

/** A map family's rules: the land past the plot (a region's neighbours) never spills over the card. */
export const mapCss = chart => `[data-bkm-chart="${chart}"] svg.ts-chart{overflow:hidden!important}`;

export const LAND_ID = "geo-land";
export const GRATICULE_ID = "geo-graticule";
export const SPHERE_ID = "geo-sphere";

const landKey = (feature, index) => String(feature.properties?.name ?? feature.id ?? index);

// A feature's spherical centroid, once: geoShape computes one per feature per draw unless given an `anchor`, the most of a redraw's
// time on a dragged globe.
const centroids = /* @__PURE__ */ new WeakMap();
const anchorOf = feature => {
  let found = centroids.get(feature);
  if (found === undefined) {
    found = geoCentroid(feature);
    centroids.set(feature, found);
  }
  return found;
};

/** The land: one path per country, decorative (it never takes focus), no motion on a redraw (a drag redraws every frame). */
export const landLayer = (geography, holder, props) => decorative(geoShape(erase(geography.features), erase({
  id: LAND_ID,
  projection: projectionOption(holder),
  key: (feature, context) => landKey(feature, context.index),
  anchor: anchorOf,
  fill: props.fill ?? "var(--muted)",
  stroke: props.stroke ?? "var(--chart-background)",
  strokeWidth: props.strokeWidth ?? 0.5,
  motion: false,
})));

/** The graticule: one path of meridians and parallels. */
export const graticuleLayer = (holder, props) => {
  const [lon, lat] = props.step ?? [20, 20];
  return decorative(geoShape(erase([geoGraticule().step([lon, lat])()]), erase({
    id: GRATICULE_ID,
    projection: projectionOption(holder),
    key: () => GRATICULE_ID,
    anchor: () => [0, 0],
    fill: "none",
    stroke: props.stroke ?? "var(--chart-graticule)",
    strokeWidth: props.strokeWidth ?? 0.5,
    motion: false,
  })));
};

/** The sphere: the world's outline, filled (the globe's ocean) or not. */
export const sphereLayer = (holder, fill, stroke) => decorative(geoShape(erase([SPHERE]), erase({
  id: SPHERE_ID,
  projection: projectionOption(holder),
  key: () => SPHERE_ID,
  anchor: () => [0, 0],
  fill,
  stroke,
  strokeWidth: 1,
  motion: false,
})));

/** A row's `[longitude, latitude]`, or null when either is missing. */
export const lonLatOf = (row, longitudeKey, latitudeKey) => {
  const lon = row[longitudeKey];
  const lat = row[latitudeKey];
  return typeof lon === "number" && Number.isFinite(lon) && typeof lat === "number" && Number.isFinite(lat) ? [lon, lat] : null;
};

/**
 * A focus over the family's own marks only (`marks`): `pick` chooses among them for a pointer (null: nothing), and the keyboard steps
 * through them west to east. TanStack's other points (the land's centroids) are never focused.
 */
export const geoFocus = (marks, pick) => erase({
  group: (_points, context) => [context.point],
  navigation: (points) => points.filter((point) => marks.has(point.markId)).sort((a, b) => a.x - b.x || a.y - b.y),
  resolve: (points, context) => {
    const own = points.filter((point) => marks.has(point.markId));
    const point = pick(own, context.x, context.y);
    return point === null ? [] : [point];
  },
});

/** The nearest point within `max` px, or null. */
export const nearestWithin = (points, x, y, max) => {
  let best = null;
  let bestD = max * max;
  for (const point of points) {
    const d = (point.x - x) ** 2 + (point.y - y) ** 2;
    if (d <= bestD) {
      best = point;
      bestD = d;
    }
  }
  return best;
};
