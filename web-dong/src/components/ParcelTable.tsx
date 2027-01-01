"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useLang } from "@/lib/lang";
import { n } from "@/lib/say";
import type { Word } from "@/lib/words";
import Ink from "./Ink";
import Pager from "./Pager";
import type { Standing } from "@/lib/lots";
import type { Parcel } from "@/lib/parcels";

const SIZE = 50;

/** Every row looks the same, whoever the owner is. Paged, never folded. */
export default function ParcelTable({ rows, stages, lot, onLot, dongNames, onOpen, onName, sortable }: {
  rows: Parcel[]; /** Where each row stands on the map; the lot number then leads to its card. */ stages?: Map<number, Standing>; lot?: string | null; onLot?: (jibun: string) => void; dongNames?: string[]; onOpen: (p: Parcel) => void; onName?: (name: string) => void; sortable?: boolean;
}) {
  const { ko, t, T, code, dong, book, jimok, comma } = useLang(), read = (s: string) => book(s) || t("unread");
  const note = (s: Standing) => [...(s.by && s.by !== "read" ? [code("by", s.by)] : []), ...s.why.map((w) => t(`${s.stage === "doubt" ? "note" : "short"}:${w}` as Word, w === "area" ? { d: s.diff.toFixed(1) } : undefined))].join(comma);
  const id = useId();
  const [at, setAt] = useState(0);
  const [byArea, setByArea] = useState(false);
  const list = byArea ? [...rows].sort((a, b) => (b.area ?? -1) - (a.area ?? -1)) : rows;
  const last = Math.max(0, Math.ceil(list.length / SIZE) - 1), page = Math.min(at, last), from = page * SIZE;
  // a lot chosen on the map is shown in the list too
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (lot) { const i = list.findIndex((r) => r.jibun === lot); if (i >= 0) setAt(Math.floor(i / SIZE)); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [lot, byArea]);
  useEffect(() => { if (lot) box.current?.querySelector("tr.on")?.scrollIntoView({ block: "nearest" }); }, [lot, page]);
  return (
    <div className="parcels">
      <div className="pager">
        <span>{T(list.length ? "table.range" : "table.zero", { all: n(list.length), a: n(from + 1), b: n(Math.min(from + SIZE, list.length)) })}</span>
        {sortable && (
          <span className="seg small" role="group" aria-label={t("table.order")}>
            <button aria-pressed={!byArea} onClick={() => { setByArea(false); setAt(0); }}><Ink group={`order-${id}`} on={!byArea} />{t("table.book")}</button>
            <button aria-pressed={byArea} onClick={() => { setByArea(true); setAt(0); }}><Ink group={`order-${id}`} on={byArea} />{t("table.wide")}</button>
          </span>
        )}
        <Pager page={page} last={last} onPage={setAt} />
      </div>
      <div className="rows" ref={box} key={`${page}-${byArea}`} tabIndex={0} role="region" aria-label={t("table.label")}>
        <table>
          <thead><tr>{dongNames && <th scope="col">{t("col.dong")}</th>}<th scope="col">{t("col.jibun")}</th>{stages && <th scope="col">{t("table.map")}</th>}<th scope="col">{t("col.jimok")}</th><th scope="col">{t("col.pyeong")}</th><th scope="col">{t("table.name")}</th><th scope="col">{t("table.address")}</th><th scope="col">{t("col.group")}</th>{!stages && <th scope="col">{t("table.shared")}</th>}<th scope="col">{t("card.flags")}</th><th scope="col">{t("table.scan")}</th></tr></thead>
          <tbody>
            {list.slice(from, from + SIZE).map((p) => (
              <tr key={p.id} className={lot && lot === p.jibun ? "on" : undefined}>
                {dongNames && <td>{dong(dongNames[p.dongAt])}</td>}
                <td className="r">{stages?.has(p.id) && onLot ? <button className="toMap" onClick={() => onLot(p.jibun)} title={t("table.place")}>{book(p.jibun)}</button> : read(p.jibun)}</td>
                {stages && <td className="at"><span className={stages.get(p.id)!.stage === "doubt" ? "guessTag" : undefined}>{t(`stage:${stages.get(p.id)!.stage}`)}</span>{note(stages.get(p.id)!) && <small>{note(stages.get(p.id)!)}</small>}</td>}
                <td title={jimok(p.jimok) || undefined}>{read(p.jimok)}</td>
                <td className="r">{p.area === null ? t("unread") : n(p.area)}</td>
                <td className="name">{onName ? <button onClick={() => onName(p.name)} title={t("table.find")}>{read(p.name)}</button> : read(p.name)}{ko && <small>{p.sound !== p.name && p.sound}</small>}</td>
                <td>{book(p.address) || <span className="muted">{t("empty")}</span>}</td>
                <td className={p.cls.length <= 6 ? "cls" : undefined}>{code("class", p.cls)}{stages && p.shared && t("table.shared.in")}</td>
                {!stages && <td>{p.shared ? t("table.shared") : ""}</td>}
                <td className="marks">{p.marks.map((m) => code("flag", m)).join(comma)}</td>
                <td><button className="open" onClick={() => onOpen(p)} aria-label={t("table.open", { no: book(p.jibun), n: p.page })}>{t("n.page", { n: p.page })}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
