import { useSyncExternalStore } from "react";
import { prefersReducedMotion, subscribeReducedMotion } from "../../core/loading/reduced-motion";

export const usePrefersReducedMotion = () => useSyncExternalStore(
  subscribeReducedMotion,
  prefersReducedMotion,
  () => false,
);
