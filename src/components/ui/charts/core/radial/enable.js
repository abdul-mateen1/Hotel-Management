import { areaLayer } from "./layers/area";
import { axisLayer } from "./layers/axis";
import { barLayer } from "./layers/bar";
import { dotBarLayer } from "./layers/dot-bar";
import { lineLayer } from "./layers/line";
import { ringBarLayer } from "./layers/ring-bar";
import { scrubberLayer } from "./layers/scrubber";
import { RADIAL_ROLES, registerRadialLayer } from "./roles";

// SAFETY (every builder below): the table holds one prop shape per role, the carrier's own.
// oxlint-disable typescript/no-unsafe-type-assertion -- see SAFETY above
export const enableRadialArea = () => { registerRadialLayer(RADIAL_ROLES.area, (props, context) => areaLayer(props, context)); };
export const enableRadialAxis = () => { registerRadialLayer(RADIAL_ROLES.axis, (props, context) => axisLayer(props, context)); };
export const enableRadialBar = () => { registerRadialLayer(RADIAL_ROLES.bar, (props, context) => barLayer(props, context)); };
export const enableRadialDotBar = () => { registerRadialLayer(RADIAL_ROLES.dotBar, (props, context) => dotBarLayer(props, context)); };
export const enableRadialLine = () => { registerRadialLayer(RADIAL_ROLES.line, (props, context) => lineLayer(props, context)); };
export const enableRadialRingBar = () => { registerRadialLayer(RADIAL_ROLES.ringBar, (props, context) => ringBarLayer(props, context)); };
export const enableRadialScrubber = () => { registerRadialLayer(RADIAL_ROLES.scrubber, (props, context) => scrubberLayer(props, context)); };
// oxlint-enable typescript/no-unsafe-type-assertion
