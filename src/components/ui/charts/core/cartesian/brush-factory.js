let factory;

export const registerBrushX = next => {
  factory = next;
};

export const getBrushX = () => factory;
