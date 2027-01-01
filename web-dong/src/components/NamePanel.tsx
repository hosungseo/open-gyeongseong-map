"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { GROUP_OF_CLASS } from "@/lib/derive";
import { useLang } from "@/lib/lang";
import { useLots } from "@/lib/lotStore";
import { pickRow, unpackLots } from "@/lib/lots";
import type { Parcel } from "@/lib/parcels";
import { n } from "@/lib/say";
import type { View } from "@/lib/types";
import { dongsOf, type Found, type Kind, KINDS, type PlaceFile, STAGES, stageOf } from "@/lib/who";
import LotCard from "./LotCard";
import Pager from "./Pager";

const SIZE = 50;

/** The lots of one name, dong by dong. The same for every name: no sum, no order but that of the ledger. */
export default function NamePanel({ view, rows, found, kind, places, chosen, onKind, onLot, onOpen, onClose }: {
  view: View; rows: Parcel[]; found: Found; kind: Kind; places: PlaceFile | null; /** The lot whose card is open. */ chosen: Parcel | null; onKind: (k: Kind) => void; onLot: (eid: string | null, jibun: string | null) => void; onOpen: (p: Parcel) => void; onClose: () => void;
}) {
  const { ko, t, T, code, dong, book, jimok, comma } = useLang(), read = (s: string) => book(s) || t("unread");
  const list = found[kind], spelled = kind === "same" ? [...new Set(list.map((r) => r.name))] : [];
  const [at, setAt] = useState(0), last = Math.max(0, Math.ceil(list.length / SIZE) - 1), page = Math.min(at, last), shown = list.slice(page * SIZE, (page + 1) * SIZE);
  const eid = chosen ? view.dongs[chosen.dongAt].eid : null, file = useLots(eid);
  const card = useMemo(() => (chosen && file ? pickRow(unpackLots(file, rows, GROUP_OF_CLASS), chosen) : null), [chosen, file, rows]);
  const count = STAGES.map((s) => (places ? list.filter((r) => stageOf(places, r.id) === s).length : 0));
  const perDong = useMemo(() => { const m = new Map<number, number>(); for (const r of list) m.set(r.dongAt, (m.get(r.dongAt) ?? 0) + 1); return m; }, [list]);
  // a lot chosen on the map is shown in the list too
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const i = chosen ? list.indexOf(chosen) : -1; if (i >= 0) setAt(Math.floor(i / SIZE)); }, [chosen, list]);
  useEffect(() => { box.current?.querySelector("tr.on")?.scrollIntoView({ block: "nearest" }); }, [chosen, page]);
  return (
    <div className="panel dongPanel whoPanel">
      <div className="panelHead">
        <h2>{T(`who.${kind}`, { n: n(list.length), d: n(dongsOf(list)) })}</h2>
        <button className="close" onClick={onClose} aria-label={t("who.close")}>✕</button>
      </div>
      <div className="stages" role="group" aria-label={t("who.kinds")}>
        {KINDS.map((k) => <button key={k} aria-pressed={k === kind} disabled={!found[k].length} onClick={() => { setAt(0); onKind(k); }}>{t(`who.tab.${k}`)} {n(found[k].length)}</button>)}
      </div>
      {spelled.length > 1 && <p className="muted">{t("who.spelled", { n: n(spelled.length), list: spelled.slice(0, 8).map(read).join(comma) })}{spelled.length > 8 && t("who.more")}</p>}
      {kind === "part" && <p className="muted">{t("who.part.note")}</p>}
      {kind === "near" && <p className="muted">{t("who.near.note")}</p>}
      <LotCard picked={card} at={chosen ? view.dongs[chosen.dongAt] : null} dong={chosen ? dong(view.dongs[chosen.dongAt].dong) : ""} listed={eid ? view.lots[eid]?.list ?? 0 : 0} onOpen={onOpen} onLot={(j) => onLot(j ? eid : null, j)} />
      {places && <p className="whoCount">{T("who.count", { sure: n(count[0]), doubt: n(count[1]), placed: n(count[2]), list: n(count[3]) })}</p>}
      <p className="same">{t("who.caution")}</p>
      <div className="parcels">
        <div className="pager"><span>{T(list.length ? "table.range" : "table.zero", { all: n(list.length), a: n(page * SIZE + 1), b: n(page * SIZE + shown.length) })}</span>{last > 0 && <Pager page={page} last={last} onPage={setAt} />}</div>
        <div className="rows" ref={box} key={`${kind}-${page}`} tabIndex={0} role="region" aria-label={t("table.label")}>
          <table>
            <thead><tr><th scope="col">{t("col.jibun")}</th><th scope="col">{t("table.map")}</th><th scope="col">{t("col.jimok")}</th><th scope="col">{t("col.pyeong")}</th><th scope="col">{t("table.name")}</th><th scope="col">{t("table.address")}</th><th scope="col">{t("table.scan")}</th></tr></thead>
            <tbody>
              {shown.map((p, i) => {
                const d = view.dongs[p.dongAt];
                return (
                  <Fragment key={p.id}>
                    {(i === 0 || shown[i - 1].dongAt !== p.dongAt) && <tr className="dongRow"><th scope="rowgroup" colSpan={7}>{dong(d.dong)} <span>{code("bu", d.bu)} {t("n.lots", { n: n(perDong.get(p.dongAt)!) })}</span></th></tr>}
                    <tr className={p === chosen ? "on" : undefined} data-row={p.id}>
                      <td className="r"><button className="toMap" onClick={() => onLot(d.eid, p.jibun)} title={t("table.place")}>{read(p.jibun)}</button></td>
                      <td className="at">{places && <span className={stageOf(places, p.id) === "doubt" ? "guessTag" : undefined}>{t(`stage:${stageOf(places, p.id)}`)}</span>}</td>
                      <td title={jimok(p.jimok) || undefined}>{read(p.jimok)}</td>
                      <td className="r">{p.area === null ? t("unread") : n(p.area)}</td>
                      <td className="name">{read(p.name)}{ko && <small>{p.sound !== p.name && p.sound}</small>}</td>
                      <td>{book(p.address) || <span className="muted">{t("empty")}</span>}</td>
                      <td><button className="open" onClick={() => onOpen(p)} aria-label={t("table.open", { no: book(p.jibun), n: p.page })}>{t("n.page", { n: p.page })}</button></td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
