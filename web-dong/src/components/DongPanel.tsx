"use client";

import { lazy, Suspense, useMemo, useState } from "react";
import { GROUP_OF_CLASS, inkOn, GROUPS, ROYAL, UNKNOWN, cellOf, lead } from "@/lib/derive";
import { useLang } from "@/lib/lang";
import { useLots } from "@/lib/lotStore";
import { type Picked, pickRow, type Stage, stagesOf, unpackLots } from "@/lib/lots";
import type { Parcel } from "@/lib/parcels";
import { n } from "@/lib/say";
import type { Dong, LotIndex, Missing, OldMap, View } from "@/lib/types";
import Ink from "./Ink";
import LotCard from "./LotCard";
import Report from "./Report";
import { FacilityFold, RecordFold } from "./Records";
import { notesForDong } from "@/lib/records";
import { modernNames, modernOf } from "@/lib/modern";
import price1913 from "@/lib/price1913.json";
import CompareButton from "./CompareButton";
import Num from "./Num";
import ParcelTable from "./ParcelTable";
import { StackBar } from "./StackBar";

const DongFateTab = lazy(() => import("./DongFateTab"));
const ALL_TABS = ["lots", "fate", "groups", "jimok", "shared", "total", "other"] as const;

export default function DongPanel({ dong: d, index, lot, onLot, old, loose, missing, rows, onClose, onOpen, onName, onBack, onLandmark }: {
  dong: Dong; index: LotIndex[string] | undefined; lot: string | null; onLot: (jibun: string | null) => void; old: OldMap | null; loose: View["map"]["loose"][number] | null; missing: Missing | null; rows: Parcel[] | null; onClose: () => void; onOpen: (p: Parcel) => void; onName: (name: string) => void; /** Set while the lots of a name are on the map. */ onBack?: () => void; onLandmark?: (id: string) => void;
}) {
  const L = useLang(), { t, T, code, book, jimok, comma, pct, signed } = L;
  const price = (price1913 as unknown as Record<string, [string, number, string] | undefined>)[d.eid];
  const yen = price && (price[0].includes("-") ? t("price.range", { a: price[0].split("-")[0], b: price[0].split("-")[1] }) : t("price.value", { v: price[0] }));
  const file = useLots(index ? d.eid : null), stages = useMemo(() => (file ? stagesOf(file) : undefined), [file]);
  const picked = useMemo<Picked | null>(() => {
    if (!lot || !file || !rows) return null;
    if (lot[0] === "?") return file.blank[Number(lot.slice(1))] ? { blank: true } : null;
    const row = rows.find((r) => r.jibun === lot); if (!row) return null;
    const all: Parcel[] = []; for (const r of rows) all[r.id] = r; // the file speaks of row numbers
    return pickRow(unpackLots(file, all, GROUP_OF_CLASS), row);
  }, [lot, file, rows]);
  const [only, setOnly] = useState<Stage | null>(null);
  const filters: [Stage | null, string, number][] = index ? [[null, t("stage.all"), d.parcels], ["sure", t("stage:sure"), index.n], ["doubt", t("stage:doubt"), index.doubt], ["placed", t("stage:placed"), index.placed], ["list", t("stage.listfilter"), index.list]] : [];
  const [by, setBy] = useState<"area" | "parcel">("area");
  const [tab, setTab] = useState<(typeof ALL_TABS)[number]>("lots");
  const places = old?.facilities.filter((f) => f.eid === d.eid) ?? [], TABS = places.length ? ALL_TABS : ALL_TABS.slice(0, -1);
  const l = lead(d), unk = d.groups[UNKNOWN], royal = cellOf(d.classes, ROYAL), total = d.ledger_total;
  const move = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length];
    setTab(next);
    document.getElementById(`tab-${TABS.indexOf(next)}`)?.focus();
  };
  return (
    <div className="panel dongPanel">
      {onBack && <button className="back" onClick={onBack}>{t("who.back")}</button>}
      <div className="panelHead">
        <h2>{L.dong(d.dong)} <span>{code("bu", d.bu)}</span></h2>
        <p>{t("dong.size", { l: n(d.parcels), a: n(d.area_pyeong) })}</p>
        <CompareButton />
        <button className="close" onClick={onClose} aria-label={t("dong.close")}>✕</button>
      </div>
      {modernOf(d.dong).length > 0 && <p className="todayLine">{L.lang === "en" && <span lang="ja">{d.hanja} · </span>}{t("dong.today", { names: modernNames(d.dong, L.lang).slice(0, 3).join(L.comma) })}</p>}
      <p className="leadLine">
        {T("dong.lead", { name: code("group", l.first.key), pct: pct(l.first.area_pct) })}
        {l.underHalf && t("dong.half")}
        {l.unsure && t("dong.unsure")}
        {loose ? t("dong.loose")
          : d.open_side && t("dong.open", { list: d.open_side.split("·").map((s) => code("side", s)).join(comma) })}
        {d.fitted && t("dong.fitted")}
      </p>
      <p className="lotCount">{index ? T("dong.lots", { all: n(d.parcels), n: n(index.n), pct: pct((100 * index.n) / d.parcels), doubt: n(index.doubt), placed: n(index.placed), list: n(index.list) }) : t("dong.nolots", { all: n(d.parcels) })}</p>
      {missing && <p className="lotCount">{T("missing", { bundle: code("bundle", missing.bundle), no: missing.no })}{missing.pct ? t("missing.share", { pct: missing.pct }) : t("missing.none")}{missing.detail_lots > 0 && t("missing.detail", { n: n(missing.detail_lots) })}</p>}
      {price && (
        <section className="price1913" aria-label={t("price.title")}>
          <p>{t("price.title")} <b>{yen}</b></p>
          <p>{T("price.other")}</p>
          <p className="muted">{t("price.src", { name: price[2] })} · <a href={`https://dl.ndl.go.jp/pid/950750/1/${price[1]}`} target="_blank" rel="noreferrer">{t("price.page")}</a></p>
        </section>
      )}
      <RecordFold notes={notesForDong(d.dong)} />
      <FacilityFold eid={d.eid} />
      <p className="reportRow">
        <Report form={() => ({
          title: t("report.title", { what: L.dong(d.dong) }),
          target: [[t("report.kind"), t("report.kind.dong")], [t("col.dong"), L.dong(d.dong)], [t("report.dongid"), d.eid]],
          current: [
            [t("col.lotcount"), t("n.lots", { n: n(d.parcels) })], [t("col.area"), t("n.pyeong", { n: n(d.area_pyeong) })],
            ...GROUPS.filter((g) => d.groups[g.key].parcels > 0).map((g): [string, string] => [code("group", g.key), pct(d.groups[g.key].area_pct)]),
            ...(price ? [[t("price.title"), yen!] as [string, string]] : []),
            [t("report.address"), window.location.href],
          ],
          source: [t("report.ledger.dong", { book: d.book_mngno }), ...(price ? [t("price.src", { name: price[2] })] : [])],
        })} />
      </p>
      {index && <LotCard picked={picked} at={d} dong={L.dong(d.dong)} listed={index.list} onOpen={onOpen} onLot={onLot} />}
      <div className="seg" role="group" aria-label={t("by")}>
        <button aria-pressed={by === "area"} onClick={() => setBy("area")}><Ink group={`by-${d.eid}`} on={by === "area"} />{t("by.area")}</button>
        <button aria-pressed={by === "parcel"} onClick={() => setBy("parcel")}><Ink group={`by-${d.eid}`} on={by === "parcel"} />{t("by.lots")}</button>
        {d.area_unread > 0 && <span>{t("by.unread", { n: n(d.area_unread) })}</span>}
      </div>
      <StackBar groups={d.groups} by={by} height={22} />
      <ul className="barKeys">
        {GROUPS.filter((g) => d.groups[g.key].parcels > 0).map((g) => (
          <li key={g.key}><i className={g.key === UNKNOWN ? "sw mk dots" : "sw mk"} style={{ background: g.color, color: inkOn(g.key) }}>{g.key === UNKNOWN ? "" : code("mark", g.key)}</i>{code("group", g.key)} <b><Num v={by === "area" ? d.groups[g.key].area_pct : d.groups[g.key].parcel_pct} as="pct" /></b>
            {g.key === "조선인" && <em>{t("royal.area", { royal: code("class", ROYAL), n: n(royal.area_pyeong) })}</em>}</li>
        ))}
      </ul>

      <div className="tabs" role="tablist" onKeyDown={move}>
        {TABS.map((k, i) => (
          <button key={k} id={`tab-${i}`} role="tab" aria-selected={tab === k} aria-controls="tab-body" tabIndex={tab === k ? 0 : -1} onClick={() => setTab(k)}><Ink group={`tab-${d.eid}`} on={tab === k} />{t(`tab.${k}`)}</button>
        ))}
      </div>
      <div id="tab-body" role="tabpanel" className="tabBody">
        {tab === "lots" && (rows
          ? <><p className="muted">{t("table.note")}{t("lots.byname")}</p>
              {index && <div className="stages" role="group" aria-label={t("lots.stages")}>{filters.map(([key, label, count]) => <button key={key ?? "all"} aria-pressed={only === key} onClick={() => setOnly(key)}>{label} {n(count)}</button>)}</div>}
              {only === "list" && index && <p className="muted">{t("lots.list")}{index.blank > 0 && t("lots.list.blank", { n: n(index.blank) })}</p>}
              <ParcelTable key={only ?? "all"} rows={only && stages ? rows.filter((r) => stages.get(r.id)?.stage === only) : rows} stages={stages} lot={lot} onLot={onLot} onOpen={onOpen} onName={onName} sortable /></>
          : <p className="fact">{t("state.rows")}</p>)}
        {tab === "fate" && <Suspense fallback={<p className="fact">{t("v12.loading")}</p>}><DongFateTab eid={d.eid} onLandmark={onLandmark} /></Suspense>}
        {tab === "groups" && (
          <>
            <table className="groups">
        <thead><tr><th scope="col">{t("col.group")}</th><th scope="col">{t("col.share")}</th><th scope="col">{t("col.pyeong")}</th><th scope="col">{t("col.lots")}</th></tr></thead>
        <tbody>
          {GROUPS.filter((g) => d.groups[g.key].parcels > 0).map((g) => {
            const c = d.groups[g.key];
            return [
              <tr key={g.key}>
                <th scope="row"><i className={g.key === UNKNOWN ? "sw mk dots" : "sw mk"} style={{ background: g.color, color: inkOn(g.key) }}>{g.key === UNKNOWN ? "" : code("mark", g.key)}</i>{code("group", g.key)}</th>
                <td><b><Num v={by === "area" ? c.area_pct : c.parcel_pct} as="pct" /></b>
                  {by === "area" && g.key !== UNKNOWN && unk.area_pyeong > 0 && <small>{t("groups.max", { pct: pct(c.area_pct_max ?? null) })}</small>}</td>
                <td>{n(c.area_pyeong)}</td><td>{n(c.parcels)}</td>
              </tr>,
              g.key === "조선인" && (
                <tr key="royal" className="sub"><th scope="row">{t("royal.part", { royal: code("class", ROYAL) })}</th><td /><td>{n(royal.area_pyeong)}</td><td>{n(royal.parcels)}</td></tr>
              ),
            ];
          })}
        </tbody>
      </table>
      {by === "area" && unk.area_pyeong > 0 && <p className="muted">{t("groups.max.note", { n: n(unk.area_pyeong) })}</p>}
          </>
        )}
        {tab === "jimok" && (
          <>
            <p className="muted">{t("jimok.note")}</p>
            <table className="groups"><thead><tr><th scope="col">{t("col.jimok")}</th><th scope="col">{t("col.share")}</th><th scope="col">{t("col.pyeong")}</th><th scope="col">{t("col.lots")}</th></tr></thead>
              <tbody>{Object.entries(d.jimok).sort((a, b) => b[1].area_pyeong - a[1].area_pyeong).map(([k, c]) => (
                <tr key={k}><th scope="row">{L.lang !== "ja" && jimok(k) && jimok(k) !== book(k) ? (L.ko ? `${jimok(k)} ${k}` : `${jimok(k)} (${k})`) : L.jimokBoth(k)}</th><td>{pct((100 * c.area_pyeong) / d.area_pyeong)}</td><td>{n(c.area_pyeong)}</td><td>{n(c.parcels)}</td></tr>
              ))}</tbody></table>
          </>
        )}
        {tab === "other" && old && (
          <>
            <p className="fact">{t("other.note", { year: old.year, title: t("map1914") })}</p>
            <table className="groups"><thead><tr><th scope="col">{t("other.name")}</th><th scope="col">{t("other.kind")}</th><th scope="col">{t("other.from")}</th><th scope="col">{t("other.at")}</th></tr></thead>
              <tbody>{places.map((f) => <tr key={f.name_ja + f.at.join()}><th scope="row">{L.lang === "ja" ? f.name_ja : `${code("place", f.name_ja)} ${f.name_ja}`}</th><td>{code("kind", f.kind)}</td><td>{f.from.map((x) => code("from", x)).join(comma)}</td><td>{t(f.sure ? "other.sure" : "other.unsure")}</td></tr>)}</tbody></table>
            <p className="muted">{t("other.edge")}</p>
          </>
        )}
        {tab === "shared" && (d.co_owned.parcels ? (
          <p className="fact">{T("shared.some", { n: n(d.co_owned.parcels), a: n(d.co_owned.area_pyeong) })}</p>
        ) : <p className="fact">{t("shared.none")}</p>)}
        {tab === "total" && (total.area_pyeong === null ? (
          <p className="fact">{t("total.none")}</p>
        ) : (
          <>
            <p className="muted">{t("total.note")}</p>
            <table className="groups"><thead><tr><th scope="col" /><th scope="col">{t("col.pyeong")}</th><th scope="col">{t("col.lots")}</th></tr></thead><tbody>
              <tr><th scope="row">{t("total.book")}</th><td>{n(total.area_pyeong)}</td><td>{total.parcels === null ? t("unread") : n(total.parcels)}</td></tr>
              <tr><th scope="row">{t("total.read")}</th><td>{n(d.area_pyeong)}</td><td>{n(d.parcels)}</td></tr>
              <tr><th scope="row"><b>{t("total.diff")}</b></th><td><b>{signed(total.diff_area_pyeong!)}</b></td><td><b>{total.diff_parcels === null ? "—" : signed(total.diff_parcels)}</b></td></tr>
            </tbody></table>
          </>
        ))}
      </div>
    </div>
  );
}
