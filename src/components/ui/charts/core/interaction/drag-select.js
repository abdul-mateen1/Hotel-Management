// Main-plot drag range published as host attributes and CSS vars, beside hover focus (bklit use-chart-interaction.ts:176-270).
// UPSTREAM-GAPS #40: brushX owns the whole plot and cannot coexist with hover focus.
import { INTERACTIVE_ATTR } from "../entrance/ready-gate";
import { attachTouchFocus, createInteractionHandle } from "./touch-focus";
import { hostPointerMove } from "./host-pointer";

/** `attach(host)` installs the drag listeners, then the touch focus (two fingers also drag the range), on the chart's host and returns their removal. */
export function createDragSelect(options) {
  const { geom, host, onSelect } = options;
  const { interaction, onRender } = createInteractionHandle();
  let dragStartX = null;
  let swallowClick = false;
  // Press point (client px) whose chrome the first drag move re-shows; null once re-shown or when nothing is pending.
  let reanchor = null;
  const publish = (startX, endX) => {
    host.drag([geom().left + startX, geom().left + endX]);
    onSelect?.({ startX, endX });
  };
  const end = () => {
    host.drag(null);
    onSelect?.(null);
  };
  const attachDrag = el => {
    const plotX = event => {
      // Scene coordinates from the public controller (dom-types.ts:83-87, interactions-and-selections.md:385).
      const scene = interaction.current?.clientToScene(event.clientX, event.clientY);
      if (!scene) {
        return null;
      }
      const g = geom();
      const x = scene.x - g.left;
      const y = scene.y - g.top;
      return x >= 0 && x <= g.innerWidth && y >= 0 && y <= g.innerHeight ? x : null;
    };
    // A mousedown would focus the chart surface, whose focus handler lands the keyboard focus on the first point.
    const mouseDown = event => {
      if (event.button === 0 && dragStartX !== null) {
        event.preventDefault();
      }
    };
    el.addEventListener("mousedown", mouseDown, true);
    const down = event => {
      swallowClick = false;
      const x = event.button === 0 && event.pointerType !== "touch" && el.hasAttribute(INTERACTIVE_ATTR) ? plotX(event) : null;
      if (x !== null) {
        dragStartX = x;
        swallowClick = true;
        end();
        // bklit handleMouseDown clears the tooltip at once; the renderer's own pointerdown must not re-focus the hover under the
        // pointer, so the press hides the chrome (`data-bkm-press`, instant like clearTooltip) and nulls the native focus.
        host.press(true);
        interaction.current?.setControlledFocus(null, { source: "pointer" });
        reanchor = { x: event.clientX, y: event.clientY };
        event.stopPropagation();
      }
    };
    const move = event => {
      const anchor = dragStartX;
      if (event.pointerType === "touch" || anchor === null) {
        return;
      }
      event.stopPropagation();
      const x = plotX(event);
      if (x === null) {
        return;
      }
      const pending = reanchor;
      if (pending) {
        // The first selection update re-anchors the hover at the last hovered x (the press point): a fresh native show, so the
        // tooltip fades and springs in like bklit's remounted TooltipBox.
        reanchor = null;
        interaction.current?.setControlledFocus(interaction.current.resolvePointer(pending.x, pending.y), { source: "pointer" });
      }
      publish(Math.min(anchor, x), Math.max(anchor, x));
    };
    const stop = () => {
      dragStartX = null;
      reanchor = null;
      end();
    };
    // The click that ends a press must not re-focus the chart at the pointer: bklit keeps the tooltip at the press-start x until
    // the next move, drag or not (a press without a move included), so the renderer never sees it.
    const click = event => {
      if (swallowClick) {
        swallowClick = false;
        event.stopPropagation();
      }
    };
    el.addEventListener("click", click, true);
    el.addEventListener("pointerdown", down, true);
    el.addEventListener(hostPointerMove(el), move, true);
    // bklit handleMouseLeave clears the tooltip and ends the drag (use-chart-interaction.ts:198-205). The renderer never saw this
    // press's moves (swallowed above), so it has no pointer to leave: a leave during a press clears the native focus itself.
    const leave = () => {
      if (dragStartX !== null) {
        interaction.current?.setControlledFocus(null, { source: "pointer" });
      }
      stop();
    };
    el.addEventListener("pointerleave", leave);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      el.removeEventListener("click", click, true);
      el.removeEventListener("mousedown", mouseDown, true);
      el.removeEventListener("pointerdown", down, true);
      el.removeEventListener(hostPointerMove(el), move, true);
      el.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  };
  // bklit use-chart-interaction touch handling (touch-focus.ts); two fingers also drag the range.
  const onFingers = clientXs => {
    const scenes = clientXs?.map((clientX) => interaction.current?.clientToScene(clientX, 0)?.x);
    const known = scenes?.filter(x => x !== undefined);
    if (!scenes || !known || known.length !== scenes.length) {
      end();
      host.press(true);
      return;
    }
    const xs = known.map((x) => x - geom().left);
    host.press(true);
    publish(Math.min(...xs), Math.max(...xs));
  };
  const attach = el => {
    const detachDrag = attachDrag(el);
    const detachTouch = attachTouchFocus(el, () => interaction.current, onFingers);
    return () => {
      detachDrag();
      detachTouch();
    };
  };
  const clear = () => {
    dragStartX = null;
    reanchor = null;
    end();
  };
  return { attach, clear, interaction, onRender };
}
