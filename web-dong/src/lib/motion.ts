/**
 * Every duration and curve of the screen, in one place. CSS reads them as variables (see cssTimes).
 *
 * press  a button answers the hand
 * value  figures and the bars that show the same figures, so they start and stop together
 * move   the map view, the map frame and the side panel, driven by one clock
 *
 * No curve passes its goal: a share or a border that overshoots would show a wrong value.
 */
export type Curve = [number, number, number, number];
export const TIME = { press: 0.12, value: 0.3, move: 0.42 };
export const CURVE: Record<keyof typeof TIME, Curve> = {
  press: [0.2, 0, 0.4, 1],
  value: [0.25, 0.1, 0.1, 1], // off the mark at once, long soft landing: digits stay readable at the end
  move: [0.3, 0.06, 0.1, 1], // a brief run-up so the eye catches where it starts, then a long landing
};
export const css = (c: Curve) => `cubic-bezier(${c.join(",")})`;
export const cssTimes = Object.fromEntries((Object.keys(TIME) as (keyof typeof TIME)[]).flatMap((k) => [[`--t-${k}`, `${TIME[k] * 1000}ms`], [`--e-${k}`, css(CURVE[k])]]));

/** True when the computer asks for less motion; every change is then immediate. */
export const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export type Look = { cx: number; cy: number; k: number; top: number; right: number; bottom: number };
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
/**
 * A step between two map views. The scale changes by equal factors, not equal amounts, and the
 * centre follows so that one point of the map stays put; otherwise a zoom lurches at one end.
 */
export function between(a: Look, b: Look, p: number): Look {
  const k = a.k * (b.k / a.k) ** p, wa = 1 / a.k, wb = 1 / b.k;
  const q = Math.abs(b.k / a.k - 1) < 0.001 ? p : (wa - 1 / k) / (wa - wb);
  return { k, cx: mix(a.cx, b.cx, q), cy: mix(a.cy, b.cy, q), top: mix(a.top, b.top, p), right: mix(a.right, b.right, p), bottom: mix(a.bottom, b.bottom, p) };
}
