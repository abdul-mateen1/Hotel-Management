import { resumeEnter } from "../motion/resume-enter";

/** The first build (or any "enter") starts the clock and runs the full tween; a forced mid-entrance update resumes it. */
export function enterOrResume(clock, phase, plan) {
  if (clock.at === null || phase === "enter") {
    clock.at ??= performance.now();
    return { delay: plan.delay, transition: { type: "tween", duration: plan.duration, easing: plan.easing } };
  }
  return resumeEnter(plan, clock.at);
}
