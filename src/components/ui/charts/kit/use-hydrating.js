import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const onClient = () => false;
const onServer = () => true;

/** True on the server and during hydration, false from the first client-only render (TanStack RendererChart's snapshot pattern). */
export const useHydrating = () => useSyncExternalStore(subscribe, onClient, onServer);

const HYDRATING_ATTRS = {
 "data-bkm-hydrating": ""
};

/**
 * Host attribute for the server markup: styles.css keeps it invisible (layout reserved) until the first client-only render, so the
 * server-painted finished chart never flashes before the entrance replays from empty (bklit cannot server-render, so its first visible
 * frame is the entrance). Client-only mounts never render it.
 */
export const useHydratingAttrs = () => (useHydrating() ? HYDRATING_ATTRS : undefined);
