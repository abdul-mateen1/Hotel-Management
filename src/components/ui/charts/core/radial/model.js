import { declarationOf } from "../carriers/table";
import { buildRadialDefinition } from "./definition";
import { radialLayerBuilder } from "./roles";

export { RADIAL_ROLES } from "./roles";

/** The layers' carriers in declaration order (the order they paint in). */
export const radialCarriers = table => [...table].flatMap(([role, list]) => {
  const build = radialLayerBuilder(role);
  return build === undefined ? [] : list.map((props) => ({ build, props }));
}).sort((a, b) => declarationOf(a.props) - declarationOf(b.props));

/** The model of `shell` (measured: radius > 0) and the carriers. */
export function buildRadialModel(shell, table, uid) {
  const layers = radialCarriers(table).map(({ build, props }, index) => build(props, { shell, index, uid }));
  const marks = layers.flatMap((layer) => layer.marks);
  return {
    definition: buildRadialDefinition(shell, marks),
    layers,
    defs: layers.map((layer) => layer.defs).join(""),
    css: layers.map((layer) => layer.css).join("\n"),
    dots: layers.flatMap((layer) => layer.dots ?? []),
    scrubber: layers.findLast((layer) => layer.scrubber !== undefined)?.scrubber ?? null,
    hotMarks: layers.flatMap((layer) => layer.hotMarks ?? []),
    decorate: (env) => {
      for (const layer of layers) {
        layer.decorate?.(env);
      }
    },
    enter: (env) => {
      for (const layer of layers) {
        layer.enter?.(env);
      }
    },
  };
}
