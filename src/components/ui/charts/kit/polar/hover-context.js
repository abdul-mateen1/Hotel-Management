// Context plumbing shared by pie/model.tsx and ring/model.tsx: required-context read, hover value hook and the
// coordinator that PieProvider/RingProvider bridge to a caller-supplied hovered index (core/polar/hover.ts `createBridgedHover`).
import { useContext, useEffect, useMemo, useState } from "react";
import { createBridgedHover, polarHoverValue } from "../../core/polar/hover";
import { useHoverIndex } from "./polar-hover";

const useRequiredContext = (context, message) => {
  const value = useContext(context);
  if (value === null || value === undefined) { throw new Error(message); }
  return value;
};

const useHoverValue = coordinator => {
  const hoveredIndex = useHoverIndex(coordinator);
  return useMemo(() => polarHoverValue(coordinator, hoveredIndex), [coordinator, hoveredIndex]);
};

const useBridgedCoordinator = (hoveredIndex, setHoveredIndex) => {
  const [bridge] = useState(() => createBridgedHover(hoveredIndex));
  useEffect(() => { bridge.sync(hoveredIndex); }, [bridge, hoveredIndex]);
  useEffect(() => bridge.listen(setHoveredIndex), [bridge, setHoveredIndex]);
  return bridge.source;
};

export { useBridgedCoordinator, useHoverValue, useRequiredContext };
