import { erase } from "../erased-types";
import { writePresence } from "../host-write";
import { FeatureHighlight } from "./highlight";
import { createHoverStore } from "./hover-store";
import { FEATURES_ID, MARKERS_ID } from "./projection";
import { baseTooltipPoint } from "./tooltip-anchor";

export const ZERO_SIZE = { height: 0, width: 0 };

export function createFeatureHover(
  {
    host,
    holder,
    geometry,
    onSize,
    layer,
    highlights,
    onFeature
  }
) {
  let size = ZERO_SIZE;
  const hoverStore = createHoverStore();
  let rendered = null;
  const highlight = new FeatureHighlight(FEATURES_ID, layer);
  return {
    attach: (el) => {
      return () => {
        highlight.hide();
        writePresence(el, "data-bkm-idle", false);
        writePresence(el, "data-hover", false);
        writePresence(el, "data-bkm-marker", false);
        rendered = null;
        hoverStore.set(null, null);
        hoverStore.setMarker(null);
      };
    },
    // Pan/zoom hands the renderer its options again without touching the definition (controller.ts `layout`), which repaints the held focus and re-runs `tooltipAnchor` (as bklit's zoom.applyToPoint);
    // a held feature the zoom carries out of view is cleared like bklit's mouseleave, and the next arrow starts from the first visible stop.
    clearHidden: () => {
      const held = hoverStore.tooltip?.feature;
      if (held === undefined || geometry.visible(held)) {return;}
      rendered?.interaction.setControlledFocus(null);
    },
    focusChange: (point) => {
      // bklit removes the tooltip the instant the pointer leaves a country (no exit); the native exit spring would
      // keep it up for ~270ms, so an idle flag on the host lets CSS drop it at once (no definition/framework work).
      const isFeature = point?.markId === FEATURES_ID;
      const onMarker = point?.markId === MARKERS_ID;
      const el = host();
      writePresence(el, "data-bkm-idle", !(isFeature || onMarker));
      writePresence(el, "data-bkm-marker", onMarker);
      // Presence only: the dim is one group-level rule (fades on enter, snaps on leave; a feature-to-feature move leaves it alone, so
      // only the highlight swaps, like bklit's highlighted path). A marker dims nothing (bklit's marker enter clears the feature hover).
      writePresence(el, "data-hover", isFeature);
      if (!isFeature) {
        highlight.hide();
        if (onMarker) {
          // SAFETY: the markers mark's datum is its marker's tooltip data (definition.ts).
          // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
          hoverStore.setMarker((point.datum.properties).marker);
        } else {
          hoverStore.set(null, null);
          hoverStore.setMarker(null);
        }
        onFeature(null);
        return;
      }
      const scene = rendered?.scene;
      if (scene && highlights()) { highlight.show(erase(scene), point.key); }
      // bklit's tooltipData: the clamped centroid in unzoomed space (consumers apply the zoom transform, as bklit's tooltip does).
      const base = baseTooltipPoint(holder, point.datum) ?? { x: point.x, y: point.y };
      hoverStore.set(point.datumIndex, { feature: point.datum, featureIndex: point.datumIndex, ...base });
      onFeature(point.datumIndex);
    },
    hoverStore,
    interaction: () => rendered?.interaction,
    render: ({ scene, interaction }) => {
      if (!scene || !interaction) {return;}
      rendered = { interaction, scene };
      holder.renderedPoints = scene.points;
      if (highlights()) {highlight.refresh(erase(scene));}
      if (Math.abs(size.width - scene.width) > 0.5 || Math.abs(size.height - scene.height) > 0.5) {
        size = { height: scene.height, width: scene.width };
        onSize(size);
      }
    },
    setHoveredFeatureIndex: (index) => {
      if (index === null || !rendered) {hoverStore.set(index, null); return;}
      const candidate = rendered.scene.points.find((p) => p.markId === FEATURES_ID && p.datumIndex === index);
      if (candidate) {rendered.interaction.setControlledFocus(candidate, { source: "programmatic" });}
    },
  };
}
