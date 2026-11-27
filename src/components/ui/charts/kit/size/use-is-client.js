import { useSyncExternalStore } from "react";

const subscribeNever = () => () => undefined;

// False during SSR and hydration, true on a client mount.
export const useIsClient = () => useSyncExternalStore(subscribeNever, () => true, () => false);
