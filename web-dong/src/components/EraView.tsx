"use client";

import { useMemo, useState } from "react";
import { useLang } from "@/lib/lang";
import { toMetres } from "@/lib/lookup.mjs";
import { n } from "@/lib/say";
import type { View } from "@/lib/types";
import { useOverlayManifest } from "@/lib/v12";
import { type Era1927, type Era1936, type Era1950Suburbs, type EraId, type Seoul2026Overlay, useEra1927, useEra1936, useEra1950, useEra2026 } from "@/lib/v14";

type Metric27 = "dens" | "price" | "vw";
type Metric26 = "jiga" | "shift" | "floors" | "culture" | "trade";

function scaleColor(val: number | null, max: number, palette: string[]): string {
  if (val === null || val <= 0 || max <= 0) return "#eef0f3";
  const ratio = Math.min(1, val / max);
  const idx = Math.min(palette.length - 1, Math.floor(ratio * palette.length));
  return palette[idx];
}

const BLUE = ["#dbeafe", "#93c5fd", "#60a5fa", "#2563eb", "#1e3a8a"];
const AMBER = ["#fef3c7", "#fcd34d", "#f59e0b", "#d97706", "#92400e"];
const TEAL = ["#ccfbf1", "#5eead4", "#14b8a6", "#0f766e", "#115e59"];
const INDIGO = ["#e0e7ff", "#a5b4fc", "#818cf8", "#4f46e5", "#312e81"];
const ROSE_RED = ["#ffe4e6", "#fda4af", "#fb7185", "#e11d48", "#881337"];
const JIGA_PAL = ["#fef3c7", "#fde68a", "#fbbf24", "#ea580c", "#b91c1c", "#7f1d1d"];

function logColor(val: number | null, min: number, max: number, palette: string[]): string {
  if (val === null || val <= 0 || max <= min) return "#eef0f3";
  const r = Math.min(1, Math.max(0, (Math.log10(val) - Math.log10(min)) / (Math.log10(max) - Math.log10(min))));
  const idx = Math.min(palette.length - 1, Math.floor(r * palette.length));
  return palette[idx];
}

function shiftColor(val: number | null): string {
  if (val === null) return "#eef0f3";
  if (val >= 35) return "#0f766e";
  if (val >= 15) return "#2dd4bf";
  if (val > -15) return "#cbd5e1";
  if (val > -35) return "#fb7185";
  return "#be123c";
}

function fmtMan(val: number | null | undefined, unit: string): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "—";
  return `${n(Math.round(val))}${unit}`;
}

function Era1927View({ data, view, onOpen1912 }: { data: Era1927; view: View; onOpen1912: (eid: string) => void }) {
  const { lang, t, dot } = useLang();
  const [metric, setMetric] = useState<Metric27>("dens");
  const [facOn, setFacOn] = useState(true);
  const [facGroup, setFacGroup] = useState<string>("all");
  const [pickedEid, setPickedEid] = useState<string | null>(null);

  const col = useMemo(() => Object.fromEntries(data.dongs.cols.map((c, i) => [c, i])), [data]);
  const byEid = useMemo(() => {
    const m = new Map<string, (string | number | null)[]>();
    for (const r of data.dongs.rows) m.set(String(r[col.eid]), r);
    return m;
  }, [data, col]);
  const maxVal = useMemo(() => {
    const key = metric === "dens" ? "dens25_per_1000" : metric === "price" ? "price_1913_yen" : "vw_total";
    return Math.max(1, ...data.dongs.rows.map((r) => Number(r[col[key]] ?? 0)));
  }, [data, col, metric]);

  const fCol = useMemo(() => Object.fromEntries(data.facilities.cols.map((c, i) => [c, i])), [data]);
  const facGroups = useMemo(() => Object.keys(data.summary.facilities_by_group), [data]);
  const facList = useMemo(
    () => data.facilities.rows.filter((r) => facGroup === "all" || String(r[fCol.group]) === facGroup),
    [data, fCol, facGroup],
  );
  const picked = pickedEid ? byEid.get(pickedEid) ?? null : null;
  const [bx0, by0, bx1, by1] = view.map.box;
  const vb = `${bx0 - 300} ${by0 - 300} ${bx1 - bx0 + 600} ${by1 - by0 + 600}`;
  const tx = data.i18n[lang];

  return (
    <div className="eraPane" data-era-pane="1927">
      <div className="eraHead">
        <div>
          <h2>{tx.title}</h2>
          <p className="muted">{tx.subtitle}</p>
        </div>
        <div className="eraControls">
          <span className="seg" role="group" aria-label={t("era.metric")}>
            {(["dens", "price", "vw"] as Metric27[]).map((m) => (
              <button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)}>
                {t(`era.27.m.${m}`)}
              </button>
            ))}
          </span>
          <label className="eraChk">
            <input type="checkbox" checked={facOn} onChange={(e) => setFacOn(e.target.checked)} /> {t("era.27.fac")} ({n(data.summary.facilities_total)})
          </label>
        </div>
      </div>
      <div className="eraKpis">
        <div className="eraKpi"><small>{t("era.27.k.pop")}</small><b>{n(data.summary.pop_1925_total)}</b><span>KR {data.summary.pop_1925_kr_pct}% · JP {data.summary.pop_1925_jp_pct}%</span></div>
        <div className="eraKpi"><small>{t("era.27.k.dens")}</small><b>{data.summary.avg_density_1925_per_1000}</b><span>/ 1,000</span></div>
        <div className="eraKpi"><small>{t("era.27.k.upper")}</small><b>{data.summary.upper_dae_multiple}×</b><span>{data.summary.upper_dae_1914_yen} → {data.summary.upper_dae_1925_yen}</span></div>
        <div className="eraKpi"><small>{t("era.27.k.vw")}</small><b>{n(data.summary.vworld.matched_unique_rows)}</b><span>1912–1927</span></div>
      </div>
      <div className="eraGrid">
        <div className="eraMapCard">
          <svg viewBox={vb} className="eraSvg" aria-label={tx.title}>
            {view.map.shapes.map((s) => {
              const row = byEid.get(s.eid);
              const val = row ? Number(row[col[metric === "dens" ? "dens25_per_1000" : metric === "price" ? "price_1913_yen" : "vw_total"]] ?? 0) : null;
              const fill = scaleColor(val, maxVal, metric === "dens" ? BLUE : metric === "price" ? AMBER : TEAL);
              const on = s.eid === pickedEid;
              return (
                <path
                  key={s.eid}
                  d={s.path}
                  fill={fill}
                  stroke={on ? "#111827" : "#64748b"}
                  strokeWidth={on ? 28 : 8}
                  fillRule="evenodd"
                  style={{ cursor: "pointer" }}
                  onClick={() => setPickedEid(s.eid)}
                />
              );
            })}
            {facOn && facList.map((f) => {
              const fx = Number(f[fCol.x]), fy = Number(f[fCol.y]);
              return <circle key={String(f[fCol.id])} cx={fx} cy={fy} r={52} fill="#b91c1c" stroke="#fff" strokeWidth={18} pointerEvents="none" />;
            })}
          </svg>
          {facOn && (
            <div className="eraChips">
              <button type="button" className={facGroup === "all" ? "on" : ""} onClick={() => setFacGroup("all")}>{t("era.all")} ({n(data.facilities.rows.length)})</button>
              {facGroups.map((g) => (
                <button key={g} type="button" className={facGroup === g ? "on" : ""} onClick={() => setFacGroup(g)}>
                  {data.i18n.fac_group[g]?.[lang] ?? g} ({n(data.summary.facilities_by_group[g])})
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="eraSide">
          {picked ? (
            <div className="eraCard">
              <h3>{lang === "ko" ? String(picked[col.dong]) : String(picked[col.hanja])}</h3>
              <p className="muted">
                {data.i18n.bu[String(picked[col.bu])]?.[lang] ?? String(picked[col.bu])} {dot} 1912: {n(Number(picked[col.parcels_1912] ?? 0))} ({n(Number(picked[col.area_1912_pyeong] ?? 0))})
                {Number(picked[col.vw_shared]) === 1 && <> <span className="v12Tag warn">{t("era.27.shared")}</span></>}
              </p>
              <dl className="eraDl">
                <div><dt>{t("era.27.k.pop")}</dt><dd>{picked[col.pop25_total] !== null ? n(Number(picked[col.pop25_total])) : "—"}</dd></div>
                <div><dt>{t("era.27.k.dens")}</dt><dd>{picked[col.dens25_per_1000] !== null ? String(picked[col.dens25_per_1000]) : "—"}</dd></div>
                <div><dt>1913</dt><dd>{picked[col.price_1913_yen] !== null ? String(picked[col.price_1913_yen]) : "—"}</dd></div>
                <div><dt>1912–27 V-World</dt><dd>{n(Number(picked[col.vw_total] ?? 0))}</dd></div>
                <div><dt>{t("era.27.fac")}</dt><dd>{n(Number(picked[col.fac_cnt] ?? 0))}</dd></div>
              </dl>
              <button type="button" className="v12Jump" onClick={() => onOpen1912(String(picked[col.eid]))}>{t("v12.openDong")} →</button>
            </div>
          ) : (
            <div className="eraCard">
              <h3>{t("era.27.cmp")}</h3>
              <p className="muted">{t("era.27.pickHint")}</p>
              <dl className="eraDl">
                <div><dt>1912</dt><dd>{n(data.summary.parcels_1912)} · {n(data.summary.area_1912_pyeong)}</dd></div>
                <div><dt>1925</dt><dd>{n(data.summary.pop_1925_total)} · {data.summary.avg_density_1925_per_1000}</dd></div>
                <div><dt>1912→1927</dt><dd>{n(data.summary.vworld.matched_unique_rows)} ({n(data.summary.vworld.split)} / {n(data.summary.vworld.jimok_change)})</dd></div>
              </dl>
            </div>
          )}
          <div className="eraCard">
            <h3>{t("era.27.bench")}</h3>
            <PriceBenchChart years={data.price_benchmarks.years} items={data.price_benchmarks.items.slice(0, 4)} lang={lang} labels={data.i18n.benchmark} />
          </div>
          <div className="eraCard">
            <h3>{t("era.27.gwanbo")} ({n(data.gwanbo.rows.length)})</h3>
            <ul className="eraList">
              {data.gwanbo.rows.slice(0, 8).map((r) => (
                <li key={String(r[0])}><span className="v12Date">{String(r[1])}</span> <b>{String(r[5])}</b></li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <p className="muted eraFoot">{tx.disclaimer}</p>
    </div>
  );
}

function PriceBenchChart({ years, items, lang, labels }: { years: number[]; items: Era1927["price_benchmarks"]["items"]; lang: string; labels: Record<string, Record<string, string>> }) {
  const colors = ["#b91c1c", "#1d4ed8", "#0f766e", "#d97706"];
  const maxP = Math.max(10, ...items.flatMap((it) => it.p.filter((v): v is number => v !== null)));
  const W = 380, H = 130, pl = 34, pr = 10, pt = 10, pb = 22;
  const x = (i: number) => pl + (i / Math.max(1, years.length - 1)) * (W - pl - pr);
  const y = (v: number) => pt + (1 - v / maxP) * (H - pt - pb);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="v12Chart">
        {[0, 0.5, 1].map((f) => <line key={f} x1={pl} x2={W - pr} y1={pt + f * (H - pt - pb)} y2={pt + f * (H - pt - pb)} className="v12Grid" />)}
        <text x={4} y={pt + 8} className="v12Axis">{Math.round(maxP)}</text>
        <text x={4} y={H - pb} className="v12Axis">0</text>
        <text x={pl} y={H - 4} className="v12Axis">{years[0]}</text>
        <text x={W - pr - 28} y={H - 4} className="v12Axis">{years[years.length - 1]}</text>
        {items.map((it, idx) => {
          const pts = it.p.map((v, i) => (v !== null ? `${x(i).toFixed(1)},${y(v).toFixed(1)}` : null)).filter(Boolean).join(" ");
          return <polyline key={it.key} points={pts} fill="none" stroke={colors[idx % colors.length]} strokeWidth={2} />;
        })}
      </svg>
      <div className="eraLegend">
        {items.map((it, idx) => (
          <span key={it.key}><i style={{ background: colors[idx % colors.length] }} />{labels[it.key]?.[lang] ?? it.key}</span>
        ))}
      </div>
    </div>
  );
}

function Era1936View({ data, view, onJump1950 }: { data: Era1936; view: View; onJump1950: () => void }) {
  const { lang, t } = useLang();
  const [zoneId, setZoneId] = useState<string>("siheung_north");
  const [ovOn, setOvOn] = useState<boolean>(true);
  const [ovOp, setOvOp] = useState<number>(65);
  const { data: ovManifest } = useOverlayManifest(ovOn);
  const ov36 = ovManifest?.overlays.find((o) => o.id === "seoul-archive-1936") ?? null;

  const zone = data.annex_zones.find((z) => z.id === zoneId) ?? data.annex_zones[0];
  const tx = data.i18n[lang];
  const dCol = useMemo(() => Object.fromEntries(data.vworld_dongs.cols.map((c, i) => [c, i])), [data]);
  const maxDongVw = useMemo(() => Math.max(1, ...data.vworld_dongs.rows.map((r) => Number(r[dCol.total] ?? 0))), [data, dCol]);
  const vb = "-11500 -6500 22500 17500";
  const maxYr = Math.max(1, ...zone.by_yr);

  return (
    <div className="eraPane" data-era-pane="1936">
      <div className="eraHead">
        <div>
          <h2>{tx.title}</h2>
          <p className="muted">{tx.subtitle}</p>
        </div>
        <div className="eraControls">
          <label className="eraChk"><input type="checkbox" checked={ovOn} onChange={(e) => setOvOn(e.target.checked)} /> {t("ov.1936")}</label>
          {ovOn && (
            <label className="ovRangeWrap">
              <span>{t("ov.opacity")}</span>
              <input type="range" className="ovRange eraSlider" min={0} max={100} value={ovOp} onChange={(e) => setOvOp(Number(e.target.value))} />
              <span className="ovPct">{ovOp}%</span>
            </label>
          )}
        </div>
      </div>
      <div className="eraKpis">
        <div className="eraKpi"><small>{t("era.36.k.exp")}</small><b>{data.meta.expansion_ratio}×</b><span>{data.meta.core_km2} km²</span></div>
        <div className="eraKpi"><small>{t("era.36.k.vw")}</small><b>{n(data.meta.vw_1928_1945)}</b><span>1928–1945</span></div>
        <div className="eraKpi"><small>{t("era.36.k.peak")}</small><b>{data.meta.vw_peak_year}</b><span>{n(data.meta.vw_peak_count)}</span></div>
        <div className="eraKpi"><small>siheung / yeongdeungpo</small><b>5.37× / 1.94×</b><span>{t("era.36.k.ratio")}</span></div>
      </div>
      <div className="eraGrid">
        <div className="eraMapCard">
          <svg viewBox={vb} className="eraSvg" aria-label={tx.title}>
            {ovOn && ov36 && (
              <image href={`/data/overlays/${ov36.webp}`} x={ov36.box[0]} y={ov36.box[1]} width={ov36.box[2] - ov36.box[0]} height={ov36.box[3] - ov36.box[1]} preserveAspectRatio="none" opacity={ovOp / 100} />
            )}
            {data.annex_zones.map((z) => {
              const pts = z.poly.map(([lon, lat]) => {
                const [px, py] = toMetres(lat, lon);
                return `${px.toFixed(0)},${py.toFixed(0)}`;
              }).join(" ");
              const on = z.id === zoneId;
              return (
                <polygon
                  key={z.id}
                  points={pts}
                  fill={z.color}
                  fillOpacity={on ? 0.45 : 0.22}
                  stroke={on ? "#111827" : z.color}
                  strokeWidth={on ? 120 : 50}
                  style={{ cursor: "pointer" }}
                  onClick={() => setZoneId(z.id)}
                />
              );
            })}
            <g opacity={0.85} pointerEvents="none">
              {view.map.shapes.map((s) => <path key={s.eid} d={s.path} fill="#1d4ed8" fillOpacity={0.22} stroke="#1e3a8a" strokeWidth={24} />)}
            </g>
            {data.vworld_dongs.rows.map((r, i) => {
              const [px, py] = toMetres(Number(r[dCol.lat]), Number(r[dCol.lon]));
              const rad = 110 + (Math.sqrt(Number(r[dCol.total]) / maxDongVw) * 320);
              return <circle key={i} cx={px} cy={py} r={rad} fill="#0f766e" fillOpacity={0.35} stroke="#ffffff" strokeWidth={20} pointerEvents="none" />;
            })}
            {data.excluded_zones.map((ez) => {
              const [px, py] = toMetres(ez.lat, ez.lon);
              return (
                <g key={ez.id} style={{ cursor: "pointer" }} onClick={onJump1950}>
                  <circle cx={px} cy={py} r={340} fill="#fff" stroke="#b91c1c" strokeWidth={55} strokeDasharray="110 70" />
                </g>
              );
            })}
          </svg>
          <div className="eraChips">
            {data.annex_zones.map((z) => (
              <button key={z.id} type="button" className={zoneId === z.id ? "on" : ""} onClick={() => setZoneId(z.id)}>
                {data.i18n.annex[z.id]?.[lang] ?? z.myeon} ({z.ratio.toFixed(2)}×)
              </button>
            ))}
            <button type="button" className="eraLinkBtn" onClick={onJump1950}>{t("era.36.to1950")} →</button>
          </div>
          <p className="muted eraFoot">{data.overlay_ref.attribution} (RMS {data.overlay_ref.rms_m}m / LOOCV {data.overlay_ref.loocv_rms_m}m)</p>
        </div>
        <div className="eraSide">
          <div className="eraCard">
            <h3>{data.i18n.annex[zone.id]?.[lang] ?? zone.myeon}</h3>
            <p className="muted">{data.i18n.county[zone.county]?.[lang] ?? zone.county} · {n(zone.pre36)} → {n(zone.from36)} ({zone.ratio.toFixed(2)}×)</p>
            <div className="eraMiniBars" aria-label={zone.myeon}>
              {zone.by_yr.map((cnt, i) => (
                <div key={i} className="eraMiniBar" title={`${data.vworld_years[i]}: ${cnt}`}>
                  <i style={{ height: `${Math.max(4, Math.round((cnt / maxYr) * 56))}px`, background: zone.color }} />
                </div>
              ))}
            </div>
            <p className="muted eraNote">{zone.ris.slice(0, 12).join(" · ")}{zone.ris.length > 12 ? " …" : ""}</p>
          </div>
          <div className="eraCard">
            <h3>{t("era.36.timeline")} ({n(data.timeline.length)})</h3>
            <ul className="eraList">
              {data.timeline.map((item) => (
                <li key={item.id} className={item.is1936 ? "eraHi" : ""}>
                  <span className="v12Date">{item.date}</span> <b>{lang === "ja" ? item.title_ja : lang === "en" ? item.title_en : item.title_ko}</b>
                </li>
              ))}
            </ul>
          </div>
          <div className="eraCard">
            <h3>{t("era.36.roads")}</h3>
            <ul className="eraList">
              {data.road_standards.map((rs, i) => (
                <li key={i}><b>{lang === "ja" ? rs.grade_ja : lang === "en" ? rs.grade_en : rs.grade_ko}</b> — {rs.width}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function Era1950View({ data }: { data: Era1950Suburbs }) {
  const { lang, t } = useLang();
  const [group, setGroup] = useState<string>("all");
  const tx = data.i18n[lang];
  const filtered = data.regions.filter((r) => group === "all" || r.group === group);
  const core = data.yeongdong_waves.core5_curve_1965_1995;
  const all9 = data.yeongdong_waves.all9_curve_1965_1995;
  const maxC = Math.max(100, ...all9.map((r) => r[3]));
  const W = 720, H = 170, pl = 46, pr = 14, pt = 14, pb = 26;
  const x = (i: number) => pl + (i / Math.max(1, all9.length - 1)) * (W - pl - pr);
  const y = (v: number) => pt + (1 - v / maxC) * (H - pt - pb);

  return (
    <div className="eraPane" data-era-pane="1950">
      <div className="eraHead">
        <div>
          <h2>{tx.title}</h2>
          <p className="muted">{tx.subtitle}</p>
        </div>
        <div className="eraChips">
          {["all", "nw_suburbs", "eonju_7ri", "sindong_2ri"].map((g) => (
            <button key={g} type="button" className={group === g ? "on" : ""} onClick={() => setGroup(g)}>
              {g === "all" ? t("era.all") : (data.i18n.group[g]?.[lang] ?? g)}
            </button>
          ))}
        </div>
      </div>
      <div className="eraSafeBanner" role="note">{tx.disclaimer}</div>
      <div className="eraKpis">
        <div className="eraKpi"><small>{data.i18n.group.eonju_7ri?.[lang] ?? "eonju_7ri"}</small><b>{n(data.group_totals.eonju_7ri.area_pyeong)}</b><span>{data.group_totals.eonju_7ri.vested_pct}% / {data.group_totals.eonju_7ri.purchased_pct}%</span></div>
        <div className="eraKpi"><small>{data.i18n.group.sindong_2ri?.[lang] ?? "sindong_2ri"}</small><b>{n(data.group_totals.sindong_2ri.area_pyeong)}</b><span>{data.group_totals.sindong_2ri.purchased_pct}%</span></div>
        <div className="eraKpi"><small>0858 / 0874</small><b>±0</b><span>{t("era.50.checked")}</span></div>
        <div className="eraKpi"><small>PII / Rows</small><b>0 / 0</b><span>{t("era.50.anonOnly")}</span></div>
      </div>
      <div className="eraRiGrid">
        {filtered.map((r) => (
          <div key={r.id} className={r.has_1950 ? "eraCard" : "eraCard eraMissing"}>
            <div className="eraRiHead">
              <b>{data.i18n.ri[r.id]?.[lang] ?? r.ri}</b>
              <span className="v12Tag">{r.has_1950 ? n(r.area_pyeong) : t("era.50.no1950")}</span>
            </div>
            <p className="muted eraNote">{r.modern}</p>
            {r.has_1950 ? (
              <>
                <div className="eraStackRow">
                  <small>{t("era.50.dist")}</small>
                  <div className="v12Stack">
                    <i style={{ width: `${r.vested_pct ?? 0}%`, background: "#b91c1c" }} />
                    <i style={{ width: `${r.purchased_pct ?? 0}%`, background: "#0b5d42" }} />
                  </div>
                  <small>{r.vested_pct ?? 0}% / {r.purchased_pct ?? 0}%</small>
                </div>
                <div className="eraStackRow">
                  <small>{t("era.50.crop")}</small>
                  <div className="v12Stack">
                    <i style={{ width: `${r.dap_pct ?? 0}%`, background: "#2563eb" }} />
                    <i style={{ width: `${r.jeon_pct ?? 0}%`, background: "#d97706" }} />
                  </div>
                  <small>{r.dap_pct ?? 0}% / {r.jeon_pct ?? 0}%</small>
                </div>
                <p className="muted eraNote">n={n(r.rows_cnt)} · {t("era.50.dc")} {r.dongcheok_pct ?? 0}%</p>
              </>
            ) : (
              <p className="muted eraNote">1912: {n(r.dongcheok_1912_lots ?? 0)} ({r.dongcheok_1912_area_pct ?? 0}%)</p>
            )}
          </div>
        ))}
      </div>
      <div className="eraCard eraWaveCard">
        <h3>{t("era.50.waves")}</h3>
        <svg viewBox={`0 0 ${W} ${H}`} className="v12Chart" aria-label={t("era.50.waves")}>
          {[0, 0.5, 1].map((f) => <line key={f} x1={pl} x2={W - pr} y1={pt + f * (H - pt - pb)} y2={pt + f * (H - pt - pb)} className="v12Grid" />)}
          <text x={4} y={pt + 8} className="v12Axis">{n(maxC)}</text>
          <text x={4} y={H - pb} className="v12Axis">0</text>
          {all9.filter((_, i) => i % 5 === 0 || i === all9.length - 1).map((r) => {
            const idx = all9.indexOf(r);
            return <text key={r[0]} x={x(idx) - 12} y={H - 6} className="v12Axis">{r[0]}</text>;
          })}
          <polyline points={all9.map((r, i) => `${x(i).toFixed(1)},${y(r[3]).toFixed(1)}`).join(" ")} fill="none" stroke="#0f766e" strokeWidth={2.2} />
          <polyline points={core.map((r, i) => `${x(i).toFixed(1)},${y(r[3]).toFixed(1)}`).join(" ")} fill="none" stroke="#2563eb" strokeWidth={2} strokeDasharray="5 3" />
        </svg>
        <div className="eraWavesGrid">
          {data.yeongdong_waves.waves.map((w) => (
            <div key={w.wave} className="eraWaveBox">
              <b>{lang === "ja" ? w.label_ja : lang === "en" ? w.label_en : w.label_ko}</b>
              <div className="muted">all9: {n(w.all9_g62)} / core5: {n(w.core5_g62)}</div>
              <div className="muted eraNote">{w.lead_dongs.join(" · ")}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Era2026View({ data, view, onOpen1912 }: { data: Seoul2026Overlay; view: View; onOpen1912: (eid: string) => void }) {
  const { lang, t, dot } = useLang();
  const [metric, setMetric] = useState<Metric26>("jiga");
  const [parksOn, setParksOn] = useState(true);
  const [pickedEid, setPickedEid] = useState<string | null>(null);
  const [cliffId, setCliffId] = useState<string | null>(null);
  const [shiftDir, setShiftDir] = useState<"up" | "down">("up");
  const [olsMode, setOlsMode] = useState<"strict" | "all1to1">("strict");
  const [botTab, setBotTab] = useState<"gu" | "parks" | "oldest">("gu");

  const tx = data.i18n[lang];
  const uMan = t("era.26.unitMan");
  const dCol = useMemo(() => Object.fromEntries(data.dongs.cols.map((c, i) => [c, i])), [data]);
  const sCol = useMemo(() => Object.fromEntries(data.shifts_108.cols.map((c, i) => [c, i])), [data]);
  const dongMeta = useMemo(() => new Map(view.dongs.map((d) => [d.eid, d])), [view.dongs]);
  const byEid = useMemo(() => {
    const m = new Map<string, (string | number | null)[]>();
    for (const r of data.dongs.rows) m.set(String(r[dCol.eid]), r);
    return m;
  }, [data, dCol]);

  // Compute 1913 -> 2026 shift for all 108 numeric dongs for the choropleth map
  const shiftMap = useMemo(() => {
    const items: { eid: string; p13: number; j26: number }[] = [];
    for (const r of data.dongs.rows) {
      const p13 = r[dCol.p13];
      const j26 = r[dCol.j26_med];
      if (typeof p13 === "number" && typeof j26 === "number") {
        items.push({ eid: String(r[dCol.eid]), p13, j26 });
      }
    }
    const assignRank = (vals: { eid: string; v: number }[]) => {
      const sorted = [...vals].sort((a, b) => b.v - a.v);
      const out = new Map<string, number>();
      for (let i = 0; i < sorted.length; ) {
        let j = i + 1;
        while (j < sorted.length && sorted[j].v === sorted[i].v) j++;
        const avg = (i + 1 + j) / 2;
        for (let k = i; k < j; k++) out.set(sorted[k].eid, avg);
        i = j;
      }
      return out;
    };
    const r13 = assignRank(items.map((x) => ({ eid: x.eid, v: x.p13 })));
    const r26 = assignRank(items.map((x) => ({ eid: x.eid, v: x.j26 })));
    const diff = new Map<string, number>();
    for (const it of items) diff.set(it.eid, (r13.get(it.eid) ?? 0) - (r26.get(it.eid) ?? 0));
    return diff;
  }, [data, dCol]);

  const bounds = useMemo(() => {
    const jVals = data.dongs.rows.map((r) => Number(r[dCol.j26_med] ?? 0)).filter((v) => v > 0);
    const flVals = data.dongs.rows.map((r) => Number(r[dCol.b_fl] ?? 0)).filter((v) => v > 0);
    const cuVals = data.dongs.rows.map((r) => Number(r[dCol.cu_n] ?? 0)).filter((v) => v > 0);
    const trVals = data.dongs.rows.map((r) => Number(r[dCol.tr_med] ?? 0)).filter((v) => v > 0);
    return {
      jMin: Math.min(...jVals), jMax: Math.max(...jVals),
      flMax: Math.max(1, ...flVals),
      cuMax: Math.max(1, ...cuVals),
      trMin: Math.min(...trVals), trMax: Math.max(...trVals),
    };
  }, [data, dCol]);

  const [bx0, by0, bx1, by1] = view.map.box;
  const vb = `${bx0 - 300} ${by0 - 300} ${bx1 - bx0 + 600} ${by1 - by0 + 600}`;
  const parksProjected = useMemo(() => {
    return data.parks_5gu.rows.map((r) => {
      const name = String(r[0]);
      const gu = String(r[1]);
      const lat = Number(r[2]);
      const lon = Number(r[3]);
      const [px, py] = toMetres(lat, lon);
      const inside = px >= bx0 - 400 && px <= bx1 + 400 && py >= by0 - 400 && py <= by1 + 400;
      return { name, gu, lat, lon, px, py, inside };
    });
  }, [data.parks_5gu, bx0, by0, bx1, by1]);
  const parksInView = parksProjected.filter((p) => p.inside);

  const activeCliff = cliffId ? data.cliffs.find((c) => c.id === cliffId) ?? null : null;
  const picked = pickedEid ? byEid.get(pickedEid) ?? null : null;
  const pickedMeta = pickedEid ? dongMeta.get(pickedEid) ?? null : null;

  const olsObj = (olsMode === "strict" && data.owners.ols.strict_jiga_fe)
    ? data.owners.ols.strict_jiga_fe
    : data.owners.ols.all1to1_jiga_fe;
  const olsFloorObj = (olsMode === "strict" && data.owners.ols.strict_floors_fe)
    ? data.owners.ols.strict_floors_fe
    : data.owners.ols.all1to1_floors_fe;

  const dongLabel = (eid: string) => {
    const d = dongMeta.get(eid);
    if (!d) return eid;
    return lang === "ko" ? d.dong : d.hanja;
  };
  const guLabel = (gu: string) => data.i18n.gu?.[gu]?.[lang] ?? gu;

  return (
    <div className="eraPane" data-era-pane="2026">
      <div className="eraHead">
        <div>
          <h2>{tx.title}</h2>
          <p className="muted">{tx.subtitle}</p>
        </div>
        <div className="eraControls">
          <span className="seg eraSeg" role="group" aria-label={t("era.metric")}>
            {(["jiga", "shift", "floors", "culture", "trade"] as Metric26[]).map((m) => (
              <button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)}>
                {t(`era.26.m.${m}`)}
              </button>
            ))}
          </span>
          <label className="eraChk">
            <input type="checkbox" checked={parksOn} onChange={(e) => setParksOn(e.target.checked)} />
            {t("era.26.parks")} ({parksInView.length}/{data.parks_5gu.rows.length})
          </label>
        </div>
      </div>

      <div className="eraSafeBanner eraSafe26" role="note">{tx.disclaimer}</div>

      <div className="eraKpis">
        <div className="eraKpi">
          <small>{t("era.26.k.jiga")}</small>
          <b>{n(data.meta.jiga_valid)}</b>
          <span>{t("era.26.k.bldg")} {n(data.meta.bldg_main)}</span>
        </div>
        <div className="eraKpi">
          <small>{t("era.26.k.rho")}</small>
          <b>{data.meta.spearman_108_med.toFixed(4)}</b>
          <span>1:1 {(data.meta.spearman_1to1_excl_cs ?? data.meta.spearman_1to1).toFixed(4)} · {t("era.26.k.rhoMean")} {(data.meta.spearman_108_mean ?? data.meta.spearman_1to1).toFixed(4)}</span>
        </div>
        <div className="eraKpi">
          <small>{t("era.26.k.trade")}</small>
          <b>{n(data.meta.trade_5gu_valid)}</b>
          <span>{t("era.26.k.cu")} {n(data.meta.culture_5gu)} · {t("era.26.parks")} {data.parks_5gu.rows.length}/{data.meta.parks_5gu}</span>
        </div>
        <div className="eraKpi">
          <small>{t("era.26.k.strict")}</small>
          <b>{n(data.meta.strict_114yr_1to1_n)}</b>
          <span>{t("era.26.k.strictSub")} {n(data.meta.strict_114yr_with_jiga)} / {n(data.meta.strict_114yr_with_bldg)}</span>
        </div>
      </div>

      <div className="eraGrid">
        <div className="eraMapCard">
          <svg viewBox={vb} className="eraSvg" aria-label={tx.title}>
            {view.map.shapes.map((s) => {
              const row = byEid.get(s.eid);
              let fill = "#eef0f3";
              if (row) {
                if (metric === "jiga") fill = logColor(row[dCol.j26_med] as number | null, bounds.jMin, bounds.jMax, JIGA_PAL);
                else if (metric === "shift") fill = shiftColor(shiftMap.get(s.eid) ?? null);
                else if (metric === "floors") fill = scaleColor(row[dCol.b_fl] as number | null, bounds.flMax, TEAL);
                else if (metric === "culture") fill = scaleColor(row[dCol.cu_n] as number | null, bounds.cuMax, INDIGO);
                else fill = logColor(row[dCol.tr_med] as number | null, bounds.trMin, bounds.trMax, ROSE_RED);
              }
              const isCliff = activeCliff && (s.eid === activeCliff.a_eid || s.eid === activeCliff.b_eid);
              const on = s.eid === pickedEid;
              return (
                <path
                  key={s.eid}
                  d={s.path}
                  fill={fill}
                  stroke={isCliff ? "#111827" : on ? "#0f172a" : "#64748b"}
                  strokeWidth={isCliff ? 42 : on ? 30 : 8}
                  fillRule="evenodd"
                  style={{ cursor: "pointer" }}
                  onClick={() => { setPickedEid(s.eid); setCliffId(null); }}
                >
                  <title>{dongLabel(s.eid)}</title>
                </path>
              );
            })}
            {parksOn && parksInView.map((pk) => (
              <g key={pk.name} pointerEvents="none">
                <circle cx={pk.px} cy={pk.py} r={78} fill="#15803d" fillOpacity={0.92} stroke="#fff" strokeWidth={24} />
              </g>
            ))}
          </svg>
          <div className="eraLegend era26Legend">
            {metric === "jiga" && (
              <>
                <span><i style={{ background: JIGA_PAL[0] }} />{fmtMan(bounds.jMin, uMan)}</span>
                <span><i style={{ background: JIGA_PAL[3] }} />~1,000</span>
                <span><i style={{ background: JIGA_PAL[5] }} />{fmtMan(bounds.jMax, uMan)}</span>
              </>
            )}
            {metric === "shift" && (
              <>
                <span><i style={{ background: "#0f766e" }} />+35▲</span>
                <span><i style={{ background: "#cbd5e1" }} />±15</span>
                <span><i style={{ background: "#be123c" }} />-35▼</span>
              </>
            )}
            {metric === "floors" && (
              <>
                <span><i style={{ background: TEAL[0] }} />1F</span>
                <span><i style={{ background: TEAL[2] }} />~8F</span>
                <span><i style={{ background: TEAL[4] }} />{bounds.flMax.toFixed(1)}F</span>
              </>
            )}
            {metric === "culture" && (
              <>
                <span><i style={{ background: "#eef0f3", border: "1px solid #cbd5e1" }} />0</span>
                <span><i style={{ background: INDIGO[2] }} />~10</span>
                <span><i style={{ background: INDIGO[4] }} />{bounds.cuMax}</span>
              </>
            )}
            {metric === "trade" && (
              <>
                <span><i style={{ background: ROSE_RED[0] }} />{fmtMan(bounds.trMin, uMan)}</span>
                <span><i style={{ background: ROSE_RED[2] }} />~1,500</span>
                <span><i style={{ background: ROSE_RED[4] }} />{fmtMan(bounds.trMax, uMan)}</span>
              </>
            )}
            {parksOn && <span><i style={{ background: "#15803d" }} />{t("era.26.parks")} ({parksInView.length})</span>}
          </div>
          <p className="muted eraFoot">{tx.strict_note}</p>
        </div>

        <div className="eraSide">
          {picked && pickedMeta ? (
            <div className="eraCard">
              <div className="eraRiHead">
                <h3>{dongLabel(pickedMeta.eid)}</h3>
                <span className="v12Tag">{tx.mt_labels[String(picked[dCol.mt])] ?? String(picked[dCol.mt])}</span>
              </div>
              <p className="muted eraNote">
                {pickedMeta.eid} {dot} 1913: {picked[dCol.p13] !== null ? String(picked[dCol.p13]) : "—"} {dot} {t("era.26.use")}: {tx.use_labels[String(picked[dCol.b_use])] ?? String(picked[dCol.b_use])}
              </p>
              <dl className="eraDl">
                <div><dt>{t("era.26.jigaMed")}</dt><dd>{fmtMan(picked[dCol.j26_med] as number | null, uMan)} /㎡</dd></div>
                <div><dt>{t("era.26.jigaMax")}</dt><dd>{fmtMan(picked[dCol.j26_max] as number | null, uMan)} (n={n(Number(picked[dCol.j26_n] ?? 0))})</dd></div>
                <div><dt>{t("era.26.floors")}</dt><dd>{picked[dCol.b_fl] !== null ? `${picked[dCol.b_fl]}F / ${picked[dCol.b_flmax]}F` : "—"}</dd></div>
                <div><dt>{t("era.26.yr")}</dt><dd>{picked[dCol.b_yr] !== null ? String(picked[dCol.b_yr]) : "—"} ({n(Number(picked[dCol.b_n] ?? 0))})</dd></div>
                <div><dt>{t("era.26.strictCard")}</dt><dd>n={n(Number(picked[dCol.s_n] ?? 0))} · {fmtMan(picked[dCol.s_jmed] as number | null, uMan)}</dd></div>
                <div><dt>{t("era.26.k.trade")} / {t("era.26.k.cu")}</dt><dd>{picked[dCol.tr_n] ? `${n(Number(picked[dCol.tr_n]))} (${fmtMan(picked[dCol.tr_med] as number | null, uMan)})` : "0"} / {n(Number(picked[dCol.cu_n] ?? 0))}</dd></div>
              </dl>
              <button type="button" className="v12Jump" onClick={() => onOpen1912(pickedMeta.eid)}>{t("v12.openDong")} →</button>
            </div>
          ) : (
            <div className="eraCard">
              <h3>{tx.cliff_title}</h3>
              <p className="muted eraNote">{t("era.26.pickHint")}</p>
            </div>
          )}

          <div className="eraCard">
            <h3>{tx.cliff_title}</h3>
            <div className="eraCliffList">
              {data.cliffs.map((c) => {
                const steepened = c.compress_pct < 0;
                const on = cliffId === c.id;
                const title = lang === "ja" ? c.ja : lang === "en" ? c.en : c.ko;
                const maxR = Math.max(c.r13, c.r26_med, 1);
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`eraCliffItem ${on ? "on" : ""} ${steepened ? "steep" : ""}`}
                    onClick={() => { setCliffId(on ? null : c.id); setPickedEid(c.a_eid); }}
                  >
                    <div className="eraCliffHead">
                      <b>{title}</b>
                      <span className={`v12Tag ${steepened ? "warn" : ""}`}>
                        {steepened ? `+${Math.abs(c.compress_pct).toFixed(1)}%` : `-${c.compress_pct.toFixed(1)}%`}
                      </span>
                    </div>
                    <div className="eraCliffBars">
                      <div>
                        <small>1913</small>
                        <div className="eraBarTrack"><i style={{ width: `${Math.max(4, (c.r13 / maxR) * 100)}%`, background: "#64748b" }} /></div>
                        <span>{c.r13.toFixed(2)}×</span>
                      </div>
                      <div>
                        <small>2026</small>
                        <div className="eraBarTrack"><i style={{ width: `${Math.max(4, (c.r26_med / maxR) * 100)}%`, background: steepened ? "#b91c1c" : "#0f766e" }} /></div>
                        <span>{c.r26_med.toFixed(2)}×</span>
                      </div>
                    </div>
                    <div className="muted eraCliffMeta">
                      {fmtMan(c.med26_man[0], uMan)} vs {fmtMan(c.med26_man[1], uMan)}
                      {c.r26_strict !== null ? ` · strict ${c.r26_strict.toFixed(2)}×` : ""}
                      {c.shared_note ? ` · ${t("era.27.shared")}` : ""}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="eraCard">
            <div className="eraRiHead">
              <h3>{tx.shift_title}</h3>
              <span className="seg">
                <button type="button" aria-pressed={shiftDir === "up"} onClick={() => setShiftDir("up")}>▲ {t("era.26.up")}</button>
                <button type="button" aria-pressed={shiftDir === "down"} onClick={() => setShiftDir("down")}>▼ {t("era.26.down")}</button>
              </span>
            </div>
            <ul className="eraList eraShiftList">
              {data.shifts_108[shiftDir].map((r) => {
                const eid = String(r[sCol.eid]);
                const sh = Number(r[sCol.shift]);
                return (
                  <li key={eid} onClick={() => { setPickedEid(eid); setCliffId(null); }} style={{ cursor: "pointer" }}>
                    <span className={`eraShiftBadge ${sh >= 0 ? "up" : "down"}`}>{sh >= 0 ? `+${sh}` : sh}</span>
                    <b>{dongLabel(eid)}</b>
                    <span className="muted">#{r[sCol.r13]} → #{r[sCol.r26]} ({fmtMan(Number(r[sCol.med26_man]), uMan)})</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      <div className="eraBottomGrid">
        <div className="eraCard">
          <div className="eraRiHead eraWrapHead">
            <h3>{tx.owner_title}</h3>
            <span className="seg">
              <button type="button" aria-pressed={olsMode === "strict"} onClick={() => setOlsMode("strict")}>
                {t("era.26.olsStrict")} (n={n(data.owners.ols.strict_jiga_fe?.n ?? 0)})
              </button>
              <button type="button" aria-pressed={olsMode === "all1to1"} onClick={() => setOlsMode("all1to1")}>
                {t("era.26.olsAll")} (n={n(data.owners.ols.all1to1_jiga_fe.n)})
              </button>
            </span>
          </div>
          <p className="muted eraNote">
            {t("era.26.olsRef")}: {data.owners.rows[0]?.lbl[lang]} · R²={olsObj.r2.toFixed(3)} ({t("era.26.floors")} R²={olsFloorObj.r2.toFixed(3)})
          </p>
          <div className="eraOlsList">
            {data.owners.rows.slice(1).map((row) => {
              const fx = olsObj.fx[row.k];
              if (!fx) return null;
              const pct = fx[1];
              const tStat = fx[2];
              const sig = Math.abs(tStat) >= 1.96;
              const noObs = (olsMode === "strict" ? (row.strict[0] ?? 0) : (row.all1to1[0] ?? 0)) === 0;
              const flFx = olsFloorObj.fx[row.k];
              const w = Math.min(100, Math.abs(pct) * 1.6);
              return (
                <div key={row.k} className="eraOlsRow">
                  <span className="eraOlsLbl">{row.lbl[lang] ?? row.k}</span>
                  <div className="eraOlsBar">
                    <div className="eraOlsHalf neg">
                      {!noObs && pct < 0 && <i style={{ width: `${w}%`, background: sig ? "#b91c1c" : "#94a3b8" }} />}
                    </div>
                    <div className="eraOlsHalf pos">
                      {!noObs && pct > 0 && <i style={{ width: `${w}%`, background: sig ? "#0f766e" : "#94a3b8" }} />}
                    </div>
                  </div>
                  <span className={`eraOlsVal ${sig && !noObs ? "sig" : "muted"}`}>
                    {noObs ? "n=0" : `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}% (t=${tStat.toFixed(2)})`}
                    {!noObs && flFx ? ` · ${flFx[0] >= 0 ? "+" : ""}${flFx[0].toFixed(2)}F` : ""}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="eraTableWrap">
            <table className="eraTable">
              <thead>
                <tr>
                  <th>{t("era.26.thOwner")}</th>
                  <th>n</th>
                  <th>{t("era.26.jigaMed")}</th>
                  <th>{t("era.26.bldgPct")}</th>
                  <th>{t("era.26.thFl")}</th>
                </tr>
              </thead>
              <tbody>
                {data.owners.rows.map((row) => {
                  const arr = olsMode === "strict" ? row.strict : row.all1to1;
                  return (
                    <tr key={row.k}>
                      <td>{row.lbl[lang] ?? row.k}</td>
                      <td>{arr[0] !== null ? n(arr[0]) : "0"}</td>
                      <td>{fmtMan(arr[2], uMan)}</td>
                      <td>{arr[3] !== null ? `${arr[3]}%` : "—"}</td>
                      <td>{arr[4] !== null ? `${arr[4]}F` : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="eraCard">
          <div className="eraRiHead eraWrapHead">
            <h3>{t("era.26.explore")}</h3>
            <span className="seg">
              <button type="button" aria-pressed={botTab === "gu"} onClick={() => setBotTab("gu")}>{t("era.26.tabGu")}</button>
              <button type="button" aria-pressed={botTab === "parks"} onClick={() => setBotTab("parks")}>{t("era.26.parks")} ({data.parks_5gu.rows.length})</button>
              <button type="button" aria-pressed={botTab === "oldest"} onClick={() => setBotTab("oldest")}>{t("era.26.tabOldest")} ({data.oldest_15.rows.length})</button>
            </span>
          </div>

          {botTab === "gu" && (
            <div className="eraTableWrap">
              <table className="eraTable">
                <thead>
                  <tr>
                    <th>{t("era.26.thGu")}</th>
                    <th>{t("era.26.thParcels")}</th>
                    <th>{t("era.26.jigaMed")}</th>
                    <th>{t("era.26.k.bldg")}</th>
                    <th>{t("era.26.k.cu")}</th>
                    <th>{t("era.26.parks")}</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(data.gu_summary).map(([gu, vals]) => (
                    <tr key={gu}>
                      <td><b>{guLabel(gu)}</b></td>
                      <td>{n(vals[0])}</td>
                      <td>{fmtMan(vals[1], uMan)}</td>
                      <td>{n(vals[3])}</td>
                      <td>{n(vals[4])}</td>
                      <td>{n(vals[5])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {botTab === "parks" && (
            <div className="eraParksGrid">
              {parksProjected.map((pk) => (
                <div key={pk.name} className="eraParkChip">
                  <b>{pk.name}</b>
                  <span className="muted">{guLabel(pk.gu)} · {pk.inside ? "1912" : t("era.26.outer")}</span>
                </div>
              ))}
            </div>
          )}

          {botTab === "oldest" && (
            <div className="eraTableWrap">
              <table className="eraTable">
                <thead>
                  <tr>
                    <th>{t("era.26.yr")}</th>
                    <th>{t("era.26.thGu")}</th>
                    <th>{t("era.26.floors")}</th>
                    <th>{t("era.26.use")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.oldest_15.rows.map((r, i) => (
                    <tr key={i}>
                      <td>
                        <b>{String(r[0])}</b>
                        {Number(r[6]) === 1 && <> <span className="v12Tag warn">&lt;1900</span></>}
                      </td>
                      <td>{guLabel(String(r[1]))} {String(r[2])}</td>
                      <td>{String(r[3])}F</td>
                      <td>{String(r[4])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function EraView({
  era,
  view,
  onOpen1912,
  onJump1950,
}: {
  era: Exclude<EraId, "1912">;
  view: View;
  onOpen1912: (eid: string) => void;
  onJump1950: () => void;
}) {
  const { t } = useLang();
  const e27 = useEra1927(era === "1927");
  const e36 = useEra1936(era === "1936");
  const e50 = useEra1950(era === "1950");
  const e26 = useEra2026(era === "2026");

  if (era === "1927") {
    if (e27.error) return <p className="fact">{t("v12.error")}</p>;
    if (!e27.data) return <p className="fact">{t("v12.loading")}</p>;
    return <Era1927View data={e27.data} view={view} onOpen1912={onOpen1912} />;
  }
  if (era === "1936") {
    if (e36.error) return <p className="fact">{t("v12.error")}</p>;
    if (!e36.data) return <p className="fact">{t("v12.loading")}</p>;
    return <Era1936View data={e36.data} view={view} onJump1950={onJump1950} />;
  }
  if (era === "1950") {
    if (e50.error) return <p className="fact">{t("v12.error")}</p>;
    if (!e50.data) return <p className="fact">{t("v12.loading")}</p>;
    return <Era1950View data={e50.data} />;
  }
  if (e26.error) return <p className="fact">{t("v12.error")}</p>;
  if (!e26.data) return <p className="fact">{t("v12.loading")}</p>;
  return <Era2026View data={e26.data} view={view} onOpen1912={onOpen1912} />;
}
