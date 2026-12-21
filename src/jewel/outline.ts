import type { ShapeId } from "../site";

/** Edge of the stone seen from above, as [x, z] at angle `a`, for a stone of radius 1. */
export function outline(shape: ShapeId, a: number): [number, number] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  if (shape === "oval") return [c * 0.82, s * 1.14];
  if (shape === "cushion" || shape === "princess") {
    const n = shape === "cushion" ? 3.2 : 9;
    const r = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n) * (shape === "cushion" ? 0.92 : 0.82);
    return [c * r, s * r];
  }
  if (shape === "emerald") {
    const n = 7;
    const r = (Math.abs(c / 0.76) ** n + Math.abs(s / 1.06) ** n) ** (-1 / n);
    return [c * r, s * r];
  }
  if (shape === "pear") {
    const tip = Math.max(0, -s);
    return [c * 0.86 * (1 - 0.22 * tip * tip), s * (1 + 0.55 * tip ** 4) + 0.14];
  }
  return [c, s];
}
