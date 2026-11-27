// bklit's ChoroplethBackground (choropleth-background.tsx): the cartesian Background's pattern behind the map, in an svg of its own that
// never zooms, pans or tilts (bklit's backdrop svg, choropleth-chart.tsx:391-399), prepended to the chart's host. Its tile is the shared
// pattern preset (markup/patterns.ts), its edge fade the cartesian Background's mask (styles.css `.bkm-bg`), its entrance the same 420 ms
// fade once the chart is ready, and `hideOnFocus` a CSS fade on the host's camera-focus flag.
import { markupToString } from "../markup/node";
import { patternPresetTree } from "../markup/patterns";

const SVG_NS = "http://www.w3.org/2000/svg";
const DEFAULT_FADE = 10;
const MAX_FADE = 45;

const fadeEdge = (on = true, len = DEFAULT_FADE) => (on ? Math.min(MAX_FADE, Math.max(0, len)) : 0);

export function createBackdrop() {
  let root = null;
  let drawn = undefined;
  const remove = () => {
    root?.remove();
    root = null;
    drawn = undefined;
  };
  return {
    draw: (host, props, uid) => {
      if (props === drawn && root?.parentNode === host) {return;}
      remove();
      drawn = props;
      if (props === undefined || props.showFill === false || props.pattern === "none") {return;}
      const { color = "var(--chart-grid)", complement, dotFill, fill, pattern = "diagonal", radius, scale = 1, strokeWidth, tileBackground, opacity = 1 } = props;
      const id = `${uid}-backdrop`;
      const tile = patternPresetTree(pattern, id, { color, complement, dotFill, fill, radius, scale, strokeWidth, tileBackground });
      if (tile === undefined) {return;}
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("class", "bkm-choro-bg");
      if (props.hideOnFocus === true) {svg.setAttribute("data-hide-on-focus", "");}
      const h = fadeEdge(props.fadeHorizontal, props.fadeHorizontalLength);
      const v = fadeEdge(props.fadeVertical, props.fadeVerticalLength);
      svg.innerHTML = `<defs>${markupToString(tile)}</defs><g class="bkm-bg" style="--bkm-bg-h:${h}%;--bkm-bg-v:${v}%"><rect width="100%" height="100%" style="fill:url(#${id});opacity:${opacity}"></rect></g>`;
      host.prepend(svg);
      root = svg;
    },
    remove,
  };
}
