"use client";;
import { revealClipTree } from "../../core/markup/loading";
import { renderMarkup } from "../../runtime/markup";

/** @internal */
export const ChartRevealClip = /* @__PURE__ */ Object.assign(function ChartRevealClip(props) {
  return renderMarkup(revealClipTree(props));
}, { displayName: "ChartRevealClip" });
