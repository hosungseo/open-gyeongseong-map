"use client";

import { useEffect, useState } from "react";

export type EraId = "1912" | "1927" | "1936" | "1950" | "2026";
export const ERAS: EraId[] = ["1912", "1927", "1936", "1950", "2026"];

export type EraI18nBase = {
  tab_label: string;
  title: string;
  subtitle: string;
  disclaimer: string;
  [k: string]: string;
};

export type PriceBenchmark1927 = {
  key: string;
  pub_grade: string;
  cls: string;
  eid: string;
  dong: string;
  p1913: number | null;
  p1914: number | null;
  p1925: number | null;
  mult: number | null;
  r1914: number | null;
  r1925: number | null;
  y1914: number | null;
  y1925: number | null;
  p: (number | null)[];
  r: (number | null)[];
  yld: (number | null)[];
};

export type Era1927 = {
  schema: string;
  era: number;
  i18n: {
    ko: EraI18nBase;
    ja: EraI18nBase;
    en: EraI18nBase;
    bu: Record<string, Record<string, string>>;
    fac_kind: Record<string, Record<string, string>>;
    fac_group: Record<string, Record<string, string>>;
    gwanbo_kind: Record<string, Record<string, string>>;
    benchmark: Record<string, Record<string, string>>;
  };
  summary: {
    dongs_1912: number;
    ndl_1925_rows: number;
    parcels_1912: number;
    area_1912_pyeong: number;
    pop_1925_total: number;
    pop_1925_kr: number;
    pop_1925_jp: number;
    pop_1925_foreign: number;
    pop_1925_kr_pct: number;
    pop_1925_jp_pct: number;
    area_1925_tsubo: number;
    avg_density_1925_per_1000: number;
    price1913_dongs: number;
    upper_dae_1914_yen: number;
    upper_dae_1925_yen: number;
    upper_dae_multiple: number;
    facilities_total: number;
    facilities_dongs: number;
    facilities_by_group: Record<string, number>;
    gwanbo_count: number;
    vworld: {
      total_seoul_rows: number;
      matched_unique_rows: number;
      split: number;
      merge: number;
      jimok_change: number;
      new_reg: number;
      road_inc: number;
      years: number[];
      counts: number[];
    };
  };
  dongs: { cols: string[]; rows: (string | number | null)[][] };
  facilities: { cols: string[]; rows: (string | number | null)[][] };
  gwanbo: { cols: string[]; rows: (string | number | string[])[][] };
  price_benchmarks: { years: number[]; items: PriceBenchmark1927[] };
  sources: { id: string; label: string; license: string }[];
};

export type AnnexZone1936 = {
  id: string;
  county: string;
  myeon: string;
  hanja: string;
  scope: string;
  color: string;
  status: string;
  label_pos: [number, number];
  poly: [number, number][];
  ris: string[];
  vw_total: number;
  pre36: number;
  from36: number;
  ratio: number;
  peak_yr: number;
  peak_cnt: number;
  by_yr: number[];
  note: string;
};

export type Era1936 = {
  schema: string;
  era: number;
  i18n: {
    ko: EraI18nBase;
    ja: EraI18nBase;
    en: EraI18nBase;
    annex: Record<string, Record<string, string>>;
    county: Record<string, Record<string, string>>;
    excluded: Record<string, Record<string, string>>;
    kind: Record<string, Record<string, string>>;
  };
  meta: {
    expansion_ratio: number;
    core_dongs: number;
    core_parcels: number;
    core_pyeong: number;
    core_km2: number;
    vw_1928_1945: number;
    vw_core_1928_45: number;
    vw_annex_1928_45: number;
    vw_excluded_1928_45: number;
    vw_peak_year: number;
    vw_peak_count: number;
  };
  overlay_ref: {
    artifact_id: string;
    file_id: string;
    scale: string;
    bounds: number[];
    rotation_deg: number;
    rms_m: number;
    loocv_rms_m: number;
    gcp_count: number;
    kogl_type: string;
    attribution: string;
  };
  annex_zones: AnnexZone1936[];
  excluded_zones: { id: string; name: string; county: string; lon: number; lat: number; note: string }[];
  vworld_years: number[];
  vworld_yearly: { cols: string[]; rows: number[][] };
  vworld_dongs: { cols: string[]; rows: (string | number | number[])[][] };
  timeline: {
    id: string;
    date: string;
    year: number;
    no: string;
    kind: string;
    is1936: boolean;
    spotlight: boolean;
    focus: [number, number] | null;
    title_ko: string;
    title_ja: string;
    title_en: string;
    summary: string;
  }[];
  road_standards: { grade_ko: string; grade_ja: string; grade_en: string; width: string; note: string }[];
  sources: { name: string; license: string; detail: string }[];
};

export type Region1950 = {
  id: string;
  ri: string;
  group: string;
  modern: string;
  lon: number;
  lat: number;
  has_1950: boolean;
  ledger_id: string | null;
  rows_cnt: number;
  area_pyeong: number;
  avg_pyeong: number | null;
  dap_pct: number | null;
  jeon_pct: number | null;
  forest_pct: number | null;
  vested_pct: number | null;
  purchased_pct: number | null;
  unknown_dist_pct: number | null;
  dongcheok_pct: number | null;
  dongcheok_rows: number;
  dongcheok_area_pyeong: number;
  dongcheok_1912_lots?: number;
  dongcheok_1912_area_pyeong?: number;
  dongcheok_1912_area_pct?: number;
  coverage_note: string;
};

export type Era1950Suburbs = {
  schema: string;
  era: number;
  privacy: { mode: string; license_status: string; pii_count: number; individual_parcel_rows: number; external_urls: number };
  i18n: {
    ko: EraI18nBase;
    ja: EraI18nBase;
    en: EraI18nBase;
    ri: Record<string, Record<string, string>>;
    group: Record<string, Record<string, string>>;
  };
  group_totals: {
    eonju_7ri: { ri_count: number; rows_cnt: number; area_pyeong: number; dap_pct: number; jeon_pct: number; vested_pct: number; purchased_pct: number; dongcheok_pct: number };
    sindong_2ri: { ri_count: number; rows_cnt: number; area_pyeong: number; vested_pct: number; purchased_pct: number; dongcheok_pct: number };
  };
  regions: Region1950[];
  official_checks: {
    seocho_0858: { official_total_pyeong: number; extracted_total_pyeong: number; diff_total: number };
    banpo_0874: { official_total_pyeong: number; extracted_total_pyeong: number; diff_total: number };
  };
  yeongdong_waves: {
    waves: {
      wave: number;
      year: number;
      label_ko: string;
      label_ja: string;
      label_en: string;
      core5_total: number;
      core5_g62: number;
      all9_total: number;
      all9_g62: number;
      lead_dongs: string[];
    }[];
    dongs: {
      dong: string;
      ri_1950: string;
      bjd: string;
      total_rows: number;
      guhoek_62_total: number;
      jimok_40_total: number;
      peak_g62: [number, number] | null;
      w1982_g62: number;
      w1986_g62: number;
      w1988_g62: number;
    }[];
    curve_cols: string[];
    core5_curve_1965_1995: number[][];
    all9_curve_1965_1995: number[][];
  };
  sources: { id: string; label: string; license: string }[];
};

const cache = new Map<string, Promise<unknown>>();
function loadJson<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    const p = fetch(path).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${path}: ${r.status}`))));
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return cache.get(path) as Promise<T>;
}

function useLazy<T>(path: string, enabled: boolean): { data: T | null; error: boolean } {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadJson<T>(path)
      .then((d) => { if (alive) setData(d); })
      .catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [path, enabled]);
  return { data, error };
}

export type Seoul2026Cliff = {
  id: string;
  ko: string;
  ja: string;
  en: string;
  border_m: number | null;
  a_eid: string;
  b_eid: string;
  p13: [number, number];
  n26: [number, number];
  med26_man: [number, number];
  mean26_man: [number, number];
  strict_med_man: [number | null, number | null];
  r13: number;
  r26_med: number;
  r26_mean: number;
  r26_strict: number | null;
  compress_pct: number;
  shared_note: boolean;
};

export type Seoul2026Overlay = {
  schema: string;
  era: number;
  unit_note: string;
  privacy: { pii_count: number; pub_grade: string; external_urls: number };
  i18n: {
    ko: EraI18nBase & { use_labels: Record<string, string>; mt_labels: Record<string, string> };
    ja: EraI18nBase & { use_labels: Record<string, string>; mt_labels: Record<string, string> };
    en: EraI18nBase & { use_labels: Record<string, string>; mt_labels: Record<string, string> };
    gu: Record<string, Record<string, string>>;
  };
  meta: {
    jiga_rows: number;
    jiga_valid: number;
    bldg_total: number;
    bldg_main: number;
    bldg_jiga_matched: number;
    trade_5gu_valid: number;
    culture_5gu: number;
    parks_5gu: number;
    strict_114yr_1to1_n: number;
    strict_114yr_with_jiga: number;
    strict_114yr_with_bldg: number;
    spearman_108_med: number;
    spearman_108_mean?: number;
    spearman_107_excl_cs: number;
    spearman_1to1: number;
    spearman_1to1_excl_cs?: number;
    spearman_strict_min5: number;
  };
  cliffs: Seoul2026Cliff[];
  shifts_108: {
    cols: string[];
    up: (string | number)[][];
    down: (string | number)[][];
  };
  owners: {
    cols: string[];
    rows: {
      k: string;
      lbl: Record<string, string>;
      strict: (number | null)[];
      all1to1: (number | null)[];
    }[];
    ols: {
      ref: string;
      all1to1_jiga_fe: { n: number; r2: number; fx: Record<string, number[]> };
      all1to1_floors_fe: { n: number; r2: number; fx: Record<string, number[]> };
      strict_jiga_fe?: { n: number; r2: number; fx: Record<string, number[]> };
      strict_floors_fe?: { n: number; r2: number; fx: Record<string, number[]> };
    };
  };
  oldest_15: { cols: string[]; rows: (string | number)[][] };
  parks_5gu: { cols: string[]; rows: (string | number)[][] };
  gu_summary: Record<string, number[]>;
  dongs: { cols: string[]; rows: (string | number | null)[][] };
};

export const useEra1927 = (on: boolean) => useLazy<Era1927>("/data/v14/era_1927.json", on);
export const useEra1936 = (on: boolean) => useLazy<Era1936>("/data/v14/era_1936.json", on);
export const useEra1950 = (on: boolean) => useLazy<Era1950Suburbs>("/data/v14/era_1950_suburbs.json", on);
export const useEra2026 = (on: boolean) => useLazy<Seoul2026Overlay>("/data/v14/seoul_2026_overlay.json", on);
