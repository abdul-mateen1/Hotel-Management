import { erase } from "../erase";
import { hostPointerMove } from "./host-pointer";

const NAVIGATION_KEYS = /* @__PURE__ */ new Set(["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End"]);

const samePoint = (a, b) => a === b || (a !== null && b !== null && a.key === b.key && a.markId === b.markId && a.datumIndex === b.datumIndex);

/** A keyboard-held focus survives a pointer pass: the last point a navigation key focused is put back through `setControlledFocus` when the pointer pass ends, before the renderer's
 * leave clear (renderer.ts:700-751), so the next arrow continues from it. A resting pointer owns the focus once the keyboard lets go (lead ruling). Gap #42.
 * `getInteraction` is read at event time (the mounted chart's controller). `attach(host)` installs the host listeners and returns their removal; it is re-attachable,
 * the held point outliving a detach. */
export function createKeyboardFocusHold(getInteraction) {
  let held = null;
  let current = null;
  let keyboardInput = false;
  let restoredByUs = false;
  const onFocus = point => {
    current = point;
    if (point !== null && keyboardInput) {
      held = point;
      restoredByUs = false;
    }
  };
  const markKeyboard = () => { keyboardInput = true; };
  // A `setControlledFocus` focus is controller-owned, so the renderer's keyboard blur clear skips it (renderer.ts:738);
  // routing it here records it as keyboard-held, so a blur clears it (or hands it to a resting pointer) like an arrow-held one.
  const setKeyboardFocus = point => {
    held = point;
    current = point;
    restoredByUs = true;
    // TanStack's controller types only 'pointer' | 'programmatic'; the renderer takes any ChartFocusSource (renderer.ts:641).
    getInteraction()?.setControlledFocus(point, erase({ source: "keyboard" }));
  };
  const attach = el => {
    // A pointer move reached the renderer since the hold was last put back, so the renderer counts the focus as pointer-owned.
    let pointerTook = false;
    // The resting pointer (client coordinates; null once it leaves or for touch), whether a key press owns the focus since the last
    // move that resolved a point, and whether the focus is the one a blur handed to the pointer.
    let pointer = null;
    let keyboardOwns = false;
    let handedToPointer = false;
    const restore = () => {
      const point = held;
      if (point === null || (samePoint(current, point) && !pointerTook)) {
        return;
      }
      pointerTook = false;
      restoredByUs = true;
      // TanStack's controller types only 'pointer' | 'programmatic'; the renderer takes any ChartFocusSource (renderer.ts:641).
      // Also hands ownership over (focusOwner 'controlled'), so the renderer's pointer-owned leave clear (renderer.ts:718-728) skips it.
      getInteraction()?.setControlledFocus(point, erase({ source: "keyboard" }));
    };
    const key = event => {
      keyboardInput = NAVIGATION_KEYS.has(event.key);
      keyboardOwns ||= keyboardInput;
    };
    const move = event => {
      keyboardInput = false;
      if (event.pointerType === "touch") {
        return;
      }
      pointer = { x: event.clientX, y: event.clientY };
      handedToPointer = false;
      const interaction = getInteraction();
      if (held === null && !keyboardOwns) {
        return;
      }
      const resolved = interaction ? interaction.resolvePointer(event.clientX, event.clientY) : null;
      if (resolved !== null) {
        keyboardOwns = false;
      }
      if (held === null) {
        return;
      }
      if (interaction && resolved === null) {
        // Nothing under the pointer: the renderer would empty the focus; keep it, and put the held point back if a point had taken over.
        event.stopPropagation();
        restore();
        return;
      }
      pointerTook = true;
    };
    const down = event => {
      keyboardInput = false;
      if (event.pointerType !== "touch") {
        held = null;
        restoredByUs = false;
        pointerTook = false;
      }
    };
    // The renderer clears a pointer-owned focus on the surface's mouseleave (renderer.ts:718-728, bound on the container at :919); pointerleave fires before mouseleave and this host
    // capture listener runs first, so the held point takes over: the clear finds it controller-owned, skips, and no onFocusChange(null) fires.
    const leave = event => {
      const {target} = event;
      if (target === el && !("pointerType" in event && event.pointerType === "touch")) {
        pointer = null;
        if (handedToPointer) {
          handedToPointer = false;
          getInteraction()?.setControlledFocus(null, { source: "pointer" });
        }
      }
      if (held === null || ("pointerType" in event && event.pointerType === "touch") || !(target instanceof Element)) {
        return;
      }
      // `ts-chart-surface` is the core surface class, with no public handle for it (UPSTREAM-GAPS #36, #42).
      if (target === el || target.classList.contains("ts-chart-surface")) {
        restore();
      }
    };
    const enter = event => {
      if (event.pointerType !== "touch") {
        pointer = { x: event.clientX, y: event.clientY };
      }
    };
    const blur = event => {
      if (event.relatedTarget instanceof Node && el.contains(event.relatedTarget)) {
        return;
      }
      const wasHeld = held !== null;
      held = null;
      // Focus left: no later focus change comes from a key, so none is recorded as the held point.
      keyboardInput = false;
      if (restoredByUs) {
        // A controller-set focus is not keyboard-owned, so the renderer's blur clear skips it (renderer.ts:738).
        restoredByUs = false;
        getInteraction()?.setControlledFocus(null, { source: "pointer" });
      }
      if (!(keyboardOwns || wasHeld) || pointer === null) {
        return;
      }
      keyboardOwns = false;
      const interaction = getInteraction();
      const resolved = interaction?.resolvePointer(pointer.x, pointer.y) ?? null;
      if (interaction && resolved !== null) {
        handedToPointer = true;
        interaction.setControlledFocus(resolved, { source: "pointer" });
      }
    };
    el.addEventListener("keydown", key, true);
    el.addEventListener(hostPointerMove(el), move, true);
    el.addEventListener("pointerdown", down, true);
    el.addEventListener("pointerleave", leave, true);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("mouseleave", leave, true);
    el.addEventListener("focusout", blur);
    return () => {
      el.removeEventListener("keydown", key, true);
      el.removeEventListener(hostPointerMove(el), move, true);
      el.removeEventListener("pointerdown", down, true);
      el.removeEventListener("pointerleave", leave, true);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("mouseleave", leave, true);
      el.removeEventListener("focusout", blur);
    };
  };
  const isHeld = () => held !== null;
  return Object.assign(onFocus, { isHeld, markKeyboard, setKeyboardFocus, attach });
}
