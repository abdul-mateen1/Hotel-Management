// The reveal gate: bklit's `isLoaded` flips when chartPhase becomes "revealing" (use-chart-phase-orchestrator.ts:155-170), at once when
// animationDuration <= 0 (:158-162), else after setTimeout (:164-169). `data-bkm-ready` mirrors it on the host, and the looks that wait for
// the entrance to land key on it (the background fade, the terminal marker, the line backdrop).
// bklit also holds the pointer until then (`canInteract = isLoaded`), which reads as a dead chart for the whole entrance: here the chart
// takes the pointer as soon as its data is on screen. The gate raises `data-bkm-interactive` when a run starts (the reveal's first frame) and the
// interaction keys on that (`interactiveGateCss`, the touch and drag handlers), so hover works during the entrance. The family controllers drive it.
import { clearAttribute, raiseAttribute } from "../host-write";
import { writable } from "../store";
import { alignEntranceStart } from "./entrance-origin";

const READY_ATTR = "data-bkm-ready";
/** The chart takes the pointer: raised when the data starts to show (a gate run starts), dropped when the gate is disposed. */
export const INTERACTIVE_ATTR = "data-bkm-interactive";

/** Entrances that start at the reveal timer's flip (bklit isLoaded): the background fade, the terminal marker's opacity (WAAPI) and scale (JS: its last write lands ~5 ms after the WAAPI end, measured on projection, so no extra frame step). */
const READY_ORIGINS = {
  "bkm-bg-in": "frame",
  "bkm-terminal-fade": "frame",
  "bkm-terminal-grow": "frame"
};

/** The gate over `host` (read when a run starts). */
export function createReadyGate(host) {
  const store = writable(false);
  let timer;
  let armed = false;
  const start = (
    {
      duration,
      land,
      onReady
    }
  ) => {
    const el = host();
    clearTimeout(timer);
    // The data is on screen from here: hover lands on the final positions while the entrance plays.
    raiseAttribute(el, INTERACTIVE_ATTR);
    clearAttribute(el, READY_ATTR);
    store.set(false);
    land?.(false);
    const flip = () => {
      if (land) {
        land(true);
      } else {
        raiseAttribute(el, READY_ATTR);
      }
      store.set(true);
      onReady?.();
    };
    if (duration <= 0) {
      flip();
      return;
    }
    // Reproduces bklit's reveal timer, setTimeout(animationDuration): use-chart-phase-orchestrator.ts:164-169.
    timer = setTimeout(() => {
      flip();
      // The Background fade (background.tsx:119-125,208) and the terminal marker start with isLoaded, the same moment.
      if (el && !land) { alignEntranceStart(el, READY_ORIGINS); }
    }, duration);
  };
  return {
    store,
    arm(run) {
      armed = true;
      start(run);
    },
    restart(run) {
      if (armed) { start(run); }
    },
    reflect(ready) {
      if (ready) { raiseAttribute(host(), READY_ATTR); } else { clearAttribute(host(), READY_ATTR); }
    },
    dispose() {
      clearTimeout(timer);
      clearAttribute(host(), INTERACTIVE_ATTR);
      clearAttribute(host(), READY_ATTR);
      store.set(false);
    },
  };
}
