import { patternPresetTree } from "../../core/markup/patterns";
import { renderMarkup } from "../../runtime/markup";

/** The `<pattern>` element of a preset, for a render prop that takes a node (`FunnelChart`'s `renderPattern`); nothing for `"none"`. */
const renderPatternPreset = (preset, id, options = {}) => {
  const tile = patternPresetTree(preset, id, options);
  return tile === undefined ? undefined : renderMarkup(tile);
};

export { renderPatternPreset };
