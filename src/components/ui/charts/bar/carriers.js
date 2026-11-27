"use client";;
import { defineCarrier } from "../kit/role";

/** A bar series for the `dataKey` column. Bars grow from the baseline and fade the other bars on hover. It renders nothing itself; place it as a child of the chart. */
export const Bar = /* @__PURE__ */ defineCarrier("bar", "Bar");
/** Draws each bar as a stack of squares instead of one solid rectangle. It renders nothing itself; place it as a child of the chart. */
export const BarSquares = /* @__PURE__ */ defineCarrier("barSquares", "BarSquares");
/** Draws a faint rounded column over the empty part of each `BarSquares` column, from its top square to the top of the plot. It renders nothing itself; place it as a child of the chart. */
export const BarColumnTrack = /* @__PURE__ */ defineCarrier("barColumnTrack", "BarColumnTrack");
/** The category axis of a `BarChart`: one label per bar group. It renders nothing itself; place it as a child of the chart. */
export const BarXAxis = /* @__PURE__ */ defineCarrier("barXAxis", "BarXAxis");
/** The value axis of a `BarChart`. It renders nothing itself; place it as a child of the chart. */
export const BarYAxis = /* @__PURE__ */ defineCarrier("barYAxis", "BarYAxis");
