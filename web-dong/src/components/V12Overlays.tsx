"use client";

import { memo, useEffect } from "react";
import { useLang } from "@/lib/lang";
import { toMetres } from "@/lib/lookup.mjs";
import { n } from "@/lib/say";
import type { FutureHeritageItem, HgisData, HgisSymbol } from "@/lib/v12";

export const HeritageLayer = memo(function HeritageLayer({
  items,
  selectedId,
  k,
  onPick,
}: {
  items: FutureHeritageItem[];
  selectedId: string | null;
  k: number;
  onPick: (id: string) => void;
}) {
  const r = Math.max(4, Math.min(7, 5.5)) / k;
  const sw = 1.6 / k;
  return (
    <g className="fhLayer" pointerEvents="auto">
      {items.map((x) => {
        const [px, py] = toMetres(x[8], x[7]);
        const on = x[0] === selectedId;
        return (
          <circle
            key={x[0]}
            cx={px}
            cy={py}
            r={on ? r * 1.45 : r}
            strokeWidth={sw}
            className={on ? "fhPin on" : "fhPin"}
            data-v12-fh={x[0]}
            role="button"
            aria-label={x[1]}
            onClick={(e) => { e.stopPropagation(); onPick(x[0]); }}
          />
        );
      })}
    </g>
  );
});

export function HeritageCard({
  item,
  onClose,
  onOpenDong,
}: {
  item: FutureHeritageItem;
  onClose: () => void;
  onOpenDong: (eid: string, jibun?: string) => void;
}) {
  const { t, dot } = useLang();
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !(e.target instanceof HTMLInputElement) && !document.querySelector("dialog[open]")) {
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [onClose]);

  const fateKey = item[15] ? `fh.fate.${item[15]}` : "";
  const fateMap: Record<string, Parameters<typeof t>[0]> = {
    "fh.fate.strict_immutable": "fh.fate.strict_immutable",
    "fh.fate.split": "fh.fate.split",
    "fh.fate.split_into_sublots": "fh.fate.split_into_sublots",
    "fh.fate.merge": "fh.fate.merge",
    "fh.fate.merge_sublots": "fh.fate.merge_sublots",
    "fh.fate.split_and_merge": "fh.fate.split_and_merge",
    "fh.fate.split_and_merge_sublots": "fh.fate.split_and_merge_sublots",
    "fh.fate.readjustment": "fh.fate.readjustment",
    "fh.fate.readjustment_sublots": "fh.fate.readjustment_sublots",
    "fh.fate.sublots_jimok_or_other": "fh.fate.sublots_jimok_or_other",
    "fh.fate.unmatched_in_al_d157": "fh.fate.unmatched_in_al_d157",
    "fh.fate.none": "fh.fate.none",
  };
  const fateLabel = fateKey && fateMap[fateKey] ? t(fateMap[fateKey]) : item[15] || "—";

  return (
    <section className="ohmCard v12PinCard fhCard" aria-label={t("fh.card")}>
      <header>
        <b>{item[1]}</b>
        <button type="button" className="shut" onClick={onClose} aria-label={t("fh.close")}>✕</button>
      </header>
      <p>
        <span className="v12Tag fhTag">{t("fh.badge")}</span>{" "}
        {item[2]} {dot} {item[3]} {dot} {item[5]}
      </p>
      <dl>
        {item[6] && <div><dt>{t("fh.built")}</dt><dd>{item[6]}</dd></div>}
        <div>
          <dt>{t("fh.lot12")}</dt>
          <dd>
            {item[10]}{item[11] ? ` ${item[11]}` : ""}
            {item[12] ? ` ${dot} ${item[12]}` : ""}
            {item[13] ? ` ${dot} ${item[13]}` : ""}
          </dd>
        </div>
        {(item[15] || item[16] || item[17] > 0) && (
          <div>
            <dt>{t("fh.fate26")}</dt>
            <dd>
              {fateLabel}
              {item[16] ? ` ${dot} ${item[16]}` : ""}
              {item[17] > 0 ? ` (${n(item[17])})` : ""}
            </dd>
          </div>
        )}
      </dl>
      <div className="v12PinActs">
        <button
          type="button"
          className="v12Jump"
          onClick={() => onOpenDong(item[9], item[14] === "exact" ? item[11] || undefined : undefined)}
        >
          {t("v12.openDong")} →
        </button>
      </div>
      <p className="muted v12Foot">{t("fh.src")}</p>
    </section>
  );
}

export const HgisLayer = memo(function HgisLayer({
  data,
  selectedId,
  k,
  onPick,
}: {
  data: HgisData;
  selectedId: string | null;
  k: number;
  onPick: (id: string) => void;
}) {
  const sw = 2.4 / k;
  const r = 4.6 / k;
  const st = 5.5 / k;
  const strokeW = 1.4 / k;
  return (
    <g className="hgLayer" pointerEvents="auto">
      {data.rail_lines.map(([, pts], i) => {
        const d = pts.map(([lon, lat], j) => {
          const [px, py] = toMetres(lat, lon);
          return `${j === 0 ? "M" : "L"}${px.toFixed(1)} ${py.toFixed(1)}`;
        }).join("");
        return <path key={`rl-${i}`} d={d} className="hgRail" strokeWidth={sw} strokeDasharray={`${8 / k} ${5 / k}`} pointerEvents="none" />;
      })}
      {data.rail_stations.map(([nm, , lon, lat], i) => {
        const [px, py] = toMetres(lat, lon);
        return (
          <g key={`st-${i}`} pointerEvents="none">
            <rect x={px - st} y={py - st} width={st * 2} height={st * 2} strokeWidth={strokeW} className="hgStation" />
            {k > 0.08 && (
              <text x={px + st * 1.4} y={py + 4 / k} fontSize={11 / k} className="label hgStationLbl">
                {nm}
              </text>
            )}
          </g>
        );
      })}
      {data.symbols.map((sym) => {
        const [px, py] = toMetres(sym[7], sym[6]);
        const on = sym[0] === selectedId;
        const rr = on ? r * 1.55 : r;
        const pts = `${px},${py - rr} ${px + rr},${py + rr * 0.85} ${px - rr},${py + rr * 0.85}`;
        return (
          <polygon
            key={sym[0]}
            points={pts}
            strokeWidth={strokeW}
            className={on ? "hgSym on" : "hgSym"}
            data-v12-hg={sym[0]}
            role="button"
            aria-label={sym[1]}
            onClick={(e) => { e.stopPropagation(); onPick(sym[0]); }}
          />
        );
      })}
    </g>
  );
});

export function HgisCard({
  sym,
  onClose,
}: {
  sym: HgisSymbol;
  onClose: () => void;
}) {
  const { ko, t, dot } = useLang();
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !(e.target instanceof HTMLInputElement) && !document.querySelector("dialog[open]")) {
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [onClose]);

  const title = ko ? sym[1] : sym[2] || sym[1];
  return (
    <section className="ohmCard v12PinCard hgCard" aria-label={t("hg.card")}>
      <header>
        <b>{title}</b>
        <button type="button" className="shut" onClick={onClose} aria-label={t("hg.close")}>✕</button>
      </header>
      <p>
        <span className="v12Tag hgTag">{t("hg.badge")}</span>{" "}
        {sym[3]}{sym[4] ? ` ${dot} ${sym[4]}` : ""}
      </p>
      <dl>
        {sym[2] && ko && <div><dt>{t("hg.hanja")}</dt><dd>{sym[2]}</dd></div>}
        {sym[5] > 0 && <div><dt>{t("hg.yr")}</dt><dd>{sym[5]}</dd></div>}
        {sym[8] && <div><dt>{t("hg.ref")}</dt><dd>{sym[8]}</dd></div>}
      </dl>
      <p className="muted v12Foot">{t("hg.src")}</p>
    </section>
  );
}
