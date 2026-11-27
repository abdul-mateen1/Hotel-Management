import { erase } from "../erase";
import { isNumber } from "../guards";

// 2-D grid steps (UPSTREAM-GAPS #34): ArrowLeft/Right move one week column on the same weekday, ArrowUp/Down one day in the column.
const GRID_STEPS = /* @__PURE__ */ new Map([
  ["ArrowDown", [0, 1]], ["ArrowLeft", [-1, 0]], ["ArrowRight", [1, 0]], ["ArrowUp", [0, -1]],
]);

/** Next focusable cell from `from` along `step`, skipping ghost/missing bins; the current cell when the edge is reached (clamp). */
const gridTarget = (points, from, step, columnCount, rowCount) => {
  let column = from.column + step[0];
  let row = from.row + step[1];
  while (column >= 0 && column < columnCount && row >= 0 && row < rowCount) {
    const point = points.get(`${column}-${row}`);
    if (point !== undefined) {return point;}
    column += step[0];
    row += step[1];
  }
  return points.get(`${from.column}-${from.row}`);
};

const partialDatum = point => erase(point.datum);

/** Focusable cell points of a scene by grid position (the `heatmap-cells-*` level groups; decorative and loading marks excluded). */
const cellPointsByGrid = points => {
  const byGrid = new Map();
  for (const point of points) {
    // A point's datum is a CellDatum, partial while a cell is still being created.
    const datum = partialDatum(point);
    if (point.markId.startsWith("heatmap-cells-") && isNumber(datum?.column) && isNumber(datum.row)) {
      byGrid.set(`${datum.column}-${datum.row}`, point);
    }
  }
  return byGrid;
};

const NO_HOLD = /* @__PURE__ */ Object.assign(() => undefined, {
  isHeld: () => false,
  markKeyboard: () => undefined,
  setKeyboardFocus: () => undefined,
});

export function createHeatmapGridFocus(
  {
    capture,
    interaction
  }
) {
  let scene = null;
  // Grid arrows run through the public controller: the scene's points come from `onRender`, the current cell from
  // `onFocusChange` (pointer or keyboard, so hover→arrow continues from the hovered cell).
  let focused = null;
  let grid = { byGrid: new Map(), points: null };
  let gridFocus = false;
  let current = null;
  const hold = () => current?.hold ?? NO_HOLD;
  return {
    latest(input) {
      current = input;
    },
    getScene: () => scene,
    onRender(context) {
      capture(context);
      ({ scene } = context);
    },
    focusChange(point) {
      hold()(erase(point));
      focused = point;
      const pass = current;
      if (pass === null || !pass.interactive) {return;}
      const { coordinator } = pass;
      if (point === null) {
        coordinator.setHoveredCell(null);
        coordinator.setTooltipData(null);
        return;
      }
      const { datum } = point;
      coordinator.setHoveredLegendLevel(null);
      coordinator.setHoveredCell({ column: datum.column, row: datum.row });
      coordinator.setTooltipData({ column: datum.column, count: datum.count, date: datum.date, row: datum.row, x: point.x, y: point.y });
    },
    // Capture phase on the host (an ancestor of the renderer's container): a grid arrow is handled here and stopped, so the
    // renderer's 1-D keydown step never runs, nor the keyboard hold's own capture listener on the host (React handled it from its root's
    // capture listener, above the host, hence `markKeyboard`). Tab-in, Home/End and Enter keep the native `focus.navigation` path.
    keyDown(event) {
      const step = GRID_STEPS.get(event.key);
      const pass = current;
      const from = focused;
      const controller = interaction();
      const shown = scene;
      const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
      const blocked = modified || pass === null || !pass.interactive || step === undefined;
      const missing = from === null || controller === null || shown === null;
      if (blocked || missing) {return;}
      if (grid.points !== shown.points) {grid = { byGrid: cellPointsByGrid(shown.points), points: shown.points };}
      const target = gridTarget(grid.byGrid, from.datum, step, pass.columnCount, pass.rowCount);
      if (target === undefined) {return;}
      event.preventDefault();
      event.stopImmediatePropagation();
      gridFocus = true;
      hold().markKeyboard();
      controller.setControlledFocus(erase(target));
    },
    // Controlled focus is not keyboard-owned, so the renderer's focusout clear skips it: blur clears it here.
    blur(event) {
      const host = event.currentTarget;
      if (!gridFocus || (event.relatedTarget instanceof Node && host instanceof Node && host.contains(event.relatedTarget))) {return;}
      gridFocus = false;
      interaction()?.setControlledFocus(null);
    },
    release() {
      gridFocus = false;
    },
    // bklit's legend enter clears the hovered cell and its tooltip (heatmap-legend.tsx handleLegendEnter). The cell is the renderer's focus (keyboard-held included), so a published
    // legend level releases it via the public controller and `focusChange(null)` clears highlight and tooltip. Only the legend publishes a non-null level.
    watchLegend: (coordinator) => coordinator.subscribe(() => {
      if (focused !== null && coordinator.getHoveredLegendLevel() !== null) {interaction()?.setControlledFocus(null);}
    }),
  };
}
