export type Cell = { parcels: number; area_pyeong: number; area_unread: number };
export type GroupCell = Cell & { area_pct: number | null; parcel_pct: number; area_pct_max?: number | null };
export type Dong = Cell & {
  eid: string; dong: string; /** As written on the first page of its ledger. */ hanja: string; bu: string; book_mngno: string;
  gyeolbeon: number;
  groups: Record<string, GroupCell>; classes: Record<string, Cell>; jimok: Record<string, Cell>; co_owned: Cell;
  ledger_total: { status: string; parcels: number | null; area_pyeong: number | null; page: number | null; side: string | null; diff_parcels: number | null; diff_area_pyeong: number | null };
  open_side: string | null; /** Part of the dashed side was joined again along large lots. */ fitted?: boolean;
};
export type Total = Cell & { dongs: number; gyeolbeon: number; groups: Record<string, GroupCell>; classes: Record<string, Cell>; jimok: Record<string, Cell>; co_owned: Cell };
export type Shape = { eid: string; path: string; box: [number, number, number, number]; cx: number; cy: number; r: number };
export type Fact = {
  id: string; group: string; source_title: string; source_year: string; pages: string; text: string; note?: string; certainty: string;
  /** Set when the figures are not about Gyeongseong. */
  area: string | null;
  compare?: { report: Counted & { as_of: string }; ledger_1912: { with_yiwangjik: Counted; without_yiwangjik: Counted } };
};
type Counted = { parcels: number; area_pyeong: number };
export type Facility = { name: string; name_ja: string; kind: string; from: string[]; at: [number, number]; /** False south of the last control point, where the place is not reliable. */ sure: boolean; eid: string | null };
export type OldMap = { title: string; year: number; image: string; box: [number, number, number, number]; /** Mismatch with the 1912 sheets, metres. */ fit_m: number; /** Map y below which nothing ties the old map to the 1912 sheets. */ sure_to: number; facilities: Facility[] };
/** How many lots of a dong have an outline, and the ground they cover. The outlines are in /data/lots/<eid>.json */
export type LotIndex = Record<string, { n: number; /** Not confirmed: number in doubt, possible place on the map, in the list only. With n they make the ledger. */ doubt: number; placed: number; list: number; /** Cells without a number; not lots. */ blank: number; /** Of the outline file it was made from. */ sha: string; box: [number, number, number, number] }>;
/** A 1:600 sheet named on the index of its bundle that we do not hold; `pct` is the part of the dong on it. */
export type Missing = { eid: string; bundle: string; no: number; pct: number; detail_lots: number };
export type View = {
  /** Edition of the ledger the figures come from, e.g. "1.3.7". */
  edition: string;
  missing: Missing[];
  lots: LotIndex;
  old_map: OldMap | null;
  /** Confirmed lots more than 10% outside their own dong, before and after the outlines were moved onto the 1:600 sheets. */
  fit: { lots: number; before_out10: number; after_out10: number; left: [string, string, number][]; printed_km: number; lot_ink_km: number; dashed_km: number };
  facts: Fact[];
  /** Sheets of other villages bound into two books; not counted. */
  excluded: { dong: string; page: number; village: string; village_ko: string; jibun: string }[];
  placeholder: boolean;
  source: { stats_sha256: string; parcels_file: string; owners_file: string };
  ledger_check: { dongs_with_total: number; dongs_without_total: string[]; area_equal: number; parcels_equal: number; both_equal: number; area_diff_over_1pct: string[] };
  total: Total;
  dongs: Dong[];
  map: { box: [number, number, number, number]; shapes: Shape[]; solid: string; broken: string; /** eid -> dashed sides */ open: Record<string, string>; /** Dongs whose printed line covers less than half the edge. */ loose: { eid: string; drawn_pyeong: number; ledger_pyeong: number }[] };
};
