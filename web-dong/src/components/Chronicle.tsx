"use client";

import { useMemo, useState } from "react";
import { useLang } from "@/lib/lang";
import { n } from "@/lib/say";
import { BENCH_COLORS, useV12 } from "@/lib/v12";

export type ChronicleTab = "gwanbo" | "lags" | "prices";

const KIND_WORDS: Record<string, "v12.kind.B" | "v12.kind.R" | "v12.kind.Q" | "v12.kind.P" | "v12.kind.T" | "v12.kind.O"> = {
  B: "v12.kind.B", R: "v12.kind.R", Q: "v12.kind.Q", P: "v12.kind.P", T: "v12.kind.T", O: "v12.kind.O",
};
const ERAS = ["all", "1894-1910", "1910-1945", "1945-1948", "1948-1961", "1962-1983"] as const;
const KINDS = ["all", "B", "R", "Q", "T", "O"] as const;
const STRIP_TICKS = [1896, 1912, 1913, 1925, 1936, 1946, 1950, 1982, 2026];

/** Compact 1-line strip below the map that never inflates first-load data. */
export function ChronicleStrip({
  onOpen,
  onStories,
}: {
  onOpen: (tab: ChronicleTab) => void;
  onStories: (tab: "stories" | "landmarks") => void;
}) {
  const { t } = useLang();
  return (
    <section className="chronicleStrip" aria-label={t("v12.title")}>
      <div className="chronicleStripHead">
        <button type="button" className="chronicleTitleBtn" onClick={() => onOpen("gwanbo")}>
          {t("v12.title")}
        </button>
        <div className="chronicleTicks" aria-hidden="true">
          {STRIP_TICKS.map((y) => <span key={y} className={y === 1912 || y === 2026 ? "dot fill" : "dot"}>{y}</span>)}
        </div>
      </div>
      <div className="chronicleBtns">
        <button type="button" onClick={() => onOpen("gwanbo")}>{t("v12.tab.gwanbo")}</button>
        <button type="button" onClick={() => onOpen("prices")}>{t("v12.tab.prices")}</button>
        <button type="button" onClick={() => onOpen("lags")}>{t("v12.tab.lags")}</button>
        <button type="button" onClick={() => onStories("stories")}>{t("v12.btn.stories")}</button>
        <button type="button" onClick={() => onStories("landmarks")}>{t("v12.btn.landmarks")}</button>
      </div>
    </section>
  );
}

/** Lazy-loaded 133-Year Chronicle dialog (gwanbo 172, lag 16, 5 waves, NDL 1914-1925 chart). */
export function ChronicleDialog({
  initialTab = "gwanbo",
  onClose,
  onDong,
}: {
  initialTab?: ChronicleTab;
  onClose: () => void;
  onDong: (eid: string) => void;
}) {
  const { t, dong: dongName } = useLang();
  const { data, error } = useV12(true);
  const [tab, setTab] = useState<ChronicleTab>(initialTab);
  const [era, setEra] = useState<(typeof ERAS)[number]>("all");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("all");
  const [metric, setMetric] = useState<"p" | "r" | "yld">("p");
  const [focusKey, setFocusKey] = useState<number | null>(2); // 本町二丁目

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.gwanbo.items.filter((x) => (era === "all" || x[1] === era) && (kind === "all" || x[5] === kind));
  }, [data, era, kind]);

  const byDecade = useMemo(() => {
    const map = new Map<number, number>();
    for (const x of data?.gwanbo.items ?? []) {
      const y = parseInt(x[2].slice(0, 4), 10);
      if (!Number.isNaN(y)) {
        const dec = Math.floor(y / 10) * 10;
        map.set(dec, (map.get(dec) ?? 0) + 1);
      }
    }
    const out: [number, number][] = [];
    for (let d = 1890; d <= 1980; d += 10) out.push([d, map.get(d) ?? 0]);
    return out;
  }, [data]);

  const maxDec = Math.max(1, ...byDecade.map(([, c]) => c));

  return (
    <dialog
      ref={(el) => { if (el && !el.open) el.showModal(); }}
      className="reportBox v12Box"
      aria-label={t("v12.title")}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <header>
        <h2>{t("v12.title")}</h2>
        <button type="button" onClick={onClose} aria-label={t("close")}>✕</button>
      </header>
      <p className="muted v12Sub">{t("v12.sub")}</p>
      <div className="tourTabs" role="tablist" aria-label={t("v12.title")}>
        {(["gwanbo", "prices", "lags"] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
            {t(`v12.tab.${k}`)}
          </button>
        ))}
      </div>

      {error && <p className="state">{t("v12.error")}</p>}
      {!data && !error && <p className="state">{t("v12.loading")}</p>}

      {data && tab === "gwanbo" && (
        <div className="v12Pane">
          <div className="v12Callout">
            <b>{data.gwanbo.notice_1936_722_resolution.no}</b> ({data.gwanbo.notice_1936_722_resolution.dt}, {data.gwanbo.notice_1936_722_resolution.gz}) — {data.gwanbo.notice_1936_722_resolution.note}
          </div>
          <div className="v12MiniBars" aria-label={t("v12.decade.aria")}>
            {byDecade.map(([dec, cnt]) => (
              <div key={dec} className="v12MiniBarCol" title={`${dec}s: ${cnt}`}>
                <span className="v12MiniBarVal">{cnt > 0 ? cnt : ""}</span>
                <span className="v12MiniBarFill" style={{ height: `${Math.round((cnt / maxDec) * 44)}px` }} />
                <span className="v12MiniBarLbl">{dec}s</span>
              </div>
            ))}
          </div>
          <div className="v12Filters">
            <div className="stages" role="group" aria-label={t("v12.filter.era")}>
              {ERAS.map((e) => (
                <button key={e} type="button" aria-pressed={era === e} onClick={() => setEra(e)}>
                  {e === "all" ? t("stage.all") : e}
                </button>
              ))}
            </div>
            <div className="stages" role="group" aria-label={t("v12.filter.kind")}>
              {KINDS.map((k) => (
                <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
                  {k === "all" ? t("stage.all") : t(`v12.kind.${k}`)}
                </button>
              ))}
            </div>
          </div>
          <p className="muted v12Meta">{t("v12.gwanbo.count", { n: n(filtered.length), all: n(data.gwanbo.counts.total) })} · {t("v12.src.gwanbo")}</p>
          <div className="v12ListScroll">
            <ul className="v12NoticeList">
              {filtered.map((item) => (
                <li key={item[0]}>
                  <div className="v12NoticeHead">
                    <span className="v12Date">{item[2]}</span>
                    <span className={`v12Tag kind-${item[5]}`}>{t(KIND_WORDS[item[5]] ?? "v12.kind.O")}</span>
                    <span className="v12Issuer">{item[3]} · {item[4]}</span>
                  </div>
                  <b>{item[6]}</b>
                  <p>{item[7]}</p>
                  <div className="v12NoticeFoot">
                    <span className="v12Src">{item[10]}</span>
                    {item[8].slice(0, 4).map((eid) => (
                      <button
                        key={eid}
                        type="button"
                        className="v12Jump"
                        onClick={() => { onClose(); onDong(eid); }}
                      >
                        {dongName(data.vworld.dongs_186.find((d) => d[0] === eid)?.[1] ?? eid)} →
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {data && tab === "prices" && (() => {
        const rows = data.ndl.annual_1914_1925;
        const benches = data.ndl.benchmarks;
        const idx = metric === "p" ? 1 : metric === "r" ? 2 : 3;
        const allVals = rows.flatMap((row) => row[idx].filter((v): v is number => v !== null));
        const maxV = Math.max(1, ...allVals);
        const W = 680, H = 220, PL = 48, PR = 18, PT = 14, PB = 28;
        const sx = (i: number) => PL + (i / (rows.length - 1)) * (W - PL - PR);
        const sy = (v: number) => PT + (1 - v / maxV) * (H - PT - PB);
        return (
          <div className="v12Pane">
            <div className="seg" role="group" aria-label={t("v12.tab.prices")}>
              {(["p", "r", "yld"] as const).map((m) => (
                <button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)}>
                  {t(`v12.ndl.${m}`)}
                </button>
              ))}
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="v12Chart" role="img" aria-label={t("v12.tab.prices")}>
              {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                const y = PT + (1 - f) * (H - PT - PB);
                return (
                  <g key={f}>
                    <line x1={PL} x2={W - PR} y1={y} y2={y} className="v12Grid" />
                    <text x={PL - 6} y={y + 4} textAnchor="end" className="v12Axis">
                      {metric === "yld" ? `${(maxV * f).toFixed(0)}%` : (maxV * f).toFixed(maxV < 10 ? 1 : 0)}
                    </text>
                  </g>
                );
              })}
              {rows.map((row, i) => (
                <text key={row[0]} x={sx(i)} y={H - 8} textAnchor="middle" className="v12Axis">{row[0]}</text>
              ))}
              {benches.map((b, bi) => {
                const pts = rows.map((row, i) => (row[idx][bi] !== null ? `${i === 0 || rows[i - 1][idx][bi] === null ? "M" : "L"}${sx(i).toFixed(1)},${sy(row[idx][bi]!).toFixed(1)}` : "")).join(" ");
                const active = focusKey === null || focusKey === bi;
                return (
                  <path
                    key={b[0]}
                    d={pts}
                    fill="none"
                    stroke={BENCH_COLORS[bi % BENCH_COLORS.length]}
                    strokeWidth={focusKey === bi ? 3 : 1.6}
                    opacity={active ? 1 : 0.22}
                  />
                );
              })}
            </svg>
            <div className="v12Legend">
              <button type="button" aria-pressed={focusKey === null} onClick={() => setFocusKey(null)}>{t("stage.all")}</button>
              {benches.map((b, bi) => (
                <button
                  key={b[0]}
                  type="button"
                  aria-pressed={focusKey === bi}
                  onClick={() => setFocusKey(focusKey === bi ? null : bi)}
                >
                  <i style={{ background: BENCH_COLORS[bi % BENCH_COLORS.length] }} />
                  {b[1]} · {b[2]} ({b[3]})
                </button>
              ))}
            </div>
            <div className="tableWrap v12TableWrap">
              <table className="groups">
                <thead>
                  <tr>
                    <th scope="col">{t("v12.ndl.bench")}</th>
                    <th scope="col">1914</th>
                    <th scope="col">1920</th>
                    <th scope="col">1925</th>
                    <th scope="col" />
                  </tr>
                </thead>
                <tbody>
                  {benches.map((b, bi) => {
                    const v14 = rows[0][idx][bi];
                    const v20 = rows[6][idx][bi];
                    const v25 = rows[11][idx][bi];
                    return (
                      <tr key={b[0]} className={focusKey === bi ? "on" : undefined}>
                        <th scope="row">{b[1]} · {b[2]} <small>{b[3]}</small></th>
                        <td>{v14 !== null ? `${v14}${metric === "yld" ? "%" : ""}` : "—"}</td>
                        <td>{v20 !== null ? `${v20}${metric === "yld" ? "%" : ""}` : "—"}</td>
                        <td><b>{v25 !== null ? `${v25}${metric === "yld" ? "%" : ""}` : "—"}</b></td>
                        <td><button type="button" className="v12Jump" onClick={() => { onClose(); onDong(b[4]); }}>{t("v12.go")}</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="muted v12Meta">{t("v12.src.ndl")}</p>
          </div>
        );
      })()}

      {data && tab === "lags" && (() => {
        const maxDays = Math.max(1, ...data.gwanbo.lags.map((l) => Math.abs(l[5])));
        const maxWave = Math.max(1, ...data.vworld.five_waves.map((w) => w[2]));
        return (
          <div className="v12Pane">
            <h3>{t("v12.waves.title")}</h3>
            <div className="v12Waves">
              {data.vworld.five_waves.map(([id, label, count]) => (
                <div key={id} className="v12WaveRow">
                  <span className="v12WaveLbl">{label}</span>
                  <span className="v12BarTrack"><span className="v12BarFill" style={{ width: `${Math.max(2, Math.round((count / maxWave) * 100))}%` }} /></span>
                  <b className="v12WaveNum">{n(count)}</b>
                </div>
              ))}
            </div>
            <h3>{t("v12.lags.title")}</h3>
            <p className="muted v12Meta">{t("v12.lags.note")}</p>
            <div className="tableWrap v12TableWrap">
              <table className="groups">
                <thead>
                  <tr>
                    <th scope="col">{t("v12.lags.item")}</th>
                    <th scope="col">{t("v12.lags.notice")}</th>
                    <th scope="col">{t("v12.lags.exec")}</th>
                    <th scope="col">{t("v12.lags.gap")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.gwanbo.lags.map((lg) => (
                    <tr key={lg[0]}>
                      <th scope="row">
                        {lg[1]}
                        <span className="v12BarTrack v12BarSlim">
                          <span className="v12BarFill" style={{ width: `${Math.max(3, Math.round((Math.abs(lg[5]) / maxDays) * 100))}%` }} />
                        </span>
                      </th>
                      <td>{lg[3]}</td>
                      <td>{lg[4]}</td>
                      <td><b>{lg[6].toFixed(2)}y</b> <small>({n(lg[5])}d)</small></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted v12Meta">{t("v12.src.vworld")}</p>
          </div>
        );
      })()}
    </dialog>
  );
}
