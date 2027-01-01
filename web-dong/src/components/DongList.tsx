"use client";

import { useMemo, useState } from "react";
import { lead, mapColor } from "@/lib/derive";
import { type Say, useLang } from "@/lib/lang";
import { findDongs } from "@/lib/parcels";
import { n } from "@/lib/say";
import type { Dong, LotIndex } from "@/lib/types";

type Col = { key: string; label: string; get: (d: Dong) => string | number | null };
const sides = ({ code, comma }: Say, d: Dong) => d.open_side?.split("·").map((s) => code("side", s)).join(comma) ?? null;
const cols = (lots: LotIndex, L: Say): Col[] => { const { t, code, dong } = L; return [
  { key: "bu", label: t("list.bu"), get: (d) => code("bu", d.bu) }, { key: "dong", label: t("col.dong"), get: (d) => dong(d.dong) },
  { key: "area", label: t("col.pyeong"), get: (d) => d.area_pyeong }, { key: "parcels", label: t("col.lots"), get: (d) => d.parcels },
  { key: "lead", label: t("map.lead"), get: (d) => code("group", lead(d).first.key) }, { key: "leadPct", label: t("list.leadpct"), get: (d) => lead(d).first.area_pct },
  { key: "k", label: code("group", "조선인"), get: (d) => d.groups["조선인"].area_pct }, { key: "j", label: code("group", "일본인"), get: (d) => d.groups["일본인"].area_pct },
  { key: "s", label: code("group", "국유지"), get: (d) => d.groups["국유지"].area_pct }, { key: "diff", label: t("list.diff"), get: (d) => d.ledger_total.diff_area_pyeong },
  { key: "lots", label: t("list.sure"), get: (d) => lots[d.eid]?.n ?? 0 },
  { key: "doubt", label: t("stage:doubt"), get: (d) => lots[d.eid]?.doubt ?? 0 }, { key: "placed", label: t("stage:placed"), get: (d) => lots[d.eid]?.placed ?? 0 }, { key: "list", label: t("stage:list"), get: (d) => lots[d.eid]?.list ?? 0 },
  { key: "open", label: t("list.open"), get: (d) => sides(L, d) },
]; };

export default function DongList({ variants, lots, dongs, onPick }: { variants: Record<string, string>; lots: LotIndex; dongs: Dong[]; onPick: (eid: string) => void }) {
  const L = useLang(), { lang, t, code, dong, pct, signed } = L;
  const COLS = useMemo(() => cols(lots, L), [lots, L]);
  const [sort, setSort] = useState<{ key: string; down: boolean }>({ key: "area", down: true });
  const [q, setQ] = useState("");
  const rows = useMemo(() => {
    const get = COLS.find((c) => c.key === sort.key)!.get;
    const found = findDongs(dongs.map((d) => d.dong), dongs.map((d) => d.hanja), q.trim(), variants);
    return dongs.filter((d, i) => (d.bu + code("bu", d.bu)).includes(q.trim()) || (d.dong + d.bu).includes(q.trim()) || found[i]).sort((a, b) => {
      const x = get(a), y = get(b);
      if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1; // missing values always last
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), lang);
      return sort.down ? -c : c;
    });
  }, [COLS, dongs, sort, q, code, lang, variants]);
  return (
    <main className="listPage">
      <div className="listHead">
        <h2>{t("list.title", { n: n(rows.length) })}</h2>
        <input aria-label={t("list.find")} placeholder={t("list.hint")} value={q} onChange={(e) => setQ(e.target.value)} />
        <p className="muted">{t("list.note")}</p>
      </div>
      <div className="tableWrap">
        <table>
          <thead><tr>{COLS.map((c) => (
            <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.down ? "descending" : "ascending") : undefined}>
              <button onClick={() => setSort((s) => ({ key: c.key, down: s.key === c.key ? !s.down : !["bu", "dong", "lead", "open"].includes(c.key) }))}>{c.label}{sort.key === c.key ? (sort.down ? " ▼" : " ▲") : ""}</button>
            </th>))}</tr></thead>
          <tbody>
            {rows.map((d) => {
              const l = lead(d);
              return (
                <tr key={d.eid} data-eid={d.eid} onClick={() => onPick(d.eid)}>
                  <td>{code("bu", d.bu)}</td><th scope="row"><button>{dong(d.dong)}</button></th><td>{n(d.area_pyeong)}</td><td>{n(d.parcels)}</td>
                  <td className="t"><i className="sw" style={{ background: mapColor(l.first.key) }} />{code("group", l.first.key)}{l.underHalf && " ◐"}</td><td>{pct(l.first.area_pct)}</td>
                  <td>{pct(d.groups["조선인"].area_pct)}</td><td>{pct(d.groups["일본인"].area_pct)}</td><td>{pct(d.groups["국유지"].area_pct)}</td>
                  <td>{d.ledger_total.diff_area_pyeong === null ? t("list.nototal") : signed(d.ledger_total.diff_area_pyeong)}</td><td>{lots[d.eid] ? `${n(lots[d.eid].n)} (${pct((100 * lots[d.eid].n) / d.parcels)})` : t("list.nolots")}</td><td>{n(lots[d.eid]?.doubt ?? 0)}</td><td>{n(lots[d.eid]?.placed ?? 0)}</td><td>{n(lots[d.eid]?.list ?? 0)}</td><td className="t">{lang === "ko" ? d.open_side : sides(L, d)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <p className="state">{t("list.none", { q })}</p>}
      </div>
    </main>
  );
}
