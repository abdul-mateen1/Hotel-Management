// The radial charts' angle springs (bklit-ui's `useRadialAngleSpring`, over motion's `useSpring`): an angle that springs toward its target,
// taking the short way round on full circles, held still while hidden and jumping when it shows again. Sampled on TanStack's analytic
// oscillator (motion/spring-curve.ts), so a retarget keeps the live velocity. One shared frame loop drives every spring of every chart.
import { REST_GRANULAR, springOf } from "../motion/spring-curve";
import { TAU } from "./geometry";

/** The crosshair's spring: `RadialScrubber`'s, and the hover dots locked to it. */
export const RADIAL_CROSSHAIR_SPRING = { stiffness: 420, damping: 42 };

/** The default spring of a hover dot with a spring of its own (`"spring"` motion). */
export const RADIAL_DOT_SPRING = { stiffness: 240, damping: 24 };

const tasks = /* @__PURE__ */ new Set();
let frame = 0;

const tick = now => {
  frame = 0;
  for (const task of [...tasks]) {
    if (!task(now)) {
      tasks.delete(task);
    }
  }
  if (tasks.size > 0) {
    frame = requestAnimationFrame(tick);
  }
};

/** Runs `task` every frame until it returns false; returns its cancel. */
export const onFrames = task => {
  tasks.add(task);
  if (frame === 0 && typeof requestAnimationFrame === "function") {
    frame = requestAnimationFrame(tick);
  }
  return () => {
    tasks.delete(task);
  };
};

/** A value springing on `options` (motion's defaults: mass 1). */
export function createSpringValue(initial, options = RADIAL_CROSSHAIR_SPRING) {
  const spring = springOf({ damping: options.damping ?? 10, mass: options.mass ?? 1, stiffness: options.stiffness ?? 100 }, REST_GRANULAR);
  const listeners = new Set();
  let value = initial;
  let to = initial;
  let from = initial;
  let velocity = 0;
  let started = 0;
  let stop = null;
  const emit = () => {
    for (const listener of listeners) {
      listener(value);
    }
  };
  const step = now => {
    const sample = spring.sample(Math.max(0, now - started), { from, to, velocity });
    if (sample.done) {
      value = to;
      velocity = 0;
      stop = null;
      emit();
      return false;
    }
    value = sample.value;
    emit();
    return true;
  };
  const halt = () => {
    stop?.();
    stop = null;
  };
  return {
    get: () => value,
    target: () => to,
    on(_event, listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    set(target) {
      if (target === to && stop !== null) {
        return;
      }
      const now = typeof performance === "undefined" ? 0 : performance.now();
      if (stop !== null) {
        // Retarget from where the spring is now, keeping its velocity.
        const sample = spring.sample(Math.max(0, now - started), { from, to, velocity });
        value = sample.value;
        velocity = sample.velocity;
      }
      from = value;
      to = target;
      started = now;
      if (from === to && velocity === 0) {
        halt();
        return;
      }
      stop ??= onFrames(step);
    },
    jump(next) {
      halt();
      value = next;
      from = next;
      to = next;
      velocity = 0;
      emit();
    },
    destroy() {
      halt();
      listeners.clear();
    },
  };
}

export function createRadialAngleSpring(initial, options = RADIAL_CROSSHAIR_SPRING) {
  const value = createSpringValue(initial.angle, options);
  let wasHidden = initial.hidden;
  let targetAngle = initial.angle;
  return {
    value,
    follow({ angle, hidden, isFullCircle, snap }) {
      const previouslyHidden = wasHidden;
      wasHidden = hidden;
      if (hidden) {
        return;
      }
      if (previouslyHidden) {
        targetAngle = angle;
        value.jump(angle);
        return;
      }
      let next = angle;
      if (isFullCircle) {
        let delta = (angle - targetAngle) % TAU;
        if (delta > Math.PI) {
          delta -= TAU;
        } else if (delta < -Math.PI) {
          delta += TAU;
        }
        next = targetAngle + delta;
      }
      targetAngle = next;
      if (snap) {
        value.jump(next);
      } else {
        value.set(next);
      }
    },
  };
}
