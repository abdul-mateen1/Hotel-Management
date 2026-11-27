import {
  clearAttribute,
  raiseAttribute,
  readHoverIndex,
  writeAttribute,
  writeHoverIndex,
  writeVar,
} from "../host-write";
import { createHoverSource } from "../polar/hover";
import { radarAreaColor } from "./area";
import { isAreaPoint, LABEL_MARK_ID } from "./definition";
import { MAX_SERIES } from "./hover-css";
import { springRadarHover } from "./hover-springs";

const GLOW_ATTR = "data-bkm-glow";
/** The metric index of the axis label under the pointer (interactive labels brighten it, hover-css.ts). */
const LABEL_ATTR = "data-bkm-label";

export const createRadarHover = () => {
  const source = createHoverSource();
  let props = { areas: [], data: [] };
  let scene = null;
  // The series the renderer last reported (or a controlled index last pushed to it): nothing at first.
  let lastReported = null;
  // The mirrored host (from `mirror`), where the label under the pointer is written.
  let mirrored = null;
  let lastLabel = null;
  const writeLabel = label => {
    if (label === lastLabel) { return; }
    lastLabel = label;
    const el = mirrored?.() ?? null;
    if (el === null) { return; }
    if (label === null) { clearAttribute(el, LABEL_ATTR); } else { writeAttribute(el, LABEL_ATTR, String(label)); }
  };
  const focusSeries = index => {
    if (!scene) { return; }
    const point = index === null ? null : scene.scene.points.find((p) => isAreaPoint(p) && p.datum.series === index) ?? null;
    scene.interaction.setControlledFocus(point, { source: "pointer" });
  };
  return {
    source,
    update: (next) => { props = next; },
    onRender: (context) => { scene = context; },
    interaction: () => scene?.interaction,
    focusChange: (point) => {
      writeLabel(point?.markId === LABEL_MARK_ID ? point.datumIndex : null);
      const next = point && isAreaPoint(point) ? point.datum.series : null;
      if (lastReported === next) { return; }
      lastReported = next;
      if (props.hoveredIndex === undefined) { source.setHovered(next); }
      props.onHoverChange?.(next);
    },
    mirror: (host) => {
      mirrored = host;
      const apply = () => {
        const el = host();
        if (!el) { return; }
        const raw = source.getHovered();
        const index = raw === null || raw >= MAX_SERIES ? null : raw;
        const previous = readHoverIndex(el);
        writeHoverIndex(el, index);
        springRadarHover(el, previous, index);
        if (index === null) {
          clearAttribute(el, GLOW_ATTR);
          return;
        }
        const area = props.areas.find((a) => a.index === index);
        // Host glow attribute (UPSTREAM-GAPS #31: a mark `states` glow would repaint the scene on hover).
        // bklit #294: off unless the RadarArea asks for it.
        if (area?.showGlow === true) { raiseAttribute(el, GLOW_ATTR); } else { clearAttribute(el, GLOW_ATTR); }
        if (area !== undefined) { writeVar(el, "--bkm-radar-glow", radarAreaColor(area, props.data)); }
      };
      apply();
      const off = source.subscribe(apply);
      return () => {
        off();
        if (mirrored === host) { mirrored = null; }
        lastLabel = null;
      };
    },
    control: (hoveredIndex) => {
      if (hoveredIndex !== undefined) { source.setHovered(hoveredIndex); }
    },
    focusControlled: (hoveredIndex) => {
      if (hoveredIndex === undefined || lastReported === hoveredIndex) { return; }
      lastReported = hoveredIndex;
      focusSeries(hoveredIndex);
    },
    setHoveredIndex: focusSeries,
  };
};
