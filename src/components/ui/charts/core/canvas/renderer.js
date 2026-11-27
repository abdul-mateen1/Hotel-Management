/** Whether a mark draws on the canvas (`renderer={canvasRenderer}`). */
export const onCanvas = renderer => typeof renderer === "object" && renderer !== null;

/** The mark option that puts a mark on the canvas; none for SVG. */
export const markRendererOption = renderer => (onCanvas(renderer) ? { renderer } : {});
