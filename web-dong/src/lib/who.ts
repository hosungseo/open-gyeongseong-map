import type { LotFile, Stage } from "./lots";
import { foldHanja, foldSound, type Parcel } from "./parcels.ts";

/** public/data/places.json, one entry per ledger row, made by scripts/places.mjs: how sure its place is (see STAGES), then x, y, x, y … in tenths of a map metre. Several points are candidates. */
export type PlaceFile = number[][];
export const STAGES: Stage[] = ["sure", "doubt", "placed", "list"];
export const stageOf = (f: PlaceFile, id: number) => STAGES[f[id][0]];
export function pointsOf(f: PlaceFile, id: number): [number, number][] {
  const p = f[id], out: [number, number][] = [];
  for (let i = 1; i < p.length; i += 2) out.push([p[i] / 10, p[i + 1] / 10]);
  return out;
}
/** Every row with the points of its lot, its cells and its spots. */
export function placesOf(files: LotFile[], rows: number): PlaceFile {
  const out: PlaceFile = Array.from({ length: rows }, () => []), t = (v: number) => Math.round(v * 10);
  for (const f of files) {
    for (const l of f.lots) out[l[0]] = [0, t(l[3]), t(l[4])];
    for (const l of f.doubt) out[l[0]] = [1, t(l[3]), t(l[4])];
    for (const [id, , cells, spots] of f.lost) out[id] = [cells.length || spots.length ? 2 : 3, ...cells.flatMap((c) => [t(f.cells[c][2]), t(f.cells[c][3])]), ...spots.flatMap((s) => [t(f.spots[s][0]), t(f.spots[s][1])])];
  }
  return out;
}

export const KINDS = ["same", "part", "near"] as const;
export type Kind = (typeof KINDS)[number];
/** same: the name itself, in hanja or by its Korean sound. part: longer names that hold it. near: one letter differs, is missing or is added. All in ledger order. */
export type Found = Record<Kind, Parcel[]>;

/** Letters an AI could not read count as one unknown letter. */
const letters = (s: string) => [...s.replaceAll("못읽음", "□")];
function oneOff(a: string[], b: string[]): boolean {
  const d = a.length - b.length;
  if (d > 1 || d < -1 || Math.min(a.length, b.length) < 2) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const x = a.slice(d < 0 ? i : i + 1), y = b.slice(d > 0 ? i : i + 1);
  return x.length === y.length && x.every((c, j) => c === y[j]);
}

/** The same search for every name. The typed text is one name; nothing is ranked, added up or suggested. */
export function findName(rows: Parcel[], name: string, variants: Record<string, string>): Found {
  const h = foldHanja(name.trim(), variants), s = foldSound(name.trim()), out: Found = { same: [], part: [], near: [] };
  if (!h) return out;
  const rest: Parcel[] = [], hangul = /[가-힣]/.test(h);
  for (const r of rows) (r.foldName === h || r.foldSound === s ? out.same : r.foldName.includes(h) || r.foldSound.includes(s) ? out.part : rest).push(r);
  // a misread letter is a hanja, so a name typed by its sound is compared through the hanja found for it, and by sound only when there are none
  const like = (hangul ? [...new Set(out.same.map((r) => r.foldName))] : [h]).map(letters), sound = letters(s);
  out.near = rest.filter((r) => (like.length ? like.some((l) => oneOff(l, letters(r.foldName))) : oneOff(sound, letters(r.foldSound))));
  return out;
}
export const dongsOf = (rows: Parcel[]) => new Set(rows.map((r) => r.dongAt)).size;
