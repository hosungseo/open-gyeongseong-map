"use client";

import { useMemo } from "react";
import { search, type Parcel, type ParcelFile, type Query } from "@/lib/parcels";
import { findName, type Kind } from "@/lib/who";
import { useLang } from "@/lib/lang";
import { n } from "@/lib/say";
import ParcelTable from "./ParcelTable";

export default function FindPage({ rows, file, dongNames, hanja, q, onQuery, onOpen, onMap }: {
  rows: Parcel[]; file: ParcelFile; dongNames: string[]; hanja: string[]; q: Query; onQuery: (q: Query) => void; onOpen: (p: Parcel) => void; /** Shows the lots of the name together on the map. */ onMap: (name: string, kind: Kind) => void;
}) {
  const { t } = useLang();
  const hits = useMemo(() => search(rows, dongNames, q, file.variants, hanja), [rows, dongNames, hanja, q, file]);
  const byName = q.name.trim() && !q.dong.trim() && !q.jibun.trim() ? q.name.trim() : "", all = useMemo(() => (byName ? findName(rows, byName, file.variants) : null), [byName, rows, file]);
  const set = (part: Partial<Query>) => onQuery({ ...q, ...part });
  const asked = Boolean(q.name.trim() || q.dong.trim() || q.jibun.trim());
  return (
    <main className="findPage">
      <div className="findBar" role="search">
        <label>{t("find.name")}<input autoFocus value={q.name} onChange={(e) => set({ name: e.target.value })} /></label>
        <label>{t("col.dong")}<input value={q.dong} onChange={(e) => set({ dong: e.target.value })} /></label>
        <label>{t("col.jibun")}<input value={q.jibun} onChange={(e) => set({ jibun: e.target.value })} /></label>
        <button onClick={() => set({ name: "", dong: "", jibun: "" })}>{t("find.clear")}</button>
      </div>
      {asked ? (
        <>
          <h2>{t(q.name.trim() ? "find.byname" : "find.byplace")}</h2>
          <p className="same">{t("find.same")}</p>
          <p className="muted">{t("table.note")}</p>
          {all && (hits.length > 0 || all.near.length > 0) && <p className="toWho">{hits.length > 0 && <button onClick={() => onMap(byName, all.same.length ? "same" : "part")}>{t("find.map")}</button>}{all.near.length > 0 && <button onClick={() => onMap(byName, "near")}>{t("find.near", { n: n(all.near.length) })}</button>}</p>}
          {hits.length ? <ParcelTable key={`${q.name}|${q.dong}|${q.jibun}`} rows={hits} dongNames={dongNames} onOpen={onOpen} onName={(name) => set({ name, dong: "", jibun: "" })} />
            : <p className="state">{t("find.none")}</p>}
        </>
      ) : (
        <div className="hint">
          <h2>{t("find.title", { n: n(rows.length) })}</h2>
          <p>{t("find.how")}</p>
          <p>{t("find.sound")}</p>
        </div>
      )}
    </main>
  );
}
