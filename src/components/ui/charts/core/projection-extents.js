const trackProjectionValue = (bounds, value) => {
  if (value < bounds.minValue) {bounds.minValue = value;}
  if (value > bounds.maxValue) {bounds.maxValue = value;}
}

/** @internal */
const projectionValueExtents = paths => {
  const bounds = { maxValue: Number.NEGATIVE_INFINITY, minValue: Number.POSITIVE_INFINITY };
  for (const path of paths) {
    for (const point of path) {
      trackProjectionValue(bounds, point.value);
    }
  }
  if (bounds.minValue === Number.POSITIVE_INFINITY) {return null;}
  return { maxValue: bounds.maxValue, minValue: bounds.minValue };
}

const trackProjectionTime = (bounds, time) => {
  if (time < bounds.minTime) {bounds.minTime = time;}
  if (time > bounds.maxTime) {bounds.maxTime = time;}
}

/** @internal */
const projectionDateExtents = paths => {
  const bounds = { maxTime: Number.NEGATIVE_INFINITY, minTime: Number.POSITIVE_INFINITY };
  for (const path of paths) {
    for (const point of path) {
      trackProjectionTime(bounds, point.date.getTime());
    }
  }
  if (bounds.minTime === Number.POSITIVE_INFINITY) {return null;}
  return { maxTime: bounds.maxTime, minTime: bounds.minTime };
}

export { projectionDateExtents, projectionValueExtents };
