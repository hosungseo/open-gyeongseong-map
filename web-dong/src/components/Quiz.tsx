"use client";

import { useEffect, useMemo, useState } from "react";
import { GROUP_OF_CLASS, groupOf } from "@/lib/derive";
import { useLang } from "@/lib/lang";
import { useLots } from "@/lib/lotStore";
import { pathOf, unpackLots } from "@/lib/lots";
import type { Parcel } from "@/lib/parcels";
import { makeRound, ROUND, type Question, type QuizFile } from "@/lib/quiz";
import { n } from "@/lib/say";
import type { View } from "@/lib/types";
import { Cadastre, Tiles } from "./Compare";
import Report from "./Report";

/** One answered question: what was chosen and whether the hint was used. */
type Play = { questions: Question[]; at: number; answers: (string | null)[]; hints: boolean[] };
// a round survives a visit to the map and back
let kept: Play | null = null, pool: QuizFile | null = null;

/** Pixel width a map pane is drawn at, near enough to size lines and numbers. */
const PANE = 420;

export default function Quiz({ view, rows, onOpen, onMap }: { view: View; rows: Parcel[]; onOpen: (p: Parcel) => void; onMap: (eid: string, lot: string) => void }) {
  const { t, T, code, dong, book, jimokBoth, lang } = useLang();
  const [file, setFile] = useState<QuizFile | null>(pool), [failed, setFailed] = useState(false);
  const [play, setPlay] = useState<Play | null>(kept);
  useEffect(() => { kept = play; }, [play]);
  useEffect(() => {
    if (!file) fetch("/data/quiz.json").then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((f: QuizFile) => { pool = f; setFile(f); }).catch(() => setFailed(true));
  }, [file]);

  const start = () => file && setPlay({ questions: makeRound(file), at: 0, answers: [], hints: [] });

  if (failed) return <main className="quiz"><p className="state">{t("quiz.failed")}</p></main>;
  if (!play || !file) return (
    <main className="quiz">
      <section className="quizStart">
        <h2>{t("quiz.title")}</h2>
        <p>{T("quiz.intro")}</p>
        <p className="muted">{t("quiz.intro.note")}</p>
        <button className="quizMain" onClick={start} disabled={!file}>{t(file ? "quiz.start" : "quiz.loading")}</button>
      </section>
    </main>
  );
  if (play.at >= play.questions.length) return <Result play={play} view={view} rows={rows} onAgain={start} />;

  const q = play.questions[play.at], row = rows[q.row], at = view.dongs.find((d) => d.eid === q.eid)!;
  const chosen = play.answers[play.at] ?? null, hint = play.hints[play.at] ?? false, done = chosen !== null;
  const modern = (i: string) => file!.names[Number(i)][lang === "ko" ? 0 : lang === "ja" ? 1 : 2];
  const label = (o: string) => (q.kind === "where" ? modern(o) : code("group", o));
  const set = <T,>(list: T[], v: T) => { const a = [...list]; a[play.at] = v; return a; };
  const name = dong(at.dong), jimok = jimokBoth(row.jimok) || t("unread");
  return (
    <main className="quiz play">
      <QuizMaps key={play.at} view={view} rows={rows} q={q} both={done || (q.kind === "where" && hint)} />
      <aside className="quizSide">
        <p className="muted">{t("quiz.count", { n: play.at + 1, all: ROUND })}</p>
        <h2>{T(q.kind === "where" ? "quiz.q.where" : "quiz.q.owner")}</h2>
        <div className="quizOptions" role="group" aria-label={t("quiz.choices")}>
          {q.options.map((o) => (
            <button key={o} disabled={done} aria-pressed={chosen === o} className={done ? (o === q.answer ? "right" : o === chosen ? "wrong" : undefined) : undefined}
              onClick={() => setPlay({ ...play, answers: set(play.answers, o) })}>
              {q.kind === "owner" && <i className="sw" style={{ background: groupOf(o).color }} />}{label(o)}
            </button>
          ))}
        </div>
        {!done && !hint && <button className="quizSub" onClick={() => setPlay({ ...play, hints: set(play.hints, true) })}>{t("quiz.hint")}</button>}
        {!done && hint && <p className="quizHint">{q.kind === "where"
          ? T("quiz.hint.where", { bu: code("bu", at.bu), jimok })
          : t("quiz.hint.owner", { bu: code("bu", at.bu), jimok, a: n(row.area!) })}</p>}
        {done && (
          <div className="quizReveal" role="status">
            <p className="verdict">{chosen === q.answer ? t("quiz.right") : T("quiz.wrong", { a: label(q.answer) })}</p>
            <h3>{t("quiz.lot", { dong: name, no: book(row.jibun) })}</h3>
            <dl>
              <div><dt>{t("quiz.class")}</dt><dd>{code("class", row.cls)}</dd></div>
              <div><dt>{t("col.jimok")}</dt><dd>{jimok}</dd></div>
              <div><dt>{t("card.area.book")}</dt><dd>{row.area === null ? t("unread") : t("n.pyeong", { n: n(row.area) })}</dd></div>
              {q.kind === "where" && <div><dt>{t("quiz.now")}</dt><dd>{t("quiz.now.value", { dong: modern(q.answer) })}</dd></div>}
            </dl>
            <p className="muted">{t("quiz.src.ledger", { book: at.book_mngno, page: row.page })}</p>
            <p className="muted">{t("quiz.src.now")}</p>
            <div className="quizActs">
              <button onClick={() => onOpen(row)}>{t("quiz.ledger")}</button>
              <button onClick={() => onMap(at.eid, row.jibun)}>{t("quiz.tomap")}</button>
              <Report form={() => ({
                title: t("report.title", { what: `${name} ${t("n.no", { n: book(row.jibun) })}` }),
                target: [[t("report.kind"), t("report.kind.lot")], [t("report.id"), `${at.eid}-${row.id}`], [t("col.dong"), name], [t("report.dongid"), at.eid], [t("col.jibun"), book(row.jibun)]],
                current: [[t("card.group"), code("class", row.cls)], [t("col.jimok"), jimok], [t("card.area.book"), row.area === null ? t("unread") : t("n.pyeong", { n: n(row.area) })], [t("report.address"), window.location.href]],
                source: [t("report.ledger", { book: at.book_mngno, page: row.page })],
              })} />
            </div>
            <button className="quizMain" onClick={() => setPlay({ ...play, at: play.at + 1 })}>{t(play.at + 1 < ROUND ? "quiz.next" : "quiz.finish")}</button>
          </div>
        )}
      </aside>
    </main>
  );
}

/** The lot held up in red: on today's map without names for "where", on the 1912 lines for "owner"; both once answered. */
function QuizMaps({ view, rows, q, both }: { view: View; rows: Parcel[]; q: Question; both: boolean }) {
  const { t } = useLang(), file = useLots(q.eid);
  const rings = useMemo(() => (file ? unpackLots(file, rows, GROUP_OF_CLASS).lots.find((l) => l.row.id === q.row)?.rings ?? null : null), [file, rows, q.row]);
  if (!rings) return <div className="quizMaps"><p className="state">{t("quiz.loading")}</p></div>;
  const xs = rings.flatMap((r) => r.filter((_, i) => i % 2 === 0)), ys = rings.flatMap((r) => r.filter((_, i) => i % 2 === 1));
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  // today's map needs streets around the lot to be readable, the 1912 lines a few neighbours
  const w = q.kind === "where" ? Math.max(700, span * 4) : Math.max(220, span * 2.4);
  const eras = q.kind === "where" ? (both ? (["y12", "now"] as const) : (["now"] as const)) : both ? (["y12", "now"] as const) : (["y12"] as const);
  const box = [cx - w / 2, cy - w / 2, cx + w / 2, cy + w / 2];
  // a pane is not square: draw well past the box, so no bare band shows above, below or beside it
  const around = [cx - w * 1.5, cy - w * 1.5, cx + w * 1.5, cy + w * 1.5];
  return (
    <div className="quizMaps">
      {eras.map((era) => (
        <figure key={era} data-era={era}>
          <svg viewBox={`${box[0]} ${box[1]} ${w} ${w}`} role="img" aria-label={t(era === "y12" ? "quiz.pane.then" : "quiz.pane.now")}>
            {era === "y12" ? <Cadastre view={view} rows={rows} box={around} mpp={w / PANE} /> : <Tiles era="now" box={around} />}
            <path d={pathOf(rings)} className="cmpHalo" /><path d={pathOf(rings)} className="cmpPick" />
          </svg>
          <figcaption>{t(era === "y12" ? "quiz.pane.then" : "quiz.pane.now")}</figcaption>
        </figure>
      ))}
    </div>
  );
}

/** The shape of a lot that was asked about, framed by whether it was answered rightly. */
function Thumb({ view, rows, q, right }: { view: View; rows: Parcel[]; q: Question; right: boolean }) {
  const file = useLots(q.eid);
  const rings = useMemo(() => (file ? unpackLots(file, rows, GROUP_OF_CLASS).lots.find((l) => l.row.id === q.row)?.rings ?? null : null), [file, rows, q.row]);
  const xs = rings?.flatMap((r) => r.filter((_, i) => i % 2 === 0)) ?? [0, 1], ys = rings?.flatMap((r) => r.filter((_, i) => i % 2 === 1)) ?? [0, 1];
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 1.25;
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  return (
    <li className={right ? "right" : "wrong"}>
      <svg viewBox={`${cx - span / 2} ${cy - span / 2} ${span} ${span}`} aria-hidden>{rings && <path d={pathOf(rings)} />}</svg>
      <span>{right ? "○" : "×"} {useName(view, q.eid)}</span>
    </li>
  );
}
function useName(view: View, eid: string) {
  const { dong } = useLang();
  return dong(view.dongs.find((d) => d.eid === eid)!.dong);
}

function Result({ play, view, rows, onAgain }: { play: Play; view: View; rows: Parcel[]; onAgain: () => void }) {
  const { t, T, lang } = useLang();
  const right = play.questions.filter((q, i) => play.answers[i] === q.answer).length, hints = play.hints.filter(Boolean).length;
  const marks = play.questions.map((q, i) => (play.answers[i] === q.answer ? "⭕" : "❌")).join("");
  const link = `${window.location.origin}${window.location.pathname}${lang === "ko" ? "" : `?lang=${lang}`}#page=quiz`;
  const text = [t("quiz.share.head"), t("quiz.share.score", { n: right, all: ROUND, h: hints }), marks, link].join("\n");
  const [said, setSaid] = useState<"" | "quiz.copied" | "quiz.copy.failed">("");
  const copy = async () => { try { await navigator.clipboard.writeText(text); setSaid("quiz.copied"); } catch { setSaid("quiz.copy.failed"); } };
  return (
    <main className="quiz">
      <section className="quizStart quizEnd">
        <h2>{t("quiz.title")}</h2>
        <p className="quizScore"><b>{right}</b> / {ROUND}</p>
        <ul className="quizThumbs">{play.questions.map((q, i) => <Thumb key={i} view={view} rows={rows} q={q} right={play.answers[i] === q.answer} />)}</ul>
        <p>{T("quiz.result", { all: ROUND, n: right, h: hints })}</p>
        <pre>{text}</pre>
        <div className="quizActs">
          <button onClick={copy}>{t("quiz.copy")}</button>
          {"share" in navigator && <button onClick={() => navigator.share({ text }).catch(() => {})}>{t("quiz.share")}</button>}
          <span role="status">{said && t(said)}</span>
        </div>
        <button className="quizMain" onClick={onAgain}>{t("quiz.again")}</button>
      </section>
    </main>
  );
}
