// Collision-free offsets for a beeswarm's dots: TanStack's tangent packing (the algorithm its `dodgeX` / `dodgeY` dot layouts run on the
// final pixel positions and radii, @tanstack/charts dist/dodge-internal.js), which the package doesn't export on its own. Each circle in
// turn takes the offset nearest the axis that touches no circle placed before it; the candidates are the axis and the edges of the
// intervals the placed neighbours forbid.

const EPSILON = 1e-6;

/** The offset across the axis of each circle at `positions` (pixels along the axis) with `radii`, `padding` px apart, centred on the axis. */
export function dodgeOffsets(positions, radii, padding) {
  const offsets = positions.map(() => 0);
  const placed = [];
  for (const [index, measured] of positions.entries()) {
    const radius = radii[index] ?? 0;
    const forbidden = [];
    for (const other of placed) {
      const distance = radius + (radii[other] ?? 0) + padding;
      const delta = measured - (positions[other] ?? 0);
      if (Math.abs(delta) > distance) {
        continue;
      }
      const cross = Math.sqrt(Math.max(0, distance * distance - delta * delta));
      const at = offsets[other] ?? 0;
      forbidden.push({ minimum: at - cross, maximum: at + cross });
    }
    const candidates = [0, ...forbidden.flatMap((interval) => [interval.minimum, interval.maximum])];
    // Nearest the axis first; a tie keeps the earlier candidate (the stable sort), so the packing is deterministic.
    candidates.sort((a, b) => Math.abs(a) - Math.abs(b));
    const free = candidates.find((candidate) => forbidden.every((interval) => candidate <= interval.minimum + EPSILON || candidate >= interval.maximum - EPSILON));
    offsets[index] = free ?? 0;
    placed.push(index);
  }
  return offsets;
}
