// bklit's data change: geometry snaps over the old y domain, then the y domain tweens 500ms ("snap" then "glide"; `settle` ends it). A `deps` change resets;
// a brushed `xWindow` change alone is "window", kept until something else changes. The owner feeds each render's inputs (`update`) and each draw's
// build (`settle`): the cartesian and composed controllers (core/cartesian/controller.ts, core/composed/controller.ts).
import { sameRows } from "../data-updated";

const sameDeps = (a, b) => a.length === b.length && a.every((value, i) => Object.is(value, b[i]));

const sameDomains = (a, b) => Object.keys(a).every((id) => {
  const x = a[id];
  const y = b[id] ?? x;
  return x[0] === y[0] && x[1] === y[1];
});

export function createDataUpdateStep(data, deps, xWindow) {
  let seq = { data, deps, step: undefined, from: undefined, xWindow };
  let applied;
  return {
    update(nextData, nextDeps, nextWindow) {
      if (!sameDeps(seq.deps, nextDeps)) {
        seq = { data: nextData, deps: nextDeps, step: undefined, from: undefined, xWindow: nextWindow };
      } else if (seq.data !== nextData) {
        const changed = !sameRows(seq.data, nextData);
        seq = { data: nextData, deps: nextDeps, step: changed && applied ? "snap" : undefined, from: changed ? applied : undefined, xWindow: nextWindow };
      } else if (!Object.is(seq.xWindow, nextWindow)) {
        seq = { data: nextData, deps: nextDeps, step: "window", from: undefined, xWindow: nextWindow };
      }
      return seq;
    },
    settle(built, step) {
      if (step !== "snap") {
        applied = built.domains.y;
        return false;
      }
      applied = built.targetY;
      if (seq.step !== "snap") {
        return false;
      }
      seq = { ...seq, step: sameDomains(built.domains.y, built.targetY) ? undefined : "glide", from: undefined };
      return true;
    },
  };
}
