/** The carriers' roles in the chart's table. */
export const RADIAL_ROLES = {
  area: "radialArea",
  axis: "radialAxis",
  bar: "radialBar",
  dotBar: "radialDotBar",
  line: "radialLine",
  ringBar: "radialRingBar",
  scrubber: "radialScrubber"
};

const builders = /* @__PURE__ */ new Map();

/** What a carrier's `enable` calls: its role's builder, for every radial chart. */
export const registerRadialLayer = (role, builder) => {
  builders.set(role, builder);
};

/** The builder of `role`, if its carrier has been enabled. */
export const radialLayerBuilder = role => builders.get(role);
