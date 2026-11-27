// bklit `ChartLoadingLabel`: the centered shimmering "Loading" overlay, with the loading -> ready exit (drop, fade, blur).
"use client";;
import { LoadingLabel } from "./kit/loading-label";

/** A shimmering label centered over a chart while it loads. Set `exiting` to animate it away when loading finishes. */
const ChartLoadingLabel = (
  {
    text = "Loading",
    className,
    exiting = false
  }
) => (<LoadingLabel text={text} className={className} exiting={exiting} />);

export { ChartLoadingLabel };
