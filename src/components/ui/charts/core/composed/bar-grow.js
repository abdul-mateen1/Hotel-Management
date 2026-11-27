export function createBarGrow() {
  const growing = { current: null };
  return {
    growing,
    arm() {
      growing.current = performance.now();
    },
    settle() {
      growing.current = null;
    },
  };
}
