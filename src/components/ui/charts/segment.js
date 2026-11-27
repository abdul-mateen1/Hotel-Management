"use client";;
import { createElement, Fragment } from "react";
import { CHART_ROLE } from "./children";

/** Shades the area of the current drag selection (`ChartSelection`) in a cartesian chart. */
const SegmentBackground = /* @__PURE__ */ (() => Object.assign(
  _props => createElement(Fragment),
  { [CHART_ROLE]: "segmentBackground", displayName: "SegmentBackground" },
))();

/** Draws a vertical line at the start of the current drag selection. */
const SegmentLineFrom = /* @__PURE__ */ (() => Object.assign(
  _props => createElement(Fragment),
  { [CHART_ROLE]: "segmentLineFrom", displayName: "SegmentLineFrom" },
))();

/** Draws a vertical line at the end of the current drag selection. */
const SegmentLineTo = /* @__PURE__ */ (() => Object.assign(
  _props => createElement(Fragment),
  { [CHART_ROLE]: "segmentLineTo", displayName: "SegmentLineTo" },
))();

export { SegmentBackground, SegmentLineFrom, SegmentLineTo };
