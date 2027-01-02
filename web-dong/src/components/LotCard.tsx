import { GROUP_OF_CLASS, inkOn } from "@/lib/derive";
import { useLang } from "@/lib/lang";
import { LOST, MIXED, lotColor, type Picked } from "@/lib/lots";
import { guessStyle } from "./LotLayer";
import type { Parcel } from "@/lib/parcels";
import { useOhmLot } from "@/lib/ohm";
import { OhmLotLine } from "./Ohm";
import CompareButton from "./CompareButton";
import { n } from "@/lib/say";
import type { Dong } from "@/lib/types";
import Report from "./Report";
import { RecordFold } from "./Records";
import { notesForClass } from "@/lib/records";
import { errataFor } from "@/lib/errata";

const p1 = (v: number) => Math.abs(v).toFixed(1);

/** The same card for everyone; it keeps its place when empty. A lot that is not confirmed says so first. */
export default function LotCard({ picked, at, dong, listed, onOpen, onLot }: { picked: Picked | null; /** The dong of the card. */ at: Dong | null; dong: string; /** Lots of the dong that are in the list only. */ listed: number; onOpen: (p: Parcel) => void; onLot: (jibun: string | null) => void }) {
  const { ko, t, T, code, dongLot, book, jimokBoth, comma, dot } = useLang(), read = (s: string) => book(s) || t("unread");
  const here = useOhmLot(picked && "lot" in picked ? picked.lot.row.id : null);
  if (!picked) return <section className="lotCard" aria-label={t("card.label")}><p>{t("card.empty")}</p></section>;
  const shut = <button className="shut" onClick={() => onLot(null)} aria-label={t("card.close")}>✕</button>;
  if ("blank" in picked) return (
    <section className="lotCard" aria-label={t("card.blank.label")}>
      <header><b>{t("blank")}</b><span className="open" hidden />{shut}</header>
      <p>{t("card.blank")}{listed > 0 && t("card.blank.list", { dong, n: n(listed) })}</p>
      {at && <Report form={() => ({
        title: t("report.title", { what: `${dong} ${t("blank")}` }),
        target: [[t("report.kind"), t("report.kind.blank")], [t("col.dong"), dong], [t("report.dongid"), at.eid]],
        current: [[t("report.stage"), t("blank")], [t("report.address"), window.location.href]],
        source: [t("report.ledger.dong", { book: at.book_mngno })],
      })} />}
    </section>
  );
  const row = "lot" in picked ? picked.lot.row : "doubt" in picked ? picked.doubt.row : picked.lost.row, group = GROUP_OF_CLASS[row.cls];
  const credits = at ? errataFor(at.eid, row.id) : [];
  const sheets = "lot" in picked ? picked.lot.sheets : "doubt" in picked ? picked.doubt.sheets : [...new Set(picked.lost.places.flatMap((p) => p.sheets))];
  const lost = "lost" in picked ? picked.lost : null, doubt = "doubt" in picked ? picked.doubt : null, maybe = lost && (LOST[lost.why].maybe || lost.places.length > 1);
  const cells = lost?.places.filter((p) => p.area !== null) ?? [], joined = cells.find((p) => p.rows.length > 1 || p.numbers.length > 1);
  const cutOut = [...new Set(cells.flatMap((p) => p.cut))];
  const mates = doubt ? doubt.mates : joined ? joined.rows.filter((r) => r.id !== row.id) : [], whole = doubt && mates.length ? [row, ...mates] : null, sizes = doubt ? [doubt.area] : cells.map((c) => c.area!);
  return (
    <section className="lotCard" aria-label={t("card.label")}>
      {doubt && <><p className="state">{t("card.doubt")}</p><p>{T("card.by", { by: code("by", doubt.by), why: code("bywhy", doubt.by) })}{doubt.trust && t("card.trust", { v: code("trust", doubt.trust) })}</p></>}
      {lost && <p className="state">{lost.places.length ? t("card.placed", { what: maybe ? t("card.places", { n: n(lost.places.length) }) : t(joined ? "card.joined" : cells.length ? "card.cell" : lost.places.some((p) => p.on) ? "near" : "card.spot") }) : t("stage.listlong")}</p>}
      <header>
        {!doubt && !lost && <i className="sw mk" style={{ background: lotColor(group), color: inkOn(group) }}>{code("mark", group)}</i>}{doubt && <i className="sw mk guess" style={guessStyle(doubt.group)}>{doubt.group === MIXED ? "" : code("mark", doubt.group)}</i>}<b>{dong} {t("n.no", { n: book(row.jibun) })}{doubt && ` ${t("stage:doubt")}`}{maybe && t("cand")}</b>
        <CompareButton />
        <button className="open" onClick={() => onOpen(row)}>{t("card.open", { n: row.page })}</button>{shut}
      </header>
      {doubt && doubt.why.length + doubt.on.length + Number(doubt.outside) > 0 && <p>{t("card.why.doubt", { list: [...doubt.why.map((w) => code("doubt", w)), ...(doubt.on.length ? [t("card.cut.doubt", { list: doubt.on.map(dongLot).join(comma) })] : []), ...(doubt.outside ? [t("card.outside")] : [])].join(t("card.why.join")) })}</p>}
      {lost && <p>{t("card.why", { list: code("why", lost.why) })}{joined && t(joined.unread ? "card.same.unread" : "card.same", { list: (joined.numbers.length ? joined.numbers : joined.rows.map((r) => r.jibun)).join(dot), n: n(joined.unread) })}{lost.places.some((p) => p.on) && t("card.on", { list: [...new Set(lost.places.flatMap((p) => p.on || []))].map(dongLot).join(comma) })}{cutOut.length > 0 && t("card.cut", { list: cutOut.map(dongLot).join(comma) })}{!lost.places.length && t("card.nowhere")}</p>}
      {mates.length > 0 && <p className="also">{t("card.mates")} {mates.map((r) => <button key={r.id} onClick={() => onLot(r.jibun)}>{t("n.no", { n: book(r.jibun) })} {book(r.name)}</button>)}</p>}
      {(doubt || lost) && <p>{t("card.row")}</p>}
      <dl>
        <div><dt>{t(doubt || lost ? "card.name" : "card.name.long")}</dt><dd>{read(row.name)}{ko && row.sound !== row.name && <small> {row.sound}</small>}</dd></div>
        <div><dt>{t("card.group")}</dt><dd>{code("class", row.cls)}{row.shared && t("card.shared")}</dd></div>
        <div><dt>{t("col.jimok")}</dt><dd>{jimokBoth(row.jimok) || t("unread")}</dd></div>
        <div><dt>{t(doubt || lost ? "card.area.book" : "card.area")}</dt><dd>{row.area === null ? t("unread") : t("n.pyeong", { n: n(row.area) })}</dd></div>
        {sizes.length > 0 && <div><dt>{t(joined || whole ? "card.area.cell" : "card.area.map")}</dt><dd>{sizes.map((a) => t("n.pyeong", { n: n(Math.round(a * 10) / 10) }) + (whole ? whole.every((r) => r.area !== null) ? t("card.pair", { list: whole.map((r) => book(r.jibun)).join(dot), sum: n(whole.reduce((s, r) => s + r.area!, 0)) }) : "" : !joined && row.area ? t(a >= row.area ? "card.wider" : "card.narrower", { d: p1(100 * (a / row.area - 1)) }) : "")).join(comma)}</dd></div>}
        {sheets.length > 0 && <div className="sheets"><dt>{t("card.sheets")}</dt><dd>{sheets.join(", ")}</dd></div>}
        {row.marks.length > 0 && <div><dt>{t("card.flags")}</dt><dd>{row.marks.map((m) => code("flag", m)).join(comma)}</dd></div>}
      </dl>
      {here && <OhmLotLine list={here} />}
      {credits.map((e) => (
        <p key={`${e.id}-${e.issue ?? e.by}`} className="lotCredit">
          {T("card.credit", {
            who: <a href={`https://github.com/${e.by}`} target="_blank" rel="noreferrer">@{e.by}</a>,
            ref: e.url ? <a href={e.url} target="_blank" rel="noreferrer">{e.issue ? `GitHub #${e.issue}` : "GitHub"}</a> : (e.issue ? `GitHub #${e.issue}` : "GitHub"),
          })}
        </p>
      ))}
      <p>{t(doubt || lost ? "card.unsure" : "card.sure")}</p>
      <RecordFold key={row.id} notes={notesForClass(row.cls)} />
      {at && <Report form={() => ({
        title: t("report.title", { what: `${dong} ${t("n.no", { n: book(row.jibun) })}` }),
        target: [[t("report.kind"), t("report.kind.lot")], [t("report.id"), `${at.eid}-${row.id}`], [t("col.dong"), dong], [t("report.dongid"), at.eid], [t("col.jibun"), book(row.jibun)]],
        current: [
          [t("report.stage"), t(`stage:${doubt ? "doubt" : lost ? (lost.places.length ? "placed" : "list") : "sure"}`)],
          [t("card.group"), code("class", row.cls)], [t("card.name"), read(row.name)], [t("col.jimok"), jimokBoth(row.jimok) || t("unread")],
          [t("card.area.book"), row.area === null ? t("unread") : t("n.pyeong", { n: n(row.area) })], [t("table.address"), book(row.address) || t("empty")],
          [t("report.address"), window.location.href],
        ],
        source: [t("report.ledger", { book: at.book_mngno, page: row.page }), ...(sheets.length ? [`${t("report.sheets")}: ${sheets.join(", ")}`] : [])],
      })} />}
    </section>
  );
}
