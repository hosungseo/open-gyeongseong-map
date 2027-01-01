"use client";

import { type ReactNode, useState } from "react";
import { useLang } from "@/lib/lang";
import { bookOf, FACILITIES, kindOf, type Note, pageOf, SURVEY_1927, textOf } from "@/lib/records";
import { n } from "@/lib/say";

/** The book, year and page image a sentence comes from. */
function Cite({ book, koma }: { book: string; koma: number }) {
  const { t } = useLang(), [title, , year, pid] = bookOf(book);
  return <a className="srcCite" href={pageOf(pid, koma)} target="_blank" rel="noreferrer">{t("src.cite", { title, year: String(year), koma })}</a>;
}

/** Each sentence with its own source. */
export function NoteList({ notes }: { notes: Note[] }) {
  const { lang } = useLang();
  return <ul className="records">{notes.map((x) => <li key={x.id}>{textOf(x, lang)} <Cite book={x.book} koma={x.koma} /></li>)}</ul>;
}

/** Closed until asked for, so the figures of the ledger stay first. */
function Fold({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className={className}>
      <button className="fold" aria-expanded={open} onClick={() => setOpen(!open)}>{label} {open ? "▲" : "▼"}</button>
      {open && children}
    </section>
  );
}

export function RecordFold({ notes }: { notes: Note[] }) {
  const { t } = useLang();
  if (!notes.length) return null;
  return (
    <Fold className="recordBox" label={t("records.notes", { n: notes.length })}>
      <p className="muted">{t("records.ai")}</p>
      <NoteList notes={notes} />
    </Fold>
  );
}

export function FacilityFold({ eid }: { eid: string }) {
  const { t, lang } = useLang(), list = FACILITIES[eid];
  if (!list) return null;
  return (
    <Fold className="recordBox" label={t("records.facilities", { n: n(list.length) })}>
      <p className="muted">{t("records.facilities.note")}</p>
      <ul className="records">
        {list.map(([kind, name, address, koma]) => <li key={name + address}>{kindOf(kind, lang)}: <span lang="ja">{name}</span>（<span lang="ja">{address}</span>） <Cite book={SURVEY_1927} koma={koma} /></li>)}
      </ul>
    </Fold>
  );
}
