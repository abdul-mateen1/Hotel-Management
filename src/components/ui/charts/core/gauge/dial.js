// The gauge's drawing on the page: it owns the surface element's content (the controller hands it the element at `attach`; no framework
// writes there), builds the scene (scene.ts) as DOM at the surface's size, rebuilds it when the size or the drawing changes, and runs the
// entrance and the sweep (sweep.ts): the track and overlay fade in, then the fill sweeps from 0, and a new value sweeps on from where it is.
//
// Cost: a frame writes only the parts whose value changed (the notch, tick or dots the sweep is passing, the needle's transform, a path or
// two): bklit writes every notch, tick and dot on every frame of every motion value. Nothing runs at rest; nothing reads layout (the size
// comes from the props or a ResizeObserver).
import { markupToString } from "../markup/node";
import { cssText } from "../style";
import { buildGaugeScene } from "./scene";
import { createSweep } from "./sweep";
import { TRACK_FADE_EASE, TRACK_FADE_MS } from "./transition";

const SVG_NS = "http://www.w3.org/2000/svg";

const toDom = (node, svg, made) => {
  const inSvg = svg || node.tag === "svg";
  const element = inSvg ? document.createElementNS(SVG_NS, node.tag) : document.createElement(node.tag);
  for (const [name, value] of Object.entries(node.attrs)) {
    if (value !== undefined && value !== false) { element.setAttribute(name, value === true ? "" : String(value)); }
  }
  if (node.style !== undefined) { element.setAttribute("style", cssText(node.style)); }
  for (const child of node.children) { appendChild(element, child, inSvg, made); }
  made.set(node, element);
  return element;
};

const appendChild = (parent, child, svg, made) => {
  if (child === null) { return; }
  if (typeof child === "string") { parent.append(child); return; }
  if ("tag" in child) { parent.append(toDom(child, svg, made)); }
};

const sizeOf = input => input.fixed ?? input.nominal;

export function createGaugeDial() {
  let input = null;
  let surface = null;
  /** What is drawn: the scene, its size and the elements its parts write, with the last value written to each. */
  let drawn = null;
  let box = null;
  let stopObserving = null;
  /** When the entrance began (the fade's clock): null before the first attach and once it has played. */
  let enteredAt = null;
  let entered = false;

  const write = (parts, elements, last, fill, value) => {
    for (let i = 0; i < parts.length; i += 1) {
      const part = parts[i];
      const next = part.at(fill, value);
      if (next !== last[i]) {
        last[i] = next;
        const element = elements[i];
        if (part.name.startsWith("--")) { (element).style.setProperty(part.name, next); } else { element.setAttribute(part.name, next); }
      }
    }
  };

  const sweep = createSweep(0, 0, (fill, value) => {
    if (drawn !== null) { write(drawn.scene.parts, drawn.elements, drawn.last, fill, value); }
  });

  const fadeIn = elements => {
    if (enteredAt === null) { return; }
    const elapsed = performance.now() - enteredAt;
    if (elapsed >= TRACK_FADE_MS) {
      enteredAt = null;
      return;
    }
    for (const element of elements) {
      if (typeof element.animate === "function") { element.animate([{ opacity: 0 }, { opacity: 1 }], { delay: -elapsed, duration: TRACK_FADE_MS, easing: TRACK_FADE_EASE, fill: "backwards" }); }
    }
  };

  const draw = (width, height) => {
    if (surface === null || input === null || width <= 0 || height <= 0) { return; }
    const { spec, aria } = input;
    if (drawn !== null && drawn.spec === spec && drawn.width === width && drawn.height === height && drawn.aria.description === aria.description) {
      // A new reading only renames the svg.
      if (drawn.aria.label !== aria.label) { drawn.svg.setAttribute("aria-label", aria.label); }
      drawn.aria = aria;
      return;
    }
    const fill = sweep.fill();
    const value = sweep.value();
    const scene = buildGaugeScene(spec, aria, width, height, fill, value);
    const made = new Map();
    const svg = toDom(scene.svg, true, made);
    const nodes = scene.conic === null ? [svg] : [toDom(scene.conic, false, made), svg];
    surface.replaceChildren(...nodes);
    const elements = scene.parts.map((part) => made.get(part.node));
    drawn = { aria, elements, height, last: scene.parts.map((part) => part.at(fill, value)), scene, spec, svg, width };
    fadeIn(scene.fade.map((node) => made.get(node)));
  };

  const redraw = () => {
    if (input === null) { return; }
    const size = input.fixed ?? box;
    if (size !== null) { draw(size.width, size.height); }
  };

  const observe = el => {
    stopObserving?.();
    stopObserving = null;
    if (typeof ResizeObserver === "undefined") {
      box = { ...sizeOf(input) };
      return;
    }
    // The first delivery comes after layout and before paint: the scene is drawn once, at its real size, before anything shows.
    const observer = new ResizeObserver((entries) => {
      const rect = entries.at(-1)?.contentRect;
      if (rect === undefined) { return; }
      box = { height: rect.height, width: rect.width };
      redraw();
    });
    observer.observe(el);
    stopObserving = () => { observer.disconnect(); };
  };

  return {
    attach(el) {
      surface = el;
      drawn = null;
      if (input === null) { return; }
      if (!entered) {
        entered = true;
        // The entrance: the track fades in now; the fill sweeps from 0 after the enter delay (gauge.tsx useGaugeMotion).
        enteredAt = input.animate ? performance.now() : null;
        sweep.to(input.fill, input.value, { delayMs: input.delayMs, instant: !input.animate, motion: input.motion });
      }
      if (input.fixed === null) {
        // The server's markup (React) is replaced at the real size; until then nothing of a stale size or state shows.
        el.replaceChildren();
        observe(el);
      } else {
        stopObserving?.();
        stopObserving = null;
        redraw();
      }
      sweep.resume();
    },
    detach() {
      sweep.pause();
      stopObserving?.();
      stopObserving = null;
      surface = null;
      drawn = null;
    },
    update(next) {
      const before = input;
      input = next;
      if (surface === null) {
        if (entered) { sweep.to(next.fill, next.value, { delayMs: 0, instant: !next.animate, motion: next.motion }); }
        return;
      }
      if (before !== null && (before.fixed === null) !== (next.fixed === null)) {
        if (next.fixed === null) { observe(surface); } else { stopObserving?.(); stopObserving = null; }
      }
      redraw();
      sweep.to(next.fill, next.value, { delayMs: 0, instant: !next.animate, motion: next.motion });
    },
    prerender(next) {
      const { width, height } = sizeOf(next);
      return markupToString(buildGaugeScene(next.spec, next.aria, width, height, next.fill, next.value).svg);
    },
  };
}
