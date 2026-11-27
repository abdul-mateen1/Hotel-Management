import { transformCss } from "./camera-math";

const SVG_NS = "http://www.w3.org/2000/svg";
const MARKS_SELECTOR = ".ts-chart__marks";

const svgEl = (tag, className) => {
  const node = document.createElementNS(SVG_NS, tag);
  if (className !== undefined) {node.setAttribute("class", className);}
  return node;
};

/** One stage per chart. Nothing touches the DOM until the overlay is first read (a chart is also rendered on a server). */
export function createStage() {
  let built = null;
  let surface = null;
  let svg = null;
  let marks = null;
  let mapCss = "";
  let planeCss = "";
  let planeLayered = false;
  const build = () => {
    if (built) {return built;}
    const root = svgEl("svg", "bkm-choro-hl");
    root.setAttribute("aria-hidden", "true");
    const defs = svgEl("defs");
    const mapLayer = svgEl("g", "bkm-choro-hl-layer");
    const markerLayer = svgEl("g", "bkm-choro-markers");
    root.append(defs, mapLayer, markerLayer);
    built = { defs, mapLayer, markerLayer, root };
    return built;
  };
  /** The renderer's svg and marks group, found again when the renderer replaced them. */
  const rendererNodes = () => {
    if (surface === null) {return;}
    if (svg === null || !svg.isConnected) {
      svg = surface.querySelector("svg");
    }
    if (marks === null || !marks.isConnected) {
      // SAFETY: the renderer's marks layer is an svg <g>.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
      marks = (svg?.querySelector(MARKS_SELECTOR) ?? null);
    }
  };
  const writeTransform = (node, css) => {
    if (node !== null && node.style.transform !== css) {node.style.transform = css;}
  };
  const writePlane = node => {
    if (node === null) {return;}
    writeTransform(node, planeCss);
    // A tilt that moves every frame otherwise drops Chrome to a low-res raster until it settles (bklit's plane, choropleth-chart.tsx:421-423).
    const willChange = planeLayered ? "transform" : "";
    if (node.style.willChange !== willChange) {node.style.willChange = willChange;}
  };
  return {
    get root() { return build().root; },
    get mapLayer() { return build().mapLayer; },
    get markerLayer() { return build().markerLayer; },
    get defs() { return build().defs; },
    attach: (host, next) => {
      surface = next;
      svg = null;
      marks = null;
      host.append(build().root);
      rendererNodes();
    },
    detach: () => {
      built?.root.remove();
      surface = null;
      svg = null;
      marks = null;
    },
    setMap: (t) => {
      mapCss = transformCss(t);
      rendererNodes();
      writeTransform(marks, mapCss);
      writeTransform(built?.mapLayer ?? null, mapCss);
    },
    setPlane: (css, layered) => {
      planeCss = css;
      planeLayered = layered;
      rendererNodes();
      writePlane(svg);
      writePlane(built?.root ?? null);
    },
    afterRender: () => {
      rendererNodes();
      writeTransform(marks, mapCss);
      writePlane(svg);
    },
  };
}
