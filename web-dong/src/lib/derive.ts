import type { Cell, Dong, GroupCell } from "./types";

export const UNKNOWN = "가릴 수 없음";
/** Fixed order and colour; colour follows the group, never its rank. Keys are codes of the data files; their texts are in words.ts. */
export const GROUPS = [
  { key: "조선인", color: "#257de0" },
  { key: "일본인", color: "#f47230" },
  { key: "국유지", color: "#00b894" },
  { key: "이왕직", color: "#f2a600" },
  { key: "동양척식", color: "#ee7fac" },
  { key: "그 밖의 회사", color: "#008a17" },
  { key: "외국인", color: "#6a4ce2" },
  { key: "학교·종교·단체", color: "#ec4647" },
  { key: UNKNOWN, color: "#d9d9d9" },
] as const;
export type GroupKey = (typeof GROUPS)[number]["key"];
export const groupOf = (key: string) => GROUPS.find((g) => g.key === key)!;
/** Letter colour that stays readable on the group colour. */
export const inkOn = (key: string) => (key === "외국인" || key === "그 밖의 회사" ? "#ffffff" : "#101215");
/** Ledger class -> group on screen; the same table as build_dong_stats.py, checked by the tests. */
export const GROUP_OF_CLASS: Record<string, string> = {
  "국유(國)": "국유지", "이왕직": "이왕직", "조선인 개인": "조선인", "왕족·종친": "조선인", "일본인 개인": "일본인", "동양척식": "동양척식", "그 밖의 회사·은행": "그 밖의 회사",
  "중국인": "외국인", "그 밖의 외국인·외국 정부": "외국인", "학교·종교·단체": "학교·종교·단체", "동·정 공동": "학교·종교·단체", "가릴 수 없음": "가릴 수 없음",
};
export const REST_COLOR = "#b8b8b8";
export const MAIN: string[] = ["조선인", "일본인", "국유지"];
/** On the map only the three largest groups get their own colour. */
export const mapColor = (key: string) => (MAIN.includes(key) ? groupOf(key).color : REST_COLOR);
export const ROYAL = "왕족·종친";
export const BIG = "한강통";

const EMPTY: Cell = { parcels: 0, area_pyeong: 0, area_unread: 0 };
export const cellOf = (m: Record<string, Cell>, k: string): Cell => m[k] ?? EMPTY;

/** Groups by area, largest first. Undecidable lots never count as an owner group. */
export function ranking(groups: Record<string, GroupCell>) {
  return GROUPS.filter((g) => g.key !== UNKNOWN)
    .map((g) => ({ ...g, ...groups[g.key] }))
    .sort((a, b) => b.area_pyeong - a.area_pyeong);
}

export function lead(d: Dong) {
  const [first, second] = ranking(d.groups);
  return {
    first, second,
    underHalf: (first.area_pct ?? 0) <= 50,
    /** Would the first place change if every undecidable lot went to the second? */
    unsure: second.area_pyeong + d.groups[UNKNOWN].area_pyeong >= first.area_pyeong,
  };
}

export type Summary = Cell & { groups: Record<string, GroupCell>; royal: Cell; dongs: number; leads: Record<string, number>; underHalf: number };

/** Totals of the given dongs, summed from the per-dong figures. */
export function summarize(dongs: Dong[]): Summary {
  const add = (cells: Cell[]): Cell => cells.reduce((s, c) => ({
    parcels: s.parcels + c.parcels, area_pyeong: Math.round((s.area_pyeong + c.area_pyeong) * 10) / 10, area_unread: s.area_unread + c.area_unread,
  }), EMPTY);
  const all = add(dongs);
  const groups = Object.fromEntries(GROUPS.map((g) => {
    const c = add(dongs.map((d) => d.groups[g.key]));
    return [g.key, { ...c, area_pct: (100 * c.area_pyeong) / all.area_pyeong, parcel_pct: (100 * c.parcels) / all.parcels }];
  }));
  const leads: Record<string, number> = Object.fromEntries(GROUPS.map((g) => [g.key, 0]));
  let underHalf = 0;
  for (const d of dongs) { const l = lead(d); leads[l.first.key]++; if (l.underHalf) underHalf++; }
  return { ...all, groups, royal: add(dongs.map((d) => cellOf(d.classes, ROYAL))), dongs: dongs.length, leads, underHalf };
}

/** Fixed steps for the single-group map, so a small share never looks large. */
export const STEPS = [
  { min: 75, word: "step.75", mix: 1 }, { min: 50, word: "step.50", mix: 0.76 }, { min: 25, word: "step.25", mix: 0.52 },
  { min: 10, word: "step.10", mix: 0.32 }, { min: Number.MIN_VALUE, word: "step.1", mix: 0.15 }, { min: 0, word: "step.0", mix: 0 },
] as const;
export const stepOf = (pct: number) => STEPS.find((s) => pct >= s.min)!;
export function tint(hex: string, mix: number) {
  const ch = [1, 3, 5].map((i) => Math.round(255 + (parseInt(hex.slice(i, i + 2), 16) - 255) * mix));
  return `rgb(${ch.join(",")})`;
}
