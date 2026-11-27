// LineSparkline, AreaSparkline and BarSparkline on React (bklit-ui charts/sparkline.tsx): each renders one empty element, its size, and
// hands it to the sparkline controller (core/sparkline/controller.ts), which draws the svg into it and owns its hover, motion and resizes:
// a hovered or animating sparkline never re-renders. `update` after every commit (layout), `attach` / `detach` at mount (layout), so the
// first draw, the enter and a fixed-width sparkline's paths are there before the first paint. `memo`: a parent's render with the same props
// skips it. On the server a fixed-width sparkline writes its svg at rest (the controller's `prerender`, as bklit-ui renders one with a
// `width`) and its host's role and label; the hydrating render writes the same, both kept as they are after it (React never sets them
// again), and the controller adopts that svg: no redraw, no second enter. One that fills its parent reserves its size and draws once
// measured, after mount (bklit's too).
"use client";;
import { memo, useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createSparklineController, SPARKLINE_HEIGHT } from "../core/sparkline/controller";
import { sparklineHostAttrs } from "../core/sparkline/markup";
import { useHydrating } from "../kit/use-hydrating";

const CLIENT_ONLY = { attrs: undefined, html: undefined };

function useSparkline(kind, props) {
  const [controller] = useState(() => createSparklineController(kind));
  const id = useId();
  const hydrating = useHydrating();
  const server = useRef(null);
  if (server.current === null) {
    if (hydrating && props.width !== undefined) {
      const { tabindex, ...attrs } = sparklineHostAttrs(props);
      server.current = {
        attrs: tabindex === undefined ? attrs : { ...attrs, tabIndex: tabindex },
        html: { __html: controller.prerender(props, id) },
      };
    } else {
      server.current = CLIENT_ONLY;
    }
  }
  const host = useRef(null);
  useLayoutEffect(() => {
    controller.update(props);
  });
  useLayoutEffect(() => {
    const element = host.current;
    if (element === null) {
      return undefined;
    }
    controller.attach(element);
    return () => {
      controller.detach();
    };
  }, [controller]);
  const { width, height = SPARKLINE_HEIGHT, className, style } = props;
  const { attrs, html } = server.current;
  // oxlint-disable-next-line react/no-danger, react/jsx-props-no-spreading -- the controller's own server svg (kept, never set again) and the host's attributes it writes itself on the client
  return <div className={className} data-bkm-spark="" ref={host} style={{ width, height, ...style }} {...attrs} dangerouslySetInnerHTML={html} />;
}

function LineSparklineImpl(props) {
  return useSparkline("line", props);
}

function AreaSparklineImpl(props) {
  return useSparkline("area", props);
}

function BarSparklineImpl(props) {
  return useSparkline("bar", props);
}

/** Tiny line chart: one path, no axes, a hover crosshair and dot. Fills its parent's width unless given one. */
export const LineSparkline = memo(LineSparklineImpl);
/** Tiny area chart: a line over a gradient or solid fill. */
export const AreaSparkline = memo(AreaSparklineImpl);
/** Tiny bar chart: every bar drawn as a single path. Bars always include zero and support negative values. */
export const BarSparkline = memo(BarSparklineImpl);

/**
 * Lift a sparkline's hover state so you can display the hovered value. Spread `sparklineProps` onto one sparkline, or several to sync
 * their crosshairs.
 *
 * ```tsx
 * const hover = useSparklineHover<Row>();
 * <span>{hover.datum?.value ?? latest}</span>
 * <LineSparkline data={rows} dataKey="value" {...hover.sparklineProps} />
 * ```
 */
export function useSparklineHover() {
  const [state, setState] = useState({ index: null, datum: null });
  const onHoverChange = useCallback((index, datum) => setState({ index, datum }), []);
  const sparklineProps = useMemo(() => ({ hoverIndex: state.index, onHoverChange }), [state.index, onHoverChange]);
  return { index: state.index, datum: state.datum, isHovering: state.index !== null, sparklineProps };
}
