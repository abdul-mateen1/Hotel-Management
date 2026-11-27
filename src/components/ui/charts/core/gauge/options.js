const layer = value => {
  if (value === undefined || value === false) { return null; }
  return value === true ? ({}) : value;
};

export const resolveRuler = v => layer(v);
export const resolveRing = v => layer(v);
export const resolveDots = v => layer(v);
export const resolveGlow = v => layer(v);
export const resolveDisc = v => layer(v);
export const resolveSector = v => layer(v);

export const resolveNeedle = v => {
  if (typeof v === "string") { return { variant: v }; }
  return layer(v);
};

/** With a centre disc, the sector starts at the disc's outer edge. */
export const fitSectorToDisc = (sector, disc, size, outerRadius) => {
  if (sector === null || disc === null || outerRadius <= 0) { return sector; }
  const discEdge = size * (disc.radius ?? 0.19) + (disc.strokeWidth ?? 3) / 2;
  return { ...sector, innerRadius: Math.max(sector.innerRadius ?? 0, discEdge / outerRadius) };
};
