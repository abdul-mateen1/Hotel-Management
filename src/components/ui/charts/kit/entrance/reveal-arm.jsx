import { useEffect, useState, useSyncExternalStore } from "react";
import { revealArmStep } from "../../core/entrance/arm";

/** Arms the reveal (`onArm`) in the commit after the mount's (the mount effect's setState), so the shell never re-renders (core/entrance/arm.ts).
 * `onArm` opens the native wipe (and starts the composed bar grow) on that trigger. */
export const RevealArm = (
  {
    hostRef,
    onArm
  }
) => {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    if (revealArmStep(stage, hostRef.current, onArm)) { setStage(stage + 1); }
  }, [stage, hostRef, onArm]);
  return null;
};

/** Reads a gate's ready flag: false until the gate flips, false again while it re-arms. */
export const useGateReady = store => useSyncExternalStore(store.subscribe, store.get, () => false);
