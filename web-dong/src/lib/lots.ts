import { GROUPS, REST_COLOR, UNKNOWN, groupOf, tint } from "./derive.ts";
import { uniqueDoubtArea } from "./lookup.mjs";
import type { Parcel } from "./parcels";

export { uniqueDoubtArea };

/** public/data/lots/<eid>.json, built by scripts/lots.mjs. A ring is x, y, x, y … in map metres. */
export type LotFile = {
  sheets: string[];
  /** Confirmed. */
  lots: [row: number, sheets: number[], rings: number[][], cx: number, cy: number, r: number][];
  /** An estimated place (추정 on screen): a cell with a number that is not beyond doubt, or a place worked out without reading the number. */
  doubt: [row: number, sheets: number[], rings: number[][], cx: number, cy: number, r: number, area: number, diff: number, why: string[], cut: string[] | 0, outside: 0 | 1, guess?: Guess][];
  cells: [sheets: number[], rings: number[][], cx: number, cy: number, r: number, area: number, numbers: string[] | 0, unread: number, cut: string[] | 0][];
  /** `on`: the confirmed lot the writing touches. */
  spots: [x: number, y: number, on: string | 0][];
  /** Every other lot, with the cells and spots where it may be; none of either when nothing points to a place. */
  lost: [row: number, why: string, cells: number[], spots: number[]][];
  /** Cells without a number. Not lots. */
  blank: [rings: number[][], cx: number, cy: number, r: number, area: number][];
};
/**
 * How a place was estimated. by: the number was read there (also when nothing is said), it was matched by the order of the numbers and the areas,
 * or several lots share one outline that cannot be divided. trust: how sure the AI said it was; never a chance of being right. with: the other rows of a shared outline.
 */
export type Guess = { by: (typeof BASES)[number]; trust?: (typeof TRUSTS)[number]; with?: number[] };
/** The texts are in words.ts, as "by:", "bywhy:" and "trust:". */
export const BASES = ["read", "order", "group"] as const, TRUSTS = ["high", "mid", "low"] as const;
type Area = { rings: number[][]; cx: number; cy: number; r: number };
export type Lot = Area & { row: Parcel; sheets: string[]; group: string };
export type Doubt = Area & { by: Guess["by"]; trust: Guess["trust"] | null; /** The other lots inside the same outline. */ mates: Parcel[]; /** Owner group to colour it by; MIXED when the lots of a shared outline differ. */ group: string; row: Parcel; sheets: string[]; area: number; diff: number; why: string[]; /** Lots whose ground was cut out of this area. */ on: string[]; outside: boolean };
/** A cell or, without a drawn outline, a spot (rings empty) that may belong to the lots in `rows`. */
export type Place = Area & { key: string; sheets: string[]; area: number | null; numbers: string[]; unread: number; on: string | 0; cut: string[]; rows: Parcel[]; /** Lot numbers written here. */ label: string; /** For each of them: is this only one candidate? */ maybe: boolean[]; /** Key into LOST. */ why: string };
export type Stage = "sure" | "doubt" | "placed" | "list";
export type DongLots = {
  lots: Lot[]; /** One path for all lots of a group: drawing cost does not grow with the lots. */ fills: { key: string; path: string }[]; lines: string;
  doubts: Doubt[]; /** Estimated places by owner group, each outline once. */ guesses: { key: string; path: string }[]; places: Place[]; blanks: Area[]; lost: Map<number, { why: string; places: Place[] }>; paths: { doubt: string; cell: string; blank: string };
};

/** Why a number on a cell is not confirmed. The texts are in words.ts, as "doubt:" and "note:". */
export const DOUBT: Record<string, true> = { area: true, one: true, doubt: true, held: true, "gap5.7": true, "gap9.4": true, gap12: true, pair302: true, tiny: true, tiny1: true, redrawn: true, opened: true, shakyno: true, moved: true, judged: true, edge: true };
/** Why a lot has no sure place, and whether its places are only candidates. The texts are in words.ts, as "short:" and "why:". */
export const LOST: Record<string, { maybe?: true }> = {
  joined: {}, area: {}, open: {}, twice: { maybe: true }, whose: { maybe: true }, rule: { maybe: true }, overlap: { maybe: true }, noarea: {},
  reading: { maybe: true }, faint: { maybe: true }, unread: {}, neighbour: {}, table: {}, seam: {},
};

export const pathOf = (rings: number[][]) => rings.map((r) => "M" + r.reduce((s, v, i) => s + (i ? (i % 2 ? " " : "L") : "") + v, "") + "Z").join("");

export function unpackLots(f: LotFile, rows: Parcel[], groupOfClass: Record<string, string>): DongLots {
  const named = (list: number[]) => list.map((i) => f.sheets[i]), all = (list: Area[]) => list.map((l) => pathOf(l.rings)).join("");
  const lots = f.lots.map(([id, sheets, rings, cx, cy, r]) => ({ row: rows[id], sheets: named(sheets), rings, cx, cy, r, group: groupOfClass[rows[id].cls] }));
  const doubts: Doubt[] = f.doubt.map(([id, sheets, rings, cx, cy, r, area, diff, why, on, out]) => ({ row: rows[id], sheets: named(sheets), rings, cx, cy, r, area, diff, why, on: on || [], outside: Boolean(out), by: "read", trust: null, mates: [], group: groupOfClass[rows[id].cls] }));
  // lots with the same outline share one place, said so in the file or not
  const shared = new Map<string, Doubt[]>();
  for (const d of doubts) { const k = String(d.rings), all = shared.get(k); if (all) all.push(d); else shared.set(k, [d]); }
  f.doubt.forEach(([, , , , , , , , , , , g], i) => {
    const d = doubts[i];
    d.mates = [...new Set([...shared.get(String(d.rings))!.map((o) => o.row), ...(g?.with ?? []).map((id) => rows[id])])].filter((r) => r !== d.row);
    d.by = g?.by ?? (d.mates.length ? "group" : "read"); d.trust = g?.trust ?? null;
    if (d.mates.some((r) => groupOfClass[r.cls] !== d.group)) d.group = MIXED;
  });
  const once = [...shared.values()].map((l) => l[0]);
  const cells: Place[] = f.cells.map(([sheets, rings, cx, cy, r, area, numbers, unread, cut], i) => ({ key: `c${i}`, sheets: named(sheets), rings, cx, cy, r, area, numbers: numbers || [], unread, on: 0, cut: cut || [], rows: [], label: "", maybe: [], why: "" }));
  const spots: Place[] = f.spots.map(([cx, cy, on], i) => ({ key: `s${i}`, sheets: [], rings: [], cx, cy, r: 0, area: null, numbers: [], unread: 0, on, cut: [], rows: [], label: "", maybe: [], why: "" }));
  const lost = new Map(f.lost.map(([id, why, c, s]) => {
    const places = [...c.map((i) => cells[i]), ...s.map((i) => spots[i])];
    for (const p of places) { p.rows.push(rows[id]); p.why = why; p.label += `${p.label && "·"}${rows[id].jibun}`; p.maybe.push(Boolean(LOST[why].maybe) || places.length > 1); }
    return [id, { why, places }];
  }));
  const blanks = f.blank.map(([rings, cx, cy, r]) => ({ rings, cx, cy, r }));
  return {
    lots, lines: all(lots), doubts, places: [...cells, ...spots], blanks, lost, paths: { doubt: all(once), cell: all(cells), blank: all(blanks) },
    guesses: [...GROUPS.map((g) => g.key as string), MIXED].map((key) => ({ key, path: all(once.filter((d) => d.group === key)) })).filter((g) => g.path),
    fills: GROUPS.map((g) => ({ key: g.key as string, path: all(lots.filter((l) => l.group === g.key)) })).filter((g) => g.path),
  };
}
/** What was picked: a confirmed lot, one in doubt, one with possible places (or none), or a cell without a number. */
export type Picked = { lot: Lot } | { doubt: Doubt } | { lost: { row: Parcel; why: string; places: Place[] } } | { blank: true };
export function pickRow(d: DongLots, row: Parcel): Picked | null {
  const lot = d.lots.find((l) => l.row.id === row.id), doubt = d.doubts.find((l) => l.row.id === row.id), lost = d.lost.get(row.id);
  return lot ? { lot } : doubt ? { doubt } : lost ? { lost: { row, ...lost } } : null;
}
/** The lot numbers of a place, each marked when the place is only a candidate for it. */
export const placeName = (p: Place, candidate: string, dot = "·") => p.rows.map((r, i) => r.jibun + (p.maybe[i] ? candidate : "")).join(dot);
export const lotColor = (group: string) => groupOf(group).color;
/** Lots of different owner groups inside one outline. */
export const MIXED = "mixed";
/** An estimated place: its group's colour in thin lines on a pale ground of the same colour, so it stays apart from a confirmed lot in grey print too. */
export const guessInk = (group: string) => (group === MIXED || group === UNKNOWN ? { line: "#80868f", ground: group === MIXED ? tint(REST_COLOR, 0.3) : "#ffffff" } : { line: lotColor(group), ground: tint(lotColor(group), 0.22) });
export const guessFill = (group: string) => `url(#guess${group === MIXED ? "-mixed" : GROUPS.findIndex((g) => g.key === group)})`;
/** Width in pixels of one line and its gap: closer when the lots are small on screen. `k` is pixels per metre. */
export const guessStep = (k: number) => Math.max(4.2, Math.min(8, 3.2 + 1.5 * k));

export type Standing = { stage: Stage; /** Codes: "doubt" ones for the stage doubt, "short" ones for the rest. */ why: string[]; /** Per cent between map and ledger. */ diff: number; /** How an estimated place was found, when the file says so. */ by?: Guess["by"] };
/** Where each ledger row of the dong stands; the four stages make the whole ledger. */
export function stagesOf(f: LotFile): Map<number, Standing> {
  const m = new Map<number, Standing>(f.lots.map((l) => [l[0], { stage: "sure", why: [], diff: 0 }]));
  for (const d of f.doubt) m.set(d[0], { stage: "doubt", why: d[8], diff: Math.abs(d[7]), by: d[11]?.by });
  for (const [id, why, c, s] of f.lost) m.set(id, { stage: c.length || s.length ? "placed" : "list", why: [why], diff: 0 });
  return m;
}

/** The area under a map point, by even-odd count of its edges. */
export function lotAt<T extends { rings: number[][] }>(lots: T[], x: number, y: number): T | null {
  return lots.find((l) => {
    let inside = false;
    for (const r of l.rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
      if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside;
    return inside;
  }) ?? null;
}
export type Hit = { lot: Lot } | { doubt: Doubt } | { place: Place } | { blank: number };
/** What lies under a point, the surest first; `reach` is how near a spot must be, in metres. */
export function hitAt(d: DongLots, x: number, y: number, grey: boolean, reach: number): Hit | null {
  const spot = grey ? d.places.find((p) => !p.rings.length && Math.hypot(p.cx - x, p.cy - y) < reach) : undefined;
  if (spot) return { place: spot };
  const lot = lotAt(d.lots, x, y);
  if (lot) return { lot };
  if (!grey) return null;
  const doubt = lotAt(d.doubts, x, y);
  if (doubt) return { doubt };
  const place = lotAt(d.places, x, y);
  if (place) return { place };
  const blank = lotAt(d.blanks, x, y);
  return blank ? { blank: d.blanks.indexOf(blank) } : null;
}
