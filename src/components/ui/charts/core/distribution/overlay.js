const SVG_NS = "http://www.w3.org/2000/svg";
const DOT_RADIUS = 5;

export function createOverlay() {
  let svg = null;
  let rule = null;
  const dots = [];
  let current = null;
  let plot = null;
  let shown = null;

  const dotAt = index => {
    if (svg === null) {
      return null;
    }
    while (dots.length <= index) {
      const dot = svg.ownerDocument.createElementNS(SVG_NS, "circle");
      dot.setAttribute("r", String(DOT_RADIUS));
      dot.setAttribute("class", "bkm-d-ov-dot");
      svg.append(dot);
      dots.push(dot);
    }
    return dots[index] ?? null;
  };

  const paint = () => {
    if (svg === null) {
      return;
    }
    const point = shown;
    if (point === null || current === null || plot === null) {
      svg.removeAttribute("data-on");
      return;
    }
    svg.setAttribute("data-on", "");
    if (rule !== null) {
      rule.style.display = current.crosshair ? "" : "none";
      const x = String(Math.round(point.x) + 0.5);
      rule.setAttribute("x1", x);
      rule.setAttribute("x2", x);
      rule.setAttribute("y1", String(plot.y));
      rule.setAttribute("y2", String(plot.y + plot.height));
    }
    const at = current.dots(point);
    for (const [index, spot] of at.entries()) {
      const dot = dotAt(index);
      if (dot !== null) {
        dot.style.display = "";
        dot.setAttribute("cx", String(spot.x));
        dot.setAttribute("cy", String(spot.y));
        dot.setAttribute("fill", spot.color);
        dot.setAttribute("r", String(spot.radius ?? DOT_RADIUS));
      }
    }
    for (const dot of dots.slice(at.length)) {
      dot.style.display = "none";
    }
  };

  return {
    root(doc) {
      if (svg === null) {
        svg = doc.createElementNS(SVG_NS, "svg");
        svg.setAttribute("class", "bkm-d-ov");
        svg.setAttribute("aria-hidden", "true");
        rule = doc.createElementNS(SVG_NS, "line");
        rule.setAttribute("class", "bkm-d-ov-rule");
        svg.append(rule);
      }
      return svg;
    },
    model(next) {
      current = next;
      paint();
    },
    drawn(chart) {
      plot = chart;
      paint();
    },
    show(point) {
      shown = point;
      paint();
    },
    remove() {
      svg?.remove();
      shown = null;
    },
  };
}
