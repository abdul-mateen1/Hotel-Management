"use client";;
import { defineCarrier } from "../kit/role";

/** The scrolling live line of a `LiveLineChart`, with a gradient fill, a pulsing dot and a value badge at the live tip. It renders nothing itself; place it as a child of the chart. */
export const LiveLine = /* @__PURE__ */ defineCarrier("liveLine", "LiveLine");
/** The time axis of a `LiveLineChart`. Labels roll with the window. It renders nothing itself; place it as a child of the chart. */
export const LiveXAxis = /* @__PURE__ */ defineCarrier("liveXAxis", "LiveXAxis");
/** The value axis of a `LiveLineChart`, with labels spaced by a minimum pixel gap. It renders nothing itself; place it as a child of the chart. */
export const LiveYAxis = /* @__PURE__ */ defineCarrier("liveYAxis", "LiveYAxis");
