let feature;

export const registerZoom = next => {
  feature = next;
};

export const getZoom = () => feature;
