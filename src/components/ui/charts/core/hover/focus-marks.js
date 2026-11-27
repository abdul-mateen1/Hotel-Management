// The focused datum's nodes, marked with an attribute, so a chart's hover dim is a fixed rule (`[data-hover] mark:not([data-bkm-f])`) and a
// focus change restyles only the nodes whose mark changed: the host attribute flips once per hover, not per move. A focus x written on the host
// as an inherited var (the candlestick's and composed bars' `--bkm-hx`) restyled every mark on each move (candlestick: ~240 rects, 10 ms a move
// at 4x CPU). The renderer's reconcile drops attributes it did not write on a redraw, so the owner calls `refresh()` after each render.

/** The attribute on the focused datum's nodes. */
export const FOCUS_MARK = "data-bkm-f";

export function createFocusMarks() {
  let root = null;
  let selector = null;
  let marked = [];
  const apply = () => {
    const next = root !== null && selector !== null ? Array.from(root.querySelectorAll(selector)) : [];
    for (const el of marked) {
      if (!next.includes(el)) {
        el.removeAttribute(FOCUS_MARK);
      }
    }
    for (const el of next) {
      if (!el.hasAttribute(FOCUS_MARK)) {
        el.setAttribute(FOCUS_MARK, "");
      }
    }
    marked = next;
  };
  return {
    set(nextRoot, nextSelector) {
      if (nextRoot === root && nextSelector === selector) {
        return;
      }
      root = nextRoot;
      selector = nextSelector;
      apply();
    },
    refresh() {
      if (selector !== null || marked.length > 0) {
        apply();
      }
    },
  };
}
