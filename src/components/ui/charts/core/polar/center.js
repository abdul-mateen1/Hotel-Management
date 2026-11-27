// The centre stat of PieCenter, RingCenter and PieCenterShell: bklit's NumberFlow overlay, the hovered datum's value and label (or the total) in
// a box sized to the inner radius, typeset by the shared `.ts-bkm-center-stat*` rules in styles.css. Each framework renders it from these
// (React: react/kit/polar/center-shell.tsx); a reader's `children` render function takes over the hovered content.
import { writable } from "../store";
import { px } from "../style";

export const defaultCenterStatFormat = { maximumFractionDigits: 0, notation: "standard" };

/** The stat's classes: the container's (always set, a reader's `className` after it) and the value's and label's defaults. */
export const CENTER_STAT_CLASS = {
  container: "ts-bkm-center-stat",
  label: "ts-bkm-center-stat-label",
  value: "ts-bkm-center-stat-value"
};

/** Inset subtracted from the inner diameter so the stat box clears the arc edge. */
const CENTER_STAT_BOX_INSET_PX = 16;

/** What the centre shows: the hovered datum's value and label, else the total over `defaultLabel`, in a box of the inner diameter less the inset. */
export const polarCenterStat = (
  {
    hoveredData,
    totalValue,
    innerRadius,
    defaultLabel
  }
) => ({
  centerSize: innerRadius * 2 - CENTER_STAT_BOX_INSET_PX,
  label: hoveredData ? hoveredData.label : defaultLabel,
  value: hoveredData ? hoveredData.value : totalValue
});

/** A reader's render child's argument, or null where the default stat shows: the hovered datum's value and label, and at rest `restData`'s
 * (the total under `defaultLabel`, `isHovered` false) when the centre renders its child at rest too. bklit's PieCenter does (#264: its
 * render child is always called, `data` falling back to `{ label: defaultLabel, value: totalValue }`); its RingCenter calls it on hover only. */
export const centerRenderArgs = (stat, hoveredData, restData) => {
  if (hoveredData !== undefined) { return { data: hoveredData, isHovered: true, label: stat.label, value: stat.value }; }
  return restData === undefined ? null : { data: restData, isHovered: false, label: stat.label, value: stat.value };
};

/** The stat's box: a centred flex box `centerSize` px square. The default stat stacks value over label; a reader's content (`custom`) lays out in a row. */
export const centerStatBox = (centerSize, custom) => {
  const box = { "align-items": "center", display: "flex", height: px(centerSize), "justify-content": "center", width: px(centerSize) };
  return custom ? box : { ...box, "flex-direction": "column", "text-align": "center" };
};

export const createFlowIntro = intro => {
  const done = writable(!intro);
  return { get: done.get, start: () => { done.set(true); }, subscribe: done.subscribe };
};

/** The value NumberFlow shows: 0 until the intro is done. */
export const flowValue = (value, introDone) => (introDone ? value : 0);

// --- The number's cadence ----------------------------------------------------------------------------------------------------------
// Each value NumberFlow is given starts a roll, and a roll is most of a pie's or ring's hover cost (its digits' layout reads and spans,
// then a restyle of its shadow tree every frame). A sweep across the slices would start one per slice crossed, so the number takes
// the hover's changes at a pace: one that comes after the number has been still shows at once (hovering slice by slice rolls exactly as
// before), and ones that come in quick succession wait for the hover to rest, then the number rolls once, to the latest. The label beside
// it, the slices and their dims follow the hover as they always did. Each framework's centre gives its NumberFlow a `CenterNumber` of its
// own (React: react/kit/polar/center-shell.tsx; vue/centre/center-shell.ts, svelte/centre/CenterNumber.svelte, solid/centre/center-shell.tsx).

/** A hover change this long after the number last changed shows at once. */
export const CENTER_NUMBER_STILL_MS = 150;
/** Sooner than that (a sweep), the number holds until the hover has rested this long, then shows the latest value. */
export const CENTER_NUMBER_REST_MS = 80;

const PAGE_CLOCK = {
  after: (ms, run) => {
    const timer = setTimeout(run, ms);
    return () => { clearTimeout(timer); };
  },
  now: () => performance.now(),
};

/** A centre number starting on `value` under `label`, made where its NumberFlow mounts (a stat that comes back starts on its value). */
export const createCenterNumber = (value, label, clock = PAGE_CLOCK) => {
  const shown = writable(value);
  let latest = value;
  let latestLabel = label;
  let shownAt = Number.NEGATIVE_INFINITY;
  let release = null;
  const show = next => {
    if (Object.is(next, shown.get())) { return; }
    shownAt = clock.now();
    shown.set(next);
  };
  const hold = () => {
    release?.();
    release = clock.after(CENTER_NUMBER_REST_MS, () => {
      release = null;
      show(latest);
    });
  };
  return {
    cancel: () => {
      release?.();
      release = null;
    },
    get: shown.get,
    set: (next, nextLabel) => {
      const hoverChange = nextLabel !== latestLabel;
      latest = next;
      latestLabel = nextLabel;
      if (release !== null) {
        // A sweep: it hasn't rested while the hover moves on.
        if (hoverChange) { hold(); }
        return;
      }
      if (Object.is(next, shown.get())) { return; }
      if (!hoverChange || clock.now() - shownAt >= CENTER_NUMBER_STILL_MS) {
        show(next);
        return;
      }
      hold();
    },
    subscribe: shown.subscribe,
  };
};
