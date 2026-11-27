// The owned clipPath the hover highlight paths are clipped by; band-spring.ts moves its rect per frame (no host var, so no restyle).
// Measured on composed (interleaved prod A/B): the glide costs about 1.3 ms per move, all of it painting the clipped highlight paths each frame (hiding them removes it; a WAAPI geometry spring,
// a tighter clip rect and will-change on the paths all measured as noise). The highlights are renderer-owned marks, so they cannot be moved to a composited layer.
import { el } from "./node";
import { HIDDEN_DEFS_STYLE } from "./resources";

/** The `data-bkm-band` key of a span (core/hover/host-sync.ts springs each): `""` for one row either side. */
const spanKey = span => (span <= 1 ? "" : `s${span}`);

/** The clip (or, with soft ends, mask) id of a band; the default band keeps the base id. */
export const bandClipId = (id, span, fade) => (span <= 1 && fade <= 0 ? id : `${id}-s${span}f${Math.round(fade * 100)}`);

const bandRect = (span, attrs = {}) => el("rect", { "data-bkm-band": spanKey(span), height: 20000, width: 0, x: 0, y: -10000, ...attrs });

/** A soft-ended band (bklit highlight-segment.tsx `fadeLength`): a mask whose rect fades in and out over `fade`% of its width each side. */
const softBand = (
  id,
  {
    span,
    fade
  }
) => {
  const maskId = bandClipId(id, span, fade);
  const gradientId = `${maskId}-g`;
  const stop = (offset, opacity) => el("stop", { offset, "stop-color": "#fff", "stop-opacity": opacity });
  return [
    el("linearGradient", { id: gradientId, x1: 0, x2: 1, y1: 0, y2: 0 }, [stop(0, 0), stop(fade / 100, 1), stop(1 - fade / 100, 1), stop(1, 0)]),
    el("mask", { height: 40000, id: maskId, maskUnits: "userSpaceOnUse", width: 40000, x: -20000, y: -20000 }, [bandRect(span, { fill: `url(#${gradientId})` })]),
  ];
};

/** The band clip's hidden host, `id` its clipPath's; each wider or soft-ended highlight band (`bands`) adds its own clipPath or mask. */
export const highlightBandClip = (id, bands = []) => el(
  "svg",
  { "aria-hidden": "true", focusable: "false", height: 0, width: 0 },
  [
    el("defs", {}, [
      el("clipPath", { clipPathUnits: "userSpaceOnUse", id }, [bandRect(1)]),
      ...bands.flatMap((band) =>
        band.fade > 0 ? softBand(id, band) : band.span > 1 ? [el("clipPath", { clipPathUnits: "userSpaceOnUse", id: bandClipId(id, band.span, 0) }, [bandRect(band.span)])] : [],
      ),
    ]),
  ],
  { style: HIDDEN_DEFS_STYLE, styleBefore: "width" },
);

/** The distinct non-default bands of a chart's highlights. */
export const highlightBands = highlights => {
  const seen = new Map();
  for (const { span = 1, fade = 0 } of highlights) {
    if (span > 1 || fade > 0) {
      seen.set(`${span}:${fade}`, { span, fade });
    }
  }
  return [...seen.values()];
};
