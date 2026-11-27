// React's side of the pie, ring and radar hover (core/polar/hover.ts): the source's subscriptions, plus the child classifier. The chart's
// hover and its host mirror live in the controllers (core/pie/controller.ts, core/ring/controller.ts).
import { Children, isValidElement, useEffect, useState, useSyncExternalStore } from "react";

const useHoverIndex = source => useSyncExternalStore(source.subscribe, source.getHovered, source.getHovered);

/** Hover index committed on React's default lane (a scheduler task after the pointer event, as bklit's setState), so a consumer's heavy commit stays out of the pointer task. */
const useScheduledHoverIndex = source => {
  const [index, setIndex] = useState(source.getHovered);
  useEffect(() => {
    const sync = () => { setIndex(source.getHovered()); };
    sync();
    return source.subscribe(sync);
  }, [source]);
  return index;
};

/** Splits children into the center overlay, SVG resource defs and config carriers (Slice/Ring). */
const classifyPolarChildren = (children, options) => {
  const centerChildren = [];
  const defsChildren = [];
  const configs = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) { return; }
    if (options.isCenter(child)) {
      centerChildren.push(child);
    } else if (options.isDefs?.(child) === true) {
      defsChildren.push(child);
    } else {
      const config = options.configOf?.(child);
      if (config !== undefined) { configs.push(config); }
    }
  });
  return { centerChildren, configs, defsChildren };
};

export { classifyPolarChildren, useHoverIndex, useScheduledHoverIndex };
