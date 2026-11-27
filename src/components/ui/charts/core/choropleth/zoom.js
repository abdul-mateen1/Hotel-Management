export const identityMatrix = () => ({
  scaleX: 1,
  scaleY: 1,
  skewX: 0,
  skewY: 0,
  translateX: 0,
  translateY: 0
});

const toMatrix = t => ({
  scaleX: t.k,
  scaleY: t.k,
  skewX: 0,
  skewY: 0,
  translateX: t.x,
  translateY: t.y
});

export const fromMatrix = m => ({
  k: m.scaleX,
  x: m.translateX,
  y: m.translateY
});

/** A chart's projection holder (focus.ts) at its initial zoom; the definition's first draw builds the projection. Its transform is the
 * composed one (the camera's view after this zoom), kept by the controller. */
export const createProjectionHolder = initial => ({
  projection: undefined,
  transform: fromMatrix(initial)
});

const invertPoint = (t, p) => ({
  x: (p.x - t.x) / t.k,
  y: (p.y - t.y) / t.k
});

// bklit wheel step: 5% per tick.
const WHEEL_IN = 1.05;
const WHEEL_OUT = 0.95;
// A wheel gesture stays active this long after its last tick (d3-zoom/src/zoom.js:68, the engine the migration used before): ticks inside it are always swallowed.
const WHEEL_IDLE_MS = 150;
// bklit pinch (visx defaultPinchDelta): every pinch event steps the scale by 1.1 (spreading, or no change) or 0.9 (closing) about the
// touch midpoint. use-gesture emits the pinch start event, one event per touchmove (two on the second) and one when the gesture ends.
const PINCH_IN = 1.1;
const PINCH_OUT = 0.9;
const PINCH_DOUBLE_MOVE = 2;

const swallow = event => {
  event.preventDefault();
  event.stopImmediatePropagation();
};

/** The gesture layer on `host`, the initial transform applied; `detach` removes every listener and timer (a drag still held included). */
export function attachGeoZoom(host, options) {
  const { min, max, initial, gesture, centre, onWheelZoom, onTransform, onDragging } = options;
  let dragAnchorPending = false;
  let current = fromMatrix(initial);
  let wheelTimer;
  // The wheel gesture's mapper: one box read for every tick of it.
  let wheelLocal = null;
  let releaseDrag = null;
  const commit = (t, smooth, afterApply) => {
    current = t;
    afterApply?.();
    onTransform(t, smooth);
  };
  const clampK = k => Math.max(min, Math.min(max, k));
  const scaleAbout = (t, k, p) => {
    const anchor = invertPoint(t, p);
    return { k, x: p.x - anchor.x * k, y: p.y - anchor.y * k };
  };
  const isControl = target => target instanceof Element && target.closest("button, a, input, select, textarea") !== null;

  // Mouse: wheel zooms about the pointer, a drag pans (touch is handled below, following bklit's use-gesture).
  const onWheel = event => {
    if (isControl(event.target)) {return;}
    const k = clampK(current.k * (event.deltaY > 0 ? WHEEL_OUT : WHEEL_IN));
    if (wheelTimer === undefined && k === current.k) {return;}
    swallow(event);
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => { wheelTimer = undefined; wheelLocal = null; }, WHEEL_IDLE_MS);
    wheelLocal ??= gesture();
    commit(scaleAbout(current, k, wheelLocal(event.clientX, event.clientY)), true, () => { onWheelZoom(event.clientX, event.clientY); });
  };
  const onMouseDown = event => {
    // A mouse event with no view (dispatched, or fired while the document tears down) has no window to track the drag on.
    const view = event.view;
    if (view === null || event.ctrlKey || isControl(event.target)) {return;}
    event.stopImmediatePropagation();
    releaseDrag?.();
    const local = gesture();
    const anchor = invertPoint(current, local(event.clientX, event.clientY));
    let moved = false;
    const onMove = move => {
      swallow(move);
      moved ||= move.clientX !== event.clientX || move.clientY !== event.clientY;
      // bklit's visx/use-gesture drag anchors on the first move event, so that first delta never pans.
      if (dragAnchorPending) {
        dragAnchorPending = false;
        return;
      }
      const p = local(move.clientX, move.clientY);
      commit({ k: current.k, x: p.x - anchor.x * current.k, y: p.y - anchor.y * current.k }, false);
    };
    const onUp = up => {
      release();
      swallow(up);
      if (moved) {
        // The click that ends a drag must not reach the map; the capture guard lasts one task (d3-drag/src/nodrag.js:20).
        view.addEventListener("click", swallow, { capture: true });
        setTimeout(() => { view.removeEventListener("click", swallow, { capture: true }); }, 0);
      }
      onDragging(false);
    };
    const release = () => {
      view.removeEventListener("mousemove", onMove, { capture: true });
      view.removeEventListener("mouseup", onUp, { capture: true });
      view.removeEventListener("dragstart", swallow, { capture: true });
      view.removeEventListener("selectstart", swallow, { capture: true });
      releaseDrag = null;
    };
    releaseDrag = release;
    view.addEventListener("mousemove", onMove, { capture: true });
    view.addEventListener("mouseup", onUp, { capture: true });
    view.addEventListener("dragstart", swallow, { capture: true });
    view.addEventListener("selectstart", swallow, { capture: true });
    onDragging(true);
    dragAnchorPending = true;
  };
  host.addEventListener("wheel", onWheel, { passive: false });
  host.addEventListener("mousedown", onMouseDown);
  // A pinch or one-finger pan maps through the box read when its touches started.
  let touchLocal = null;
  const control = {
    scaleBy: (factor, point = centre()) => { commit(scaleAbout(current, clampK(current.k * factor), point), true); },
    set: (t, silent = false) => {
      if (silent) { current = t; return; }
      commit(t, true);
    },
    translateBy: (dx, dy) => { commit({ k: current.k, x: current.x + current.k * dx, y: current.y + current.k * dy }, true); },
    translateTo: ({ x, y }) => { const c = centre(); commit({ k: current.k, x: c.x - x * current.k, y: c.y - y * current.k }, true); },
  };
  commit(fromMatrix(initial), false);

  // Touch: one finger pans (first move anchors, like the mouse), two fingers pinch in fixed 1.1 / 0.9 steps about their midpoint.
  let panLast = null;
  let pinchStart = 0;
  let pinchMoves = 0;
  let pinchFactor = PINCH_IN;
  const touchPoint = touch => {
    touchLocal ??= gesture();
    return touchLocal(touch.clientX, touch.clientY);
  };
  const spread = touches => {
    // Both touches exist: the handler is entered only with two touches.
    const a = touchPoint(touches[0]);
    const b = touchPoint(touches[1]);
    return { distance: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  };
  let pinchMid = { x: 0, y: 0 };
  const pinchStep = steps => {
    for (let i = 0; i < steps; i += 1) {
      const k = current.k * pinchFactor;
      if (k < min || k > max) {return;}
      control.scaleBy(pinchFactor, pinchMid);
    }
  };
  const pinchTo = (touches, steps) => {
    const { distance, mid } = spread(touches);
    pinchFactor = distance < pinchStart ? PINCH_OUT : PINCH_IN;
    pinchMid = mid;
    pinchStep(steps);
  };
  const onTouchStart = event => {
    if (isControl(event.target)) {return;}
    touchLocal = gesture();
    if (event.touches.length === 1) {
      onDragging(true);
      dragAnchorPending = true;
      panLast = touchPoint(event.touches[0]);
      return;
    }
    if (event.touches.length === 2) {
      panLast = null;
      dragAnchorPending = false;
      onDragging(false);
      pinchStart = spread(event.touches).distance;
      pinchMoves = 0;
      pinchTo(event.touches, 1);
    }
  };
  const onTouchMove = event => {
    if (event.cancelable) {event.preventDefault();}
    if (event.touches.length === 2) {
      pinchMoves += 1;
      pinchTo(event.touches, pinchMoves === PINCH_DOUBLE_MOVE ? 2 : 1);
      return;
    }
    if (event.touches.length === 1 && panLast !== null) {
      const point = touchPoint(event.touches[0]);
      if (dragAnchorPending) {
        dragAnchorPending = false;
      } else {
        // A pan follows the finger: no ease.
        commit({ k: current.k, x: current.x + (point.x - panLast.x), y: current.y + (point.y - panLast.y) }, false);
      }
      panLast = point;
    }
  };
  const onTouchEnd = event => {
    if (event.touches.length < 2 && pinchStart > 0) {
      pinchStart = 0;
      pinchStep(1);
    }
    if (event.touches.length === 0) {touchLocal = null;}
    panLast = null;
    dragAnchorPending = false;
    onDragging(false);
  };
  host.addEventListener("touchstart", onTouchStart, { passive: true });
  host.addEventListener("touchmove", onTouchMove, { passive: false });
  host.addEventListener("touchend", onTouchEnd);
  host.addEventListener("touchcancel", onTouchEnd);
  const detach = () => {
    host.removeEventListener("wheel", onWheel);
    host.removeEventListener("mousedown", onMouseDown);
    clearTimeout(wheelTimer);
    // A drag still held at unmount would leave its window listeners behind; their mouseup would run against a dead chart.
    releaseDrag?.();
    host.removeEventListener("touchstart", onTouchStart);
    host.removeEventListener("touchmove", onTouchMove);
    host.removeEventListener("touchend", onTouchEnd);
    host.removeEventListener("touchcancel", onTouchEnd);
  };
  return { control, detach };
}

/** The `useChoroplethZoom()` facade over the current state; null unless zoom is enabled. */
export const zoomInstance = (
  {
    enabled,
    initial,
    isDragging,
    transform,
    control
  }
) => {
  if (!enabled) {return null;}
  const run = fn => {
    const bound = control();
    if (bound !== null) {fn(bound);}
  };
  const setMatrix = m => { run((c) => { c.set(fromMatrix(m)); }); };
  return {
    applyInverseToPoint: (p) => invertPoint(transform, p),
    applyToPoint: ({ x, y }) => ({ x: x * transform.k + transform.x, y: y * transform.k + transform.y }),
    center: () => { setMatrix(identityMatrix()); },
    clear: () => { setMatrix(identityMatrix()); },
    initialTransformMatrix: initial,
    isDragging,
    reset: () => { setMatrix(initial); },
    scale: ({ scaleX, point }) => { run((c) => { c.scaleBy(scaleX, point); }); },
    setTransformMatrix: setMatrix,
    toString: () => `matrix(${transform.k}, 0, 0, ${transform.k}, ${transform.x}, ${transform.y})`,
    transformMatrix: toMatrix(transform),
    translate: ({ translateX, translateY }) => { run((c) => { c.translateBy(translateX / transform.k, translateY / transform.k); }); },
    translateTo: (p) => { run((c) => { c.translateTo(p); }); },
  };
};
