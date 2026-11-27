// Whether the running code is inside a discrete event's task (a click, a key, a focus change…), decided as React decides an update's
// priority: from `window.event`'s type (react-dom 19 `resolveUpdatePriority` / `getEventPriority`). React commits an update made there on
// its sync lane and flushes that commit's passive effects at the end of the same task (react-dom 19 `commitRoot`: `pendingEffectsLanes &
// SyncLane`), not after the next paint. A port driving a controller in "self" mode (passive work after the next paint, lifecycle/after-paint.ts)
// asks this after an update to run that work at once in the same case: a parent's state changed in the same task (a controlled prop it
// echoes back) then lands as it does under React. A port's flush is a microtask the event's listeners queued, which still sees the event:
// the browser runs the microtask checkpoint before it restores `window.event`.

/** react-dom 19's `DiscreteEventPriority` events. */
const DISCRETE_EVENTS = /* @__PURE__ */ new Set([
  "beforetoggle",
  "cancel",
  "click",
  "close",
  "contextmenu",
  "copy",
  "cut",
  "auxclick",
  "dblclick",
  "dragend",
  "dragstart",
  "drop",
  "focusin",
  "focusout",
  "input",
  "invalid",
  "keydown",
  "keypress",
  "keyup",
  "mousedown",
  "mouseup",
  "paste",
  "pause",
  "play",
  "pointercancel",
  "pointerdown",
  "pointerup",
  "ratechange",
  "reset",
  "seeked",
  "submit",
  "toggle",
  "touchcancel",
  "touchend",
  "touchstart",
  "volumechange",
  "change",
  "selectionchange",
  "textInput",
  "compositionstart",
  "compositionend",
  "compositionupdate",
  "beforeblur",
  "afterblur",
  "beforeinput",
  "blur",
  "fullscreenchange",
  "fullscreenerror",
  "focus",
  "hashchange",
  "popstate",
  "select",
  "selectstart",
]);

/** True while a discrete event is being dispatched (its listeners and the microtasks they queued); false on the server and outside events. */
export const inDiscreteEvent = () => {
  if (typeof window === "undefined") {
    return false;
  }
  // `window.event` is what React reads for this (react-dom 19 `resolveUpdatePriority`); it is undefined outside a dispatch.
  const { event } = window;
  return event !== undefined && DISCRETE_EVENTS.has(event.type);
};
