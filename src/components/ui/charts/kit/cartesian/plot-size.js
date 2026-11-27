// The latest published plot (core/cartesian/plot-size.ts) for the React leaves that draw from the size.
import { useSyncExternalStore } from "react";

const noSnapshot = () => null;

/** The latest published plot (null before the first draw); only the leaves that draw from the size mount this. */
export const usePlotSnapshot = store => useSyncExternalStore(store.subscribe, store.get, noSnapshot);
