/** Shape of public/data/parcels.json; built by scripts/parcels.mjs. */
export type RawRow = [number, string, string, number | null, string, string, string, number, 0 | 1, number, 0 | 1, number, number[]];
export type PageInfo = [file: string, page: number, w: number, h: number, frame: [number, number][] | null];
export type ParcelFile = { ledger_sha256: string; classes: string[]; marks: string[]; variants: Record<string, string>; no_sound: string[]; pages: PageInfo[]; rows?: RawRow[]; cols?: unknown[][] };
export type Parcel = {
  id: number; dongAt: number; jibun: string; jimok: string; area: number | null; name: string; sound: string; address: string; cls: string; shared: boolean;
  pageAt: number; page: number; left: boolean; col: number; marks: string[];
  foldName: string; foldSound: string;
};

const BASE = 0xac00, Y = new Set([2, 3, 6, 7, 12, 17, 20]);
/** 리/이, 량/양, 로/노 are written both ways in names; search treats them as one. */
export function foldSound(s: string) {
  let out = "";
  for (const ch of s) {
    const c = ch.charCodeAt(0) - BASE;
    if (c < 0 || c > 11171) { if (ch !== " ") out += ch; continue; }
    const a = Math.floor(c / 588), y = Y.has(Math.floor((c % 588) / 28));
    out += String.fromCharCode(BASE + ((a === 5 || a === 2) && y ? 11 : a === 5 ? 2 : a) * 588 + (c % 588));
  }
  return out;
}
export const foldHanja = (s: string, v: Record<string, string>) => [...s.normalize("NFKC")].map((c) => (c === " " ? "" : v[c] ?? c)).join("");

import { rowsOfParcels } from "./lookup.mjs";

export function unpack(f: ParcelFile): Parcel[] {
  return (rowsOfParcels(f) as RawRow[]).map((r, id) => ({
    id, dongAt: r[0], jibun: r[1], jimok: r[2], area: r[3], name: r[4], sound: r[5], address: r[6], cls: f.classes[r[7]], shared: r[8] === 1,
    pageAt: r[9], page: f.pages[r[9]][1], left: r[10] === 1, col: r[11], marks: r[12].map((m) => f.marks[m]),
    foldName: foldHanja(r[4], f.variants), foldSound: foldSound(r[5]),
  }));
}

import { namesToday } from "./modern.ts";
import { latin, romanize } from "./romanize.ts";

/** 1丁目 is 一丁目 in the ledger, and it writes 大平 for 太平. */
const foldDong = (s: string, v: Record<string, string>) => foldHanja(s, v).replace(/[1-7](?=丁)/g, (d) => "一二三四五六七"[Number(d) - 1]).replaceAll("太平", "大平");
/** Does the text name this dong, in hangul or in hanja of either form? */
export const namesDong = (dong: string, hanja: string, q: string, v: Record<string, string>) => dong.includes(q) || (hanja !== "" && foldDong(hanja, v).includes(foldDong(q, v)))
  || (/^[a-z0-9 -]+$/i.test(q) && /[a-z]/i.test(q) && latin(romanize(dong)).includes(latin(q)));

/** Which neighbourhoods a search means: by their ledger names, and only when none answers, by their names of today. */
export function findDongs(dongs: string[], hanja: string[], q: string, v: Record<string, string>): boolean[] {
  const own = dongs.map((d, i) => namesDong(d, hanja[i] ?? "", q, v));
  return own.some(Boolean) ? own : dongs.map((d) => namesToday(d, q));
}

export type Query = { name: string; dong: string; jibun: string };
/** Filters every row; an exact name comes first, otherwise ledger order is kept. */
export function search(rows: Parcel[], dongNames: string[], q: Query, variants: Record<string, string>, hanja: string[] = []): Parcel[] {
  const name = q.name.trim(), dong = q.dong.trim(), jibun = q.jibun.trim().replace(/(번지|番地)$/, "");
  if (!name && !dong && !jibun) return [];
  const h = foldHanja(name, variants), s = foldSound(name);
  const okDong = dong ? findDongs(dongNames, hanja, dong, variants) : null;
  const hits = rows.filter((r) => (!okDong || okDong[r.dongAt]) && (!jibun || r.jibun === jibun || r.jibun.startsWith(jibun + "-")) && (!name || r.foldName.includes(h) || r.foldSound.includes(s)));
  if (!name) return hits;
  const exact = (r: Parcel) => r.foldName === h || r.foldSound === s;
  return [...hits.filter(exact), ...hits.filter((r) => !exact(r))];
}

/**
 * Outline of one ledger row on its scan, as fractions of the image. A spread is 27 equal
 * strips: 13 right, the fold, 13 left. Page 1 right opens with a title and a header strip;
 * every left half opens with a header strip.
 */
export function strip(r: Pick<Parcel, "left" | "page" | "col">, frame: [number, number][] | null) {
  if (!frame) return { points: null, unsure: true };
  const lead = r.left ? 1 : r.page === 1 ? 2 : 0, cap = 13 - lead, slot = Math.min(r.col, cap) + lead + (r.left ? 14 : 0);
  const at = (u: number, a: [number, number], b: [number, number]): [number, number] => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const l = 1 - slot / 27, e = 1 - (slot - 1) / 27;
  return { points: [at(l, frame[0], frame[1]), at(e, frame[0], frame[1]), at(e, frame[3], frame[2]), at(l, frame[3], frame[2])], unsure: r.col > cap };
}
