"use client";

import { BIG, ROYAL, UNKNOWN, cellOf } from "@/lib/derive";
import { useLang } from "@/lib/lang";
import { n } from "@/lib/say";
import type { Fact, View } from "@/lib/types";
import { WORDS, type Word } from "@/lib/words";
import ohm from "@/lib/ohmMeta.json";
import eras from "@/lib/erasMeta.json";
import price1913 from "@/lib/price1913.json";
import { NoteList } from "./Records";
import { FACILITIES, notesForTopic } from "@/lib/records";
import { ContributorsList } from "./Contributors";

export default function Notes({ view, onLot }: { view: View; onLot?: (eid: string, jibun: string) => void }) {
  const { t, T, code, dong, comma, pct } = useLang();
  const all = view.total, c = (k: string) => cellOf(all.classes, k), lc = view.ledger_check, unk = all.groups[UNKNOWN];
  const big = view.dongs.find((d) => d.dong === BIG);
  const wide = view.facts.filter((f) => f.area), compared = view.facts.filter((f) => f.compare && !f.area), local = view.facts.filter((f) => f.group === "장부 읽는 법" && !f.area && !f.compare);
  const loose = view.map.loose.map((l) => ({ ...l, dong: dong(view.dongs.find((d) => d.eid === l.eid)!.dong) }));
  const count = (k: "n" | "doubt" | "placed" | "list" | "blank") => Object.values(view.lots).reduce((a, l) => a + l[k], 0), drawn = count("n");
  const list = (names: string[]) => names.map(dong).join(comma);
  return (
    <main className="notes">
      <section className="span">
        <h2>{t("n0.h")}</h2>
        <p>{T("n0.name")}</p>
        <p>{T("n0.not")}</p>
      </section>
      <section className="span" id="contributors">
        <h2>{t("contrib.title")}</h2>
        <ContributorsList onLot={onLot} />
      </section>
      <section className="span">
        <h2>{t("n8.h")}</h2>
        {(["n8.use", "n8.ledger", "n8.map", "n8.report", "n8.books", "n8.quiz", "n8.font"] as const).map((k) => <p key={k}>{T(k)}</p>)}
      </section>
      <section className="span">
        <h2>{t("n9.h")}</h2>
        <p>{T("n9.what", { date: ohm.fetched, n: n(ohm.total), building: n(ohm.kinds.building), gate: n(ohm.kinds.gate), wall: n(ohm.kinds.wall), other: n(ohm.kinds.bridge + ohm.kinds.facility + ohm.kinds.ground), named: n(ohm.named) })}</p>
        <p>{T("n9.caution")}</p>
        <p>{T("n9.later", { late: n(ohm.late), dateOnly: n(ohm.dateOnly) })}</p>
        <p>{T("n9.offset")}</p>
        <p>{T("n9.card", { m: n(ohm.margin), k: n(ohm.onCard), lots: n(ohm.cardLots) })}</p>
      </section>
      <section className="span">
        <h2>{t("n12.h")}</h2>
        <p>{T("n12.note")}</p>
        <p className="muted">{t("records.ai")}</p>
        <NoteList notes={notesForTopic("survey")} />
      </section>
      <section className="span">
        <h2>{t("n13.h")}</h2>
        <p className="muted">{t("records.ai")}</p>
        <NoteList notes={notesForTopic("state")} />
      </section>
      <section className="span">
        <h2>{t("n14.h")}</h2>
        <p className="muted">{t("records.ai")}</p>
        <NoteList notes={notesForTopic("trade")} />
      </section>
      <section className="span">
        <h2>{t("n11.h")}</h2>
        <p>{T("n11.what", { all: n(118), n: n(Object.keys(price1913).length) })}</p>
        <p>{T("price.other")}</p>
      </section>
      <section className="span">
        <h2>{t("n15.h")}</h2>
        <p>{T("n15.what", { all: n(93), n: n(Object.values(FACILITIES).reduce((a, l) => a + l!.length, 0)) })}</p>
      </section>
      <section className="span">
        <h2>{t("n10.h")}</h2>
        <p>{T("n10.what")}</p>
        <p>{T("n10.from")}</p>
        <p>{T("n10.how", { y36: n(eras.err.y36.check), k36: n(eras.err.y36.n), max36: n(eras.err.y36.max), lo: n(eras.err.y36.blocks[0]), hi: n(eras.err.y36.blocks[1]), y07: n(eras.err.y07.check), k07: n(eras.err.y07.n), max07: n(eras.err.y07.max) })}</p>
        <p>{T("n10.not")}</p>
      </section>
      <section>
        <h2>{t("n1.h")}</h2>
        <p>{T("n1.count", { d: n(all.dongs), l: n(all.parcels), a: n(all.area_pyeong), u: n(all.area_unread), v: view.edition })}</p>
        <p>{T("n1.names")}</p>
        {view.excluded.length > 0 && <p>{T("n1.excluded", { n: n(view.excluded.length), list: view.excluded.map((x) => t("n1.excluded.item", { dong: dong(x.dong), page: x.page, ko: x.village_ko, village: x.village, no: x.jibun })).join(t("n1.excluded.join")) })}</p>}
        <p>{T("n1.equal")}</p>
        <p>{T("n1.sound")}</p>
        <p>{T("n1.roads", { n: n(cellOf(all.jimok, "道路").parcels) })}</p>
        {big && <p>{T("n1.big", { big: dong(BIG), bu: code("bu", big.bu), pct: pct((100 * big.area_pyeong) / all.area_pyeong) })}</p>}
      </section>
      <section>
        <h2>{t("n2.h")}</h2>
        <p>{T("n2.people")}</p>
        <p>{T("n2.state", { n: n(c("국유(國)").parcels) })}</p>
        <p>{T("n2.yi", { n: n(c("이왕직").parcels), r: n(c(ROYAL).parcels), a: n(c(ROYAL).area_pyeong), yi: T("yi.what") })}<small className="cite">{t("yi.cite")}</small></p>
        <p>{T("n2.foreign", { c: n(c("중국인").parcels), w: n(c("그 밖의 외국인·외국 정부").parcels) })}</p>
        <p>{T("n2.bodies", { n: n(c("동·정 공동").parcels) })}</p>
        <p>{T("n2.firms")}</p>
        <p>{T("n2.shared", { n: n(all.co_owned.parcels), a: n(all.co_owned.area_pyeong) })}</p>
        <p>{T("n2.unknown", { n: n(unk.parcels), a: n(unk.area_pyeong), u: n(unk.area_unread) })}</p>
      </section>
      <section>
        <h2>{t("n3.h")}</h2>
        <p>{T("n3.equal", { t: n(lc.dongs_with_total), b: n(lc.both_equal), l: n(lc.parcels_equal) })}</p>
        <p>{T("n3.off", { n: n(lc.area_diff_over_1pct.length), list: list(lc.area_diff_over_1pct) })}</p>
        <p>{T("n3.none", { n: n(lc.dongs_without_total.length), list: list(lc.dongs_without_total) })}</p>
      </section>
      <section>
        <h2>{t("n4.h")}</h2>
        <p>{T("n4.color")}</p>
        <p>{T("n4.lines", { n: n(Object.keys(view.map.open).length) })}</p>
        <p>{T("n4.survey")}</p>
        {loose.length > 0 && <p>{T("n4.loose", { list: loose.map((l) => l.dong).join(comma), n: n(loose.length), each: loose.map((l) => t("n4.loose.each", { dong: l.dong, d: n(l.drawn_pyeong), l: n(l.ledger_pyeong) })).join(" ") })}</p>}
        <p>{T("n4.shapes", { all: n(all.parcels), gyeol: n(all.gyeolbeon ?? 0), valid: n(all.parcels - (all.gyeolbeon ?? 0)), n: n(drawn), pct: pct((100 * drawn) / all.parcels), vpct: pct((100 * drawn) / (all.parcels - (all.gyeolbeon ?? 0))) })}</p>
        <p>{T("n4.grey", { doubt: n(count("doubt")), placed: n(count("placed")), list: n(count("list")) })}</p>
        <p>{T("n4.guess")}</p>
        <p>{T("n4.blank", { n: n(count("blank")) })}</p>
        <p>{T("n4.fit", { a: n(view.fit.before_out10), b: n(view.fit.after_out10), km: view.fit.lot_ink_km })}</p>
        {view.old_map && <p>{T("n4.old", { year: view.old_map.year, m: n(view.old_map.fit_m) })}</p>}
        <p>{T("n4.only")}</p>
      </section>
      {local.length > 0 && (
        <section>
          <h2>{t("n5.h")}</h2>
          <p className="muted">{t("n5.note")}</p>
          {local.map((f) => <FactText key={f.id} f={f} />)}
        </section>
      )}
      {compared.length > 0 && (
        <section>
          <h2>{t("n6.h")}</h2>
          {compared.map((f) => <Compare key={f.id} f={f} />)}
        </section>
      )}
      {wide.length > 0 && (
        <section className="wide">
          <h2>{t("n7.h", { area: code("area", wide[0].area!) })}</h2>
          {wide.map((f) => <FactText key={f.id} f={f} />)}
        </section>
      )}
    </main>
  );
}

/** The title without its Korean reading in brackets. */
const cite = (f: Fact) => `『${f.source_title.replace(/ \(.*/, "")}』 ${f.source_year}, ${f.pages}`;

function FactText({ f }: { f: Fact }) {
  const { t, code } = useLang(), note = `factnote:${f.id}`;
  return <p>{code("fact", f.id)}{!f.area && note in WORDS && <> {t(note as Word)}</>}<small className="cite">{cite(f)}</small></p>;
}

function Compare({ f }: { f: Fact }) {
  const { t, code } = useLang(), { report: r, ledger_1912: l } = f.compare!;
  const rows = [[t("n6.report", { what: code("asof", f.id) }), r], [t("n6.book"), l.with_yiwangjik], [t("n6.book.yi"), l.without_yiwangjik]] as const;
  return (
    <>
      <table className="groups"><thead><tr><th scope="col">{t("n6.what")}</th><th scope="col">{t("col.lots")}</th><th scope="col">{t("col.pyeong")}</th></tr></thead>
        <tbody>{rows.map(([label, c]) => <tr key={label}><th scope="row">{label}</th><td>{n(c.parcels)}</td><td>{n(c.area_pyeong)}</td></tr>)}</tbody></table>
      <p className="after">{t("n6.after")}<small className="cite">{cite(f)}</small></p>
    </>
  );
}
