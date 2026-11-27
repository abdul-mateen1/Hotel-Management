const linearScale = (domain, range) => {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0;
  const map = value => (span === 0 ? r0 : r0 + ((value - d0) / span) * (r1 - r0));
  const invert = pixel => (r1 === r0 ? d0 : d0 + ((pixel - r0) / (r1 - r0)) * span);
  return Object.assign(map, { domain: () => [d0, d1], invert, range: () => [r0, r1] });
};

const timeScale = (domain, range) => {
  const linear = linearScale([domain[0].getTime(), domain[1].getTime()], range);
  const map = value => linear(Number(value));
  return Object.assign(map, {
    domain: () => [domain[0], domain[1]],
    invert: pixel => new Date(linear.invert(pixel)),
    range: linear.range,
  });
};

export { linearScale, timeScale };
