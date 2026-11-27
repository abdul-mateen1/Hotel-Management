/** A walk over a list of texts, each from the step it first shows at (head-ease.ts `headLabels`). */
export const stepsTrack = (node, labels, box) => ({
  node,
  textAt: (step) => labels.findLast((label) => label.step <= step)?.text ?? labels.at(0)?.text ?? "",
  until: labels.at(-1)?.step ?? 0,
  box
});

const write = (node, text) => {
  const first = node.firstChild;
  if (first !== null && first.nodeType === 3 && first.nextSibling === null) {
    (first).data = text;
    return;
  }
  node.textContent = text;
};

/** The tick's label walks (the texts the renderer drew are step 0's). */
export function labelWalk(tracks) {
  const running = tracks.filter((track) => track.until > 0).map((track) => ({ track, text: track.textAt(0) }));
  return {
    apply: (step) => {
      let pending = false;
      for (const r of running) {
        const { node, box, textAt, until } = r.track;
        const text = textAt(Math.min(step, until));
        if (text !== r.text) {
          r.text = text;
          write(node, text);
          box?.node.setAttribute("width", String(box.width(text)));
        }
        pending ||= step < until;
      }
      return pending;
    },
  };
}
