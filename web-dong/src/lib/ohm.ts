"use client";

import { useEffect, useState } from "react";

/** What it is a source of, its name (null when none could be confirmed) and its address. */
export type Source = [roles: ("shape" | "start" | "end" | "name")[], name: string | null, url: string | null];
/** One building or facility of about 1912, built by scripts/ohm.mjs. */
export type OhmBase = { id: string; name: string | null; hanja: string | null; /** Year of the material it was drawn from, when that is long after 1912. */ late: number | null; src: Source[] };
export type OhmItem = OhmBase & { kind: "building" | "gate" | "wall" | "bridge" | "facility" | "ground"; s: string; sc: boolean; e: string | null; ec: boolean; area: boolean; /** Map metres. */ lines: [number, number][][]; /** Name on the 1914 map of the same place. */ fac?: string };
export type Boxed = OhmItem & { box: [number, number, number, number] };

// one request for each file, kept for the life of the page
const asked = new Map<string, Promise<unknown>>();
function fetched<T>(url: string): Promise<T> {
  let p = asked.get(url);
  if (!p) {
    p = fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
    p.catch(() => asked.delete(url));
    asked.set(url, p);
  }
  return p as Promise<T>;
}
function useFile<T>(url: string | null) {
  const [got, setGot] = useState<{ file: T | null; failed: boolean }>({ file: null, failed: false });
  useEffect(() => {
    let on = true;
    if (url) fetched<T>(url).then((file) => on && setGot({ file, failed: false }), () => on && setGot({ file: null, failed: true }));
    return () => { on = false; };
  }, [url]);
  return url ? got : { file: null, failed: false };
}
const boxed = new WeakMap<object, Boxed[]>();
type RawOhm = { items: (Omit<OhmItem, "src"> & { src: (Source | [Source[0], number])[] })[]; srcs?: [string | null, string | null][] };
const expandOhm = (raw: RawOhm): OhmItem[] => {
  const srcs = raw.srcs;
  return raw.items.map((i) => ({ ...i, src: srcs ? i.src.map((s) => (typeof s[1] === "number" ? [s[0], ...srcs[s[1]]] as Source : s as Source)) : (i.src as Source[]) }));
};
/** The layer: nothing is asked for until it is turned on. */
export function useOhm(on: boolean): { items: Boxed[] | null; failed: boolean } {
  const { file, failed } = useFile<RawOhm>(on ? "/data/ohm.json" : null);
  if (!file) return { items: null, failed };
  let items = boxed.get(file);
  if (!items) boxed.set(file, (items = expandOhm(file).map((i) => {
    const xs = i.lines.flat().map((p) => p[0]), ys = i.lines.flat().map((p) => p[1]);
    return { ...i, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  })));
  return { items, failed };
}
/** Named buildings lying well inside a confirmed lot, by ledger row. */
export const useOhmLot = (row: number | null) => useFile<Record<string, OhmBase[]>>(row === null ? null : "/data/ohm_lots.json").file?.[row ?? -1] ?? null;

export const ohmPath = (i: OhmItem) => i.lines.map((l) => "M" + l.map((p) => p.join(" ")).join("L") + (i.area ? "Z" : l.length === 1 ? "h0" : "")).join("");

function toSegment(x: number, y: number, [ax, ay]: number[], [bx, by]: number[]) {
  const dx = bx - ax, dy = by - ay, n = dx * dx + dy * dy, t = n ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / n)) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}
/** What is under a point: the smallest area holding it, else a line within `reach` metres. Wide grounds answer on their edge only. */
export function ohmAt(items: Boxed[], x: number, y: number, reach: number): Boxed | null {
  let best: Boxed | null = null, size = Infinity;
  for (const i of items) {
    const [x0, y0, x1, y1] = i.box;
    if (x < x0 - reach || x > x1 + reach || y < y0 - reach || y > y1 + reach) continue;
    const filled = i.area && i.kind !== "ground" && i.lines.reduce((odd, l) => {
      for (let a = 0, b = l.length - 1; a < l.length; b = a++) if (l[a][1] > y !== l[b][1] > y && x < ((l[b][0] - l[a][0]) * (y - l[a][1])) / (l[b][1] - l[a][1]) + l[a][0]) odd = !odd;
      return odd;
    }, false);
    const on = filled || i.lines.some((l) => l.some((p, k) => toSegment(x, y, p, l[k + 1] ?? p) <= reach));
    const s = (x1 - x0) * (y1 - y0);
    if (on && s < size) { best = i; size = s; }
  }
  return best;
}
