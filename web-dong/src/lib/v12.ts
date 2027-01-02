"use client";

import { useEffect, useState } from "react";

export type GwanboItem = [
  id: string,
  era: string,
  date: string,
  issuer: string,
  no: string,
  kind: string,
  title: string,
  summary: string,
  dong_ids: string[],
  bjd: string[],
  src: string,
  vt: string,
];

export type GwanboLag = [id: string, label: string, type: string, notice_dt: string, exec_dt: string, days: number, years: number];

export type GwanboTimeline = {
  schema: string;
  pub_grade: string;
  period: string;
  kinds: Record<string, string>;
  notice_1936_722_resolution: { no: string; dt: string; gz: string; note: string };
  counts: { total: number; by_era: Record<string, number>; by_kind: Record<string, number>; lags: number };
  lags: GwanboLag[];
  items: GwanboItem[];
};

export type NdlBenchmark = [
  key: string,
  rank_hj: string,
  cls_hj: string,
  lot_ref: string,
  eid: string,
  p1913: { printed: string; yen_per_tsubo: number; is_range: boolean; koma: number; hanja_1913: string } | null,
];

export type NdlAnnual = [y: number, p: (number | null)[], r: (number | null)[], yld: (number | null)[], yoy: (number | null)[]];

export type NdlPopRow = [
  k25: number | null,
  hj27: string,
  eid: string,
  a25: number | null,
  sh: number,
  jp25: number | null,
  kr25: number | null,
  fg25: number | null,
  t25: number | null,
  d25: number | null,
  a23: number | null,
  jp23: number | null,
  kr23: number | null,
  fg23: number | null,
  t23: number | null,
  d23: number | null,
  chg: number | null,
];

export type NdlTimeseries = {
  schema: string;
  pub_grade: string;
  sources: string[];
  notes: string[];
  series_keys: string[];
  benchmarks: NdlBenchmark[];
  annual_1914_1925: NdlAnnual[];
  coverage: { years: number; pop_rows_1925: number; pop_rows_1923: number; unique_1912_eids: number };
  pop_1923_1925: NdlPopRow[];
};

export type VworldDongRow = [
  eid: string,
  dong_ko: string,
  bu: string,
  mt: number,
  t26: string[],
  n12: number,
  m: number,
  mr: number,
  surv: number,
  immut: number,
  immut_m: number,
  sj: number,
  p13: number | null,
  sp_m: number | null,
  mg_m: number | null,
  m2s: number | null,
  jc_m: number | null,
  rf_m: number | null,
  e1: number | null,
  e2: number | null,
  e3: number | null,
];

export type Landmark = {
  id: string;
  label: string;
  bjd: string;
  eid: string;
  count: number;
  base12: [string, string, number, string][];
  ev: [string, string, string, string, number | null, string][];
};

export type VworldSummary = {
  schema: string;
  pub_grade: string;
  period: string;
  coverage_note: string;
  cohorts: Record<string, { total_1912: number; matched_in_al_d157: number; strict_immutable?: number; jibun_surviving_2026: number }>;
  area_band_highlights: Record<string, number>;
  decades_gyeongseong_190: [string, number, number, number, number, number, number, number, number, number, number][];
  dongs_186: VworldDongRow[];
  landmarks_6: Landmark[];
  genealogy_highlights: {
    audit: { bjdongs: number; tested: number; matched: number; rate_pct: number; split_links: number; merge_links: number };
    top_split: [string, string, string, string | null, number, number, number, string | null, number | null][];
    top_merge: [string, string, string, string | null, number, number, number, string | null, number | null][];
  };
  five_waves: [string, string, number][];
  gangnam_agg_peaks: {
    core5_years: Record<string, { total: number; guhoek_60: number; guhoek_62: number; jimok_40: number; to_dae_40: number; to_dae_62: number }>;
    dongs: Record<string, [bjd: string, g62_tot: number, j40_tot: number, peak_62: [year: number, count: number] | null]>;
    galhyeon_peak_62: [year: number, count: number];
    grade_note: string;
  };
};

export type StoryStep = {
  n: number;
  era: string;
  h: string;
  m: Record<string, number | string>;
  ko: string;
  ja: string;
  en: string;
  d?: string[];
  g?: string[];
  f?: number;
};

export type StoryItem = {
  id: string;
  pub_grade: string;
  stage: number;
  axes: string[];
  title: { ko: string; ja: string; en: string };
  steps: StoryStep[];
};

export type Stories133 = {
  schema: string;
  version: string;
  disclosure: { ko: string[]; ja: string[]; en: string[] };
  stories: StoryItem[];
};

export type V12Bundle = {
  gwanbo: GwanboTimeline;
  ndl: NdlTimeseries;
  vworld: VworldSummary;
  stories: Stories133;
};

let cache: Promise<V12Bundle> | null = null;

export function loadV12(): Promise<V12Bundle> {
  if (!cache) {
    const get = <T,>(path: string) =>
      fetch(path).then((r) => (r.ok ? (r.json() as Promise<T>) : Promise.reject(new Error(`${path}: ${r.status}`))));
    cache = Promise.all([
      get<GwanboTimeline>("/data/v12/gwanbo_timeline.json"),
      get<NdlTimeseries>("/data/v12/ndl_1914_1927.json"),
      get<VworldSummary>("/data/v12/vworld_116yr_dong.json"),
      get<Stories133>("/data/v12/stories_133yr.json"),
    ]).then(([gwanbo, ndl, vworld, stories]) => ({ gwanbo, ndl, vworld, stories }));
    cache.catch(() => { cache = null; });
  }
  return cache;
}

export function useV12(enabled = true): { data: V12Bundle | null; error: boolean } {
  const [data, setData] = useState<V12Bundle | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadV12()
      .then((b) => { if (alive) setData(b); })
      .catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [enabled]);
  return { data, error };
}

export const dongFate = (b: V12Bundle, eid: string): VworldDongRow | null =>
  b.vworld.dongs_186.find((r) => r[0] === eid) ?? null;

export const dongPop = (b: V12Bundle, eid: string): NdlPopRow[] =>
  b.ndl.pop_1923_1925.filter((r) => r[2] === eid);

export const dongNotices = (b: V12Bundle, eid: string): GwanboItem[] =>
  b.gwanbo.items.filter((x) => x[8].includes(eid));

export const dongLandmarks = (b: V12Bundle, eid: string): Landmark[] =>
  b.vworld.landmarks_6.filter((lm) => lm.eid === eid);

export const BENCH_COLORS = [
  "#1d4ed8", "#2563eb", "#b91c1c", "#0f766e", "#047857", "#d97706", "#6d28d9", "#9333ea", "#4b5563",
];

// v1.2.1 lazy-loaded layers (0 KB on initial load, 0 personal names, 0 external URLs)
export type FutureHeritageItem = [
  id: string,
  title: string,
  gu: string,
  field: string,
  type: string,
  year: number,
  built: string,
  lon: number,
  lat: number,
  eid: string,
  dong12: string,
  jibun12: string,
  jimok12: string,
  owner12: string,
  match: string,
  fate: string,
  jm26: string,
  ev26: number,
];

export type FutureHeritageData = {
  schema: string;
  pub_grade: string;
  source: string;
  cols: string[];
  count: number;
  items: FutureHeritageItem[];
};

export type HgisSymbol = [
  id: string,
  ko: string,
  hj: string,
  cls: string,
  sub: string,
  yr: number,
  lon: number,
  lat: number,
  ref: string,
];

export type HgisData = {
  schema: string;
  pub_grade: string;
  source: string;
  symbol_cols: string[];
  symbols: HgisSymbol[];
  rail_lines: [lineName: string, pts: [lon: number, lat: number][]][];
  rail_stations: [name: string, line: string, lon: number, lat: number][];
  admin_cols: string[];
  admin_by_eid: Record<string, [yr: string, before: string, after: string][]>;
  counts: { symbols: number; rail_lines: number; rail_stations: number; admin_dongs: number; admin_rows: number };
};

let fhCache: Promise<FutureHeritageData> | null = null;
export function loadFutureHeritage(): Promise<FutureHeritageData> {
  if (!fhCache) {
    fhCache = fetch("/data/v12/future_heritage.json").then((r) =>
      r.ok ? (r.json() as Promise<FutureHeritageData>) : Promise.reject(new Error(`future_heritage: ${r.status}`)),
    );
    fhCache.catch(() => { fhCache = null; });
  }
  return fhCache;
}

export function useFutureHeritage(enabled: boolean): { data: FutureHeritageData | null; error: boolean } {
  const [data, setData] = useState<FutureHeritageData | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadFutureHeritage().then((d) => { if (alive) setData(d); }).catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [enabled]);
  return { data, error };
}

let hgCache: Promise<HgisData> | null = null;
export function loadHgis(): Promise<HgisData> {
  if (!hgCache) {
    hgCache = fetch("/data/v12/hgis_gyeongseong.json").then((r) =>
      r.ok ? (r.json() as Promise<HgisData>) : Promise.reject(new Error(`hgis_gyeongseong: ${r.status}`)),
    );
    hgCache.catch(() => { hgCache = null; });
  }
  return hgCache;
}

export function useHgis(enabled: boolean): { data: HgisData | null; error: boolean } {
  const [data, setData] = useState<HgisData | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadHgis().then((d) => { if (alive) setData(d); }).catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [enabled]);
  return { data, error };
}

// v1.3.0 lazy-loaded Seoul History Archive KOGL Type 1 map overlays (1936, 1940, 1946)
export type ArchiveOverlay = {
  id: string;
  period: string;
  webp: string;
  artifactId: string;
  fileId: string;
  title: string;
  scale: string;
  widthPx: number;
  heightPx: number;
  sizeKB: number;
  box: [number, number, number, number];
  bounds: [number, number, number, number];
  gcpCount: number;
  rmsMeters: number;
  loocvRmsMeters: number;
  koglType: string;
  attribution: string;
  sha256: string;
};

export type OverlayManifest = {
  schema: string;
  crs: string;
  model: string;
  overlays: ArchiveOverlay[];
};

let ovCache: Promise<OverlayManifest> | null = null;
export function loadOverlayManifest(): Promise<OverlayManifest> {
  if (!ovCache) {
    ovCache = fetch("/data/overlays/overlay_manifest.json").then((r) =>
      r.ok ? (r.json() as Promise<OverlayManifest>) : Promise.reject(new Error(`overlay_manifest: ${r.status}`)),
    );
    ovCache.catch(() => { ovCache = null; });
  }
  return ovCache;
}

export function useOverlayManifest(enabled: boolean): { data: OverlayManifest | null; error: boolean } {
  const [data, setData] = useState<OverlayManifest | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadOverlayManifest().then((d) => { if (alive) setData(d); }).catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [enabled]);
  return { data, error };
}
