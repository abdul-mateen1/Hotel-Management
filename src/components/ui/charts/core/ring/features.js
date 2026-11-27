let decorFeature;

/** Registers the decor (enable-decor.ts); every later chart draws a RingGrid or RingLabels it is given. */
export const registerRingDecor = feature => {
  decorFeature = feature;
};

/** The registered decor, or undefined while no decor carrier has been used (the carriers draw nothing then). */
export const ringDecor = () => decorFeature;
