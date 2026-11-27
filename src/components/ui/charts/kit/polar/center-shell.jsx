"use client";;
// Center stat shared by PieCenter, RingCenter and PieCenterShell: a NumberFlow HTML overlay as in bklit, typeset by the
// shared `.ts-bkm-center-stat*` rules in styles.css (same pattern as gauge/label.tsx). Its state is core/polar/center.ts.
import { joinClasses } from "../../core/cn";
import NumberFlow from "@number-flow/react";
import { useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from "react";
import { CENTER_STAT_CLASS, centerRenderArgs, centerStatBox, createCenterNumber, createFlowIntro, defaultCenterStatFormat, flowValue, polarCenterStat } from "../../core/polar/center";
import { toCamel } from "../../core/style";

/** Rolls the value in from 0 on mount (NumberFlow tween), as bklit's centers do (core/polar/center.ts `createFlowIntro`, started in the mount's passive effect). */
const useFlowValue = (value, intro) => {
  const [flow] = useState(() => createFlowIntro(intro));
  const [introDone, setIntroDone] = useState(flow.get);
  // The post-mount flip is the roll-in itself: NumberFlow tweens from 0 to the value once it is set.
  useEffect(() => {
    const unsubscribe = flow.subscribe(() => { setIntroDone(flow.get()); });
    flow.start();
    return unsubscribe;
  }, [flow]);
  return flowValue(value, introDone);
};

/** The stat's NumberFlow, given the centre's changes at core/polar/center.ts `createCenterNumber`'s pace (one per mount, so the number a
 * reader's hovered content gave way to starts on its value). A change it shows at once lands in this commit's layout effect, before paint. */
const CenterNumber = (
  {
    value,
    label,
    format,
    prefix,
    suffix
  }
) => {
  const [number] = useState(() => createCenterNumber(value, label));
  const shown = useSyncExternalStore(number.subscribe, number.get, number.get);
  useLayoutEffect(() => { number.set(value, label); }, [number, value, label]);
  useEffect(() => () => { number.cancel(); }, [number]);
  // A held change leaves NumberFlow's element as it is.
  return useMemo(() => <NumberFlow format={format} isolate prefix={prefix} suffix={suffix} value={shown} willChange />, [format, prefix, suffix, shown]);
};

/** Centered flex box: default stat stacks value over label; a reader's content lays out in a row. */
const CenterShell = (
  {
    value,
    label,
    centerSize,
    hoveredData,
    restData,
    intro = false,
    formatOptions = defaultCenterStatFormat,
    prefix,
    suffix,
    className = CENTER_STAT_CLASS.container,
    valueClassName = CENTER_STAT_CLASS.value,
    labelClassName = CENTER_STAT_CLASS.label,
    children
  }
) => {
  const flow = useFlowValue(value, intro);
  const args = children === undefined ? null : centerRenderArgs({ centerSize, label, value }, hoveredData ?? undefined, restData);
  const custom = args !== null;
  const style = useMemo(() => toCamel(centerStatBox(centerSize, custom)), [centerSize, custom]);
  return (
    <div className={className} data-slot="center-stat" style={style}>
      {args !== null && children !== undefined ? children(args) : (
        <>
          <span className={valueClassName}><CenterNumber format={formatOptions} label={label} prefix={prefix} suffix={suffix} value={flow} /></span>
          <span className={labelClassName}>{label}</span>
        </>
      )}
    </div>
  );
};

/** Stat for the hovered datum (or the total) in a box sized to the inner radius. */
const PolarCenter = (
  {
    hoveredData,
    restData,
    totalValue,
    innerRadius,
    defaultLabel = "Total",
    formatOptions = defaultCenterStatFormat,
    children,
    className,
    valueClassName,
    labelClassName,
    prefix,
    suffix
  }
) => {
  const stat = polarCenterStat({ defaultLabel, hoveredData, innerRadius, totalValue });
  return (
    <CenterShell
      centerSize={stat.centerSize}
      className={joinClasses(CENTER_STAT_CLASS.container, className)}
      formatOptions={formatOptions}
      hoveredData={hoveredData}
      label={stat.label}
      restData={restData}
      labelClassName={labelClassName}
      prefix={prefix}
      suffix={suffix}
      value={stat.value}
      valueClassName={valueClassName}>
      {children}
    </CenterShell>
  );
};

export { PolarCenter, useFlowValue };
