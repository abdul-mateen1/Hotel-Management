import { composeChartLayers } from "@tanstack/charts/layers";

export const SVG_NS = "http://www.w3.org/2000/svg";

/** Scene style key to SVG property, for the layers' `applyStyle`. */
export const STYLE_PROPERTIES = [
  ["fill", "fill"],
  ["fillOpacity", "fill-opacity"],
  ["stroke", "stroke"],
  ["strokeOpacity", "stroke-opacity"],
  ["strokeWidth", "stroke-width"],
  ["opacity", "opacity"],
  ["lineJoin", "stroke-linejoin"]
];

export const setOrRemove = (element, name, value) => {
  if (value === undefined) { element.removeAttribute(name); } else { element.setAttribute(name, String(value)); }
};

/** Puts `element` at `cursor` in `parent` and returns the next cursor. */
const place = (parent, element, cursor) => {
  if (element === cursor) { return cursor.nextSibling; }
  if (cursor === null) { parent.append(element); } else { cursor.before(element); }
  return cursor;
};

export const translateOf = group => {
  const { translateX = 0, translateY = 0 } = group;
  return translateX === 0 && translateY === 0 ? undefined : `translate(${translateX} ${translateY})`;
};

/** Walks `nodes` in order under `parent`, keyed by scene path: `paint` returns each node's element (or null to skip), and it is placed and marked in `seen`. */
export const paintKeyed = (nodes, parent, path, seen, paint) => {
  let cursor = parent.firstChild;
  for (const node of nodes) {
    const id = `${path}/${node.key}`;
    const element = paint(node, id, path);
    if (element !== null) {
      seen.add(id);
      cursor = place(parent, element, cursor);
    }
  }
};

/** The svg id prefix of a chart's `index`-th layer, as TanStack's compositor gives it (canvas.js `createLayeredChartRenderer`): the host
 * renderer's resources (a definition's gradients) carry it on the first layer. */
export const layerIdPrefix = (idPrefix, index) => `${idPrefix ?? "ts-chart"}-layer-${index}`;

/** A chart-layer renderer whose child surface is one owned `<svg>`; `mount` builds the layer's state over it. */
export const createSvgLayer = (id, mount) => {
  const layer = {
    // TanStack's compositor (1.5, `@tanstack/charts/layers`, no Canvas code) stacks the host layers with this layer; this layer only
    // supplies the child surface. It keeps one composed renderer per host renderer, so the host's per-render `compose` returns the same
    // renderer and the mounted layers are reused (a fresh renderer each call made the host destroy and remount every layer per render).
    compose: composeChartLayers,
    id,
    kind: "chart-layer-renderer",
    mount: container => {
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.style.cssText = "display:block;overflow:visible;position:absolute;inset:0;width:100%;height:100%";
      container.replaceChildren(svg);
      const { destroy, render } = mount(svg, layer);
      return {
        destroy,
        element: svg,
        paintFocus: () => undefined,
        render: (scene, ...rest) => {
          svg.setAttribute("viewBox", `0 0 ${scene.width} ${scene.height}`);
          render(scene, ...rest);
        },
        renderer: layer,
        supportsStateFocus: true,
      };
    },
    prerender: () => "",
  };
  return layer;
};
