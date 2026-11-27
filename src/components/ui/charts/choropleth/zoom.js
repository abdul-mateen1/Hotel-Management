"use client";;
// Choropleth pan/zoom and the camera in React: the zoom facade and the camera API its controller builds (core/choropleth/controller.ts
// `zoom` and `camera`), each provided as a store, so a pan, a zoom or a flight re-renders their readers only.
import { createContext, useContext, useSyncExternalStore } from "react";
import { CAMERA_API_DEFAULT } from "../core/choropleth/camera";

const noopSubscribe = () => () => undefined;
const NO_ZOOM = { zoom: null };
const ZOOM_DEFAULT = { get: () => NO_ZOOM, subscribe: noopSubscribe };
const CAMERA_DEFAULT = { get: () => CAMERA_API_DEFAULT, subscribe: noopSubscribe };

const ChoroplethZoomContext = /* @__PURE__ */ createContext(ZOOM_DEFAULT);
const ChoroplethCameraContext = /* @__PURE__ */ createContext(CAMERA_DEFAULT);

/** Returns the zoom controls (`{ zoom }`, with `scale`, `reset`, `translate` and the current `transformMatrix`) for building custom zoom buttons. `zoom` is `null` unless `zoomEnabled` is set on the chart. */
const useChoroplethZoom = () => {
  const store = useContext(ChoroplethZoomContext);
  return useSyncExternalStore(store.subscribe, store.get, store.get);
};

/** Returns the click-to-zoom camera: `focusedKey`, `focusFeature`, `focusPoint`, `reset` and more, to read or drive it from your own components. Call it inside a child of `ChoroplethChart`. */
const useChoroplethCamera = () => {
  const store = useContext(ChoroplethCameraContext);
  return useSyncExternalStore(store.subscribe, store.get, store.get);
};

export { ChoroplethCameraContext, ChoroplethZoomContext, useChoroplethCamera, useChoroplethZoom };
