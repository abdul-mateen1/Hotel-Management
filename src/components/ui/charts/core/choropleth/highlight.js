// bklit's hovered-country highlight (the focused feature's own path at opacity 1 over the dimmed features group) as a path in the stage's
// map layer (stage.ts), over the renderer's svg. A native focus-guide mark re-serialized and reparsed the whole guide layer on every focus
// change, country path included (UPSTREAM-GAPS #66); here a focus change writes one `d` and a few paint properties. The dim itself is a CSS
// rule on the features group (styles.css).
const SVG_NS = "http://www.w3.org/2000/svg";

const indexes = /* @__PURE__ */ new WeakMap();

const nodeIndex = (scene, prefix) => {
  let index = indexes.get(scene);
  if (index) {return index;}
  index = new Map();
  const walk = nodes => {
    for (const node of nodes) {
      const children = node.kind === "group" ? node.children : undefined;
      if (children) {
        walk(children);
      }
      if (!children && node.key.startsWith(prefix) && node.path !== undefined) {
        index.set(node.key, node);
      }
    }
  };
  walk(scene.nodes);
  indexes.set(scene, index);
  return index;
};

/** The highlight path of one choropleth host: `show` on a focused feature, `hide` off one, `refresh` after each render (a resize moves the path). */
export class FeatureHighlight {
  node = null;
  key = null;

  // Fields assigned by hand, not parameter properties: a project's `erasableSyntaxOnly` (Vite's template) refuses those.
  constructor(markId, layer) {
    this.markId = markId;
    this.layer = layer;
  }

  path() {
    if (this.node) {return this.node;}
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("class", "bkm-choro-hl-path");
    path.style.display = "none";
    this.layer().append(path);
    this.node = path;
    return path;
  }

  show(scene, key) {
    this.key = key;
    this.write(scene);
  }

  hide() {
    this.key = null;
    if (this.node) {this.node.style.display = "none";}
  }

  refresh(scene) {
    if (this.key !== null) {
      this.write(scene);
    }
  }

  write(scene) {
    const node = this.key === null ? undefined : nodeIndex(scene, `${this.markId}:`).get(this.key);
    const path = this.path();
    if (!node?.path) {
      path.style.display = "none";
      return;
    }
    path.setAttribute("d", node.path);
    const style = node.style ?? {};
    // style, not attributes: presentation attributes do not resolve var().
    path.style.fill = String(style.fill ?? "none");
    path.style.stroke = String(style.stroke ?? "none");
    path.style.strokeWidth = String(style.strokeWidth ?? 1);
    path.style.strokeLinejoin = "round";
    path.style.display = "";
  }
}
