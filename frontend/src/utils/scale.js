// Escala con saltos redondos (1, 2 o 5 por una potencia de diez)
export function niceScale(max) {
  if (max <= 0) return [0, 50, 100];
  const power = 10 ** Math.floor(Math.log10(max / 3));
  const step = [1, 2, 5, 10].map((n) => n * power).find((s) => max / s <= 4);
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}
