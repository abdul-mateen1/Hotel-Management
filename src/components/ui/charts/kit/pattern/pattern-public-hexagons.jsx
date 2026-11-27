import { hexagonsPattern } from "../../core/markup/patterns";
import { renderMarkup } from "../../runtime/markup";

/** A pattern tile with a hexagonal grid. Render it as a child of a chart and point a fill at its `id`. */
const PatternHexagons = /* @__PURE__ */ Object.assign(function PatternHexagons(props) {
  return renderMarkup(hexagonsPattern(props));
}, { displayName: "PatternHexagons" });

export { PatternHexagons };
