/** Motion for a render forced mid-entrance (web-font swap after a hydrated SSR mount, resize), which reaches `motion` as phase "update" and would cancel the enter tracks:
 * resumes the original schedule from `enterAt` (remaining delay, or remaining span with the easing continued); `false` once over, so a later data update snaps like bklit. */
export function resumeEnter(plan, enterAt) {
  if (enterAt === null) {
    return false;
  }
  const local = performance.now() - enterAt - plan.delay;
  if (local >= plan.duration) {
    return false;
  }
  if (local <= 0) {
    return { delay: -local, transition: { type: "tween", duration: plan.duration, easing: plan.easing } };
  }
  const done = local / plan.duration;
  const from = plan.easing(done);
  const rest = 1 - from;
  return {
    delay: 0,
    transition: {
      type: "tween",
      duration: plan.duration - local,
      easing: (t) => (rest < 1e-6 ? t : (plan.easing(done + (1 - done) * t) - from) / rest),
    },
  };
}
