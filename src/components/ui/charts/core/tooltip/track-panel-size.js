export const trackPanelSize = element => {
  let size = null;
  const view = element.ownerDocument.defaultView;
  const observer = view?.ResizeObserver
    ? new view.ResizeObserver((entries) => {
        const box = entries.at(-1)?.borderBoxSize[0];
        if (box !== undefined && box.inlineSize > 0 && box.blockSize > 0) {
          size = { width: Math.round(box.inlineSize), height: Math.round(box.blockSize) };
        }
      })
    : null;
  observer?.observe(element);
  return {
    destroy: () => observer?.disconnect(),
    size: () => (size ??= { width: element.offsetWidth, height: element.offsetHeight }),
  };
};
