const pad2 = n => String(n).padStart(2, "0");
export const defaultFormatTime = ms => {
  const d = new Date(ms);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
};
export const defaultFormatValue = v => v.toFixed(2);
