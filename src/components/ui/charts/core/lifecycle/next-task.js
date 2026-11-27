// React's moment for state set outside its own event handlers (a hover source's listener, called from the renderer's pointer handler):
// its scheduler renders the update in a MessageChannel task posted after the event, so a heavy consumer's render stays out of the
// pointer task (react/kit/polar/polar-hover.ts `useScheduledHoverIndex`, as bklit's setState). A port reaches the same moment with a
// task of its own. React keeps its scheduler and never calls this.

/** Runs `callback` in a MessageChannel task posted now. Returns the cancel function. */
export function nextTask(callback) {
  const channel = new MessageChannel();
  channel.port1.onmessage = () => {
    channel.port1.close();
    callback();
  };
  channel.port2.postMessage(null);
  // A closed port drops the message already posted to it.
  return () => {
    channel.port1.close();
  };
}
