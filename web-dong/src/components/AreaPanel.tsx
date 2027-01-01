"use client";

import { useEffect, useMemo, useState } from "react";
import { GROUPS, inkOn, summarize, UNKNOWN } from "@/lib/derive";
import { useLang } from "@/lib/lang";
import { createLookup } from "@/lib/lookup.mjs";
import { loadLots } from "@/lib/lotStore";
import type { ParcelFile } from "@/lib/parcels";
import { areaOfDongs, PRESETS } from "@/lib/presets";
import price1913 from "@/lib/price1913.json";
import { n } from "@/lib/say";
import type { View } from "@/lib/types";
import type { Draw, Tool } from "./DongMap";

const TOOLS: Tool[] = ["polygon", "rect", "circle"];
type Priced = { eid: string; dong: string; lots: number; price1913: { yenPerPyeong: string } | null };
type Stats = { lots: number; estimated: number; pyeong: number; unread: number; groups: Record<string, { lots: number; pyeong: number }>; dongs: Priced[] };

/** Figures of the ground inside the drawn area, and the tools that draw it. */
export default function AreaPanel({ view, file, draw, onClose }: { view: View; file: ParcelFile | null; draw: Draw; onClose: () => void }) {
  const { t, T, code, dong, pct } = useLang();
  const lookup = useMemo(() => (file ? createLookup({ view, parcels: file, loadLots, price: price1913 as unknown as Record<string, [string, number, string]> }) : null), [view, file]);
  const [got, setGot] = useState<{ area: Draw["area"]; stats: Stats } | null>(null), [failed, setFailed] = useState(false), [copied, setCopied] = useState(false);
  useEffect(() => {
    let on = true;
    setCopied(false); setFailed(false);
    if (lookup && draw.area) lookup.statsIn(draw.area).then((stats) => on && setGot({ area: draw.area, stats: stats as unknown as Stats })).catch(() => on && setFailed(true));
    return () => { on = false; };
  }, [lookup, draw.area]);
  const stats = got && got.area === draw.area ? got.stats : null;
  // a ready-made area is whole neighbourhoods: count every lot of their ledgers, as their own panels do
  const whole = draw.area?.type === "polygon" && draw.area.dongs ? summarize(view.dongs.filter((d) => (draw.area as { dongs: string[] }).dongs.includes(d.eid))) : null;
  const totals = whole ? { lots: whole.parcels, pyeong: whole.area_pyeong, unread: whole.area_unread } : stats;
  const parts = !stats ? [] : GROUPS.flatMap((g) => {
    const c = whole ? { lots: whole.groups[g.key].parcels, pyeong: whole.groups[g.key].area_pyeong } : stats.groups[g.key];
    return c && c.lots ? [{ ...g, ...c, share: totals!.pyeong ? (100 * c.pyeong) / totals!.pyeong : 0 }] : [];
  });
  const priced = stats ? stats.dongs.filter((d) => d.price1913) : [];
  const yen = (v: string) => (v.includes("-") ? t("price.range", { a: v.split("-")[0], b: v.split("-")[1] }) : t("price.value", { v }));
  const text = () => {
    if (!stats) return "";
    return [t("area.copy.head"), t(whole ? "area.whole" : "area.counts", { n: n(totals!.lots), a: n(totals!.pyeong) }), ...parts.map((g) => `- ${code("group", g.key)}: ${t("n.lots", { n: n(g.lots) })}, ${t("n.pyeong", { n: n(g.pyeong) })} (${pct(g.share)})`),
      whole ? t("area.whole.sure", { n: n(stats.lots) }) : stats.estimated ? t("area.estimated", { n: n(stats.estimated) }) : "", priced.length ? `${t("price.title")}: ${priced.slice(0, 12).map((d) => `${dong(d.dong)} ${yen(d.price1913!.yenPerPyeong)}`).join(" · ")}${priced.length > 12 ? ` ${t("ohm.more", { n: n(priced.length - 12) })}` : ""}` : "", priced.length ? t("area.price.note") : "", t("area.source"), window.location.origin].filter(Boolean).join("\n");
  };
  const copy = async () => { try { await navigator.clipboard.writeText(text()); setCopied(true); } catch { setCopied(false); } };
  return (
    <div className="panel areaPanel">
      <div className="panelHead">
        <h2>{t("area.title")}</h2>
        <button className="close" onClick={onClose} aria-label={t("area.close")}>✕</button>
      </div>
      <div className="stages" role="group" aria-label={t("area.tools")}>
        {TOOLS.map((k) => <button key={k} aria-pressed={draw.tool === k} onClick={() => draw.onTool(k)}>{t(`area.tool.${k}`)}</button>)}
      </div>
      <p className="muted">{t(`area.how.${draw.tool}`)}</p>
      <div className="stages" role="group" aria-label={t("area.presets")}>
        <span>{t("area.presets")}</span>
        {PRESETS.map((p) => <button key={p.id} onClick={() => draw.onArea(areaOfDongs(view, p.dongs))}>{t(`area.preset.${p.id}`)}</button>)}
      </div>
      <div className="areaActs">
        <button onClick={copy} disabled={!stats}>{t("area.copy")}</button>
        <button onClick={() => draw.onArea(null)} disabled={!draw.area && !draw.drawing}>{t("area.clear")}</button>
        <span role="status">{copied ? t("report.copied") : ""}</span>
      </div>
      {!draw.area && <p className="fact">{t("area.none")}</p>}
      {draw.area && !stats && <p className="fact">{t(failed ? "map.failed" : "state.rows")}</p>}
      {stats && (
        <div className="areaResult">
          <p className="areaBig">{T(whole ? "area.whole" : "area.counts", { n: n(totals!.lots), a: n(totals!.pyeong) })}</p>
          {totals!.unread > 0 && <p className="muted">{t("by.unread", { n: n(totals!.unread) })}</p>}
          {whole ? <p className="muted">{t("area.whole.sure", { n: n(stats.lots) })}</p> : stats.estimated > 0 && <p className="muted">{t("area.estimated", { n: n(stats.estimated) })}</p>}
          <table className="groups">
            <thead><tr><th scope="col">{t("col.group")}</th><th scope="col">{t("col.share")}</th><th scope="col">{t("col.pyeong")}</th><th scope="col">{t("col.lots")}</th></tr></thead>
            <tbody>{parts.sort((a, b) => b.pyeong - a.pyeong).map((g) => (
              <tr key={g.key}>
                <th scope="row"><i className={g.key === UNKNOWN ? "sw mk dots" : "sw mk"} style={{ background: g.color, color: inkOn(g.key) }}>{g.key === UNKNOWN ? "" : code("mark", g.key)}</i>{code("group", g.key)}<span className="areaBar" style={{ width: `${g.share}%`, background: g.color }} /></th>
                <td><b>{pct(g.share)}</b></td><td>{n(g.pyeong)}</td><td>{n(g.lots)}</td>
              </tr>
            ))}</tbody>
          </table>
          {priced.length > 0 && (
            <section className="price1913">
              <p>{t("price.title")}</p>
              <ul className="areaPrices">{priced.map((d) => <li key={d.eid}>{dong(d.dong)} <b>{yen(d.price1913!.yenPerPyeong)}</b></li>)}</ul>
              <p className="muted">{t("area.price.note")}</p>
            </section>
          )}
          <p className="muted">{t(whole ? "area.whole.note" : "area.note")}</p>
        </div>
      )}
    </div>
  );
}
