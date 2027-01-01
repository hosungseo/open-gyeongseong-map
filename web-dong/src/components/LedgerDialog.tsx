"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/lang";
import Report from "./Report";
import { n } from "@/lib/say";
import { strip, type Parcel, type ParcelFile } from "@/lib/parcels";

/** The published copy carries reduced scans as plain files; on this PC the originals are read through /api/scan. */
const PUBLISHED = process.env.NEXT_PUBLIC_PUBLISH === "1";

/** The ledger scan with one row outlined, beside the values the AI read from it. */
export default function LedgerDialog({ start, rows, file, dongNames, books, eids, onClose }: {
  start: Parcel; rows: Parcel[]; file: ParcelFile; dongNames: string[]; books: string[]; /** Neighbourhood ids, for the report form. */ eids: string[]; onClose: () => void;
}) {
  const { ko, t, T, code, dong, book, jimokBoth, comma } = useLang();
  const ref = useRef<HTMLDialogElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [id, setId] = useState(start.id);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => { ref.current?.showModal(); listRef.current?.querySelector<HTMLElement>("[aria-current=true]")?.focus(); }, []);
  const row = rows[id], same = rows.filter((r) => r.pageAt === row.pageAt), [scan, page, W, H, frame] = file.pages[row.pageAt];
  const src = PUBLISHED ? `/scans/${scan}` : `/api/scan?f=${encodeURIComponent(scan)}`, s = strip(row, frame);
  const pts = s.points?.map(([x, y]) => [x * W, y * H]);
  const xs = pts?.map((p) => p[0]), ys = pts?.map((p) => p[1]);
  const w = xs ? Math.max(...xs) - Math.min(...xs) : 0;
  const zoom = xs && ys ? [Math.min(...xs) - w * 0.7, Math.min(...ys) - 20, w * 2.4, Math.max(...ys) - Math.min(...ys) + 40] : null;
  const step = (k: number) => {
    const next = rows[id + k];
    if (!next || next.dongAt !== row.dongAt) return;
    setId(next.id);
    requestAnimationFrame(() => listRef.current?.querySelector<HTMLElement>("[aria-current=true]")?.focus());
  };
  const outline = pts && <polygon points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="#c2185b" strokeWidth={14} />;
  const read = (s: string) => book(s) || t("unread");
  return (
    <dialog ref={ref} className="ledger" aria-labelledby="ledger-title" onClose={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); step(1); } if (e.key === "ArrowUp") { e.preventDefault(); step(-1); } }}>
      <header>
        <h2 id="ledger-title">{t("scan.title", { dong: dong(dongNames[row.dongAt]), no: book(row.jibun) })}</h2>
        <p className="muted">{t("scan.note")}</p>
        <button onClick={() => ref.current?.close()}>{t("close")}</button>
      </header>
      <div className="ledgerBody">
        <ul ref={listRef} aria-label={t("scan.rows")}>
          {same.map((r) => (
            <li key={r.id}><button aria-current={r.id === id} onClick={() => setId(r.id)}><b>{read(r.jibun)}</b><span>{read(r.name)}</span></button></li>
          ))}
        </ul>
        <figure className="whole">
          {failed === src ? <p className="state">{t("scan.failed")}</p> : (
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("scan.whole", { n: page, no: book(row.jibun) })}>
              <image key={src} href={src} width={W} height={H} onError={() => setFailed(src)} />{outline}
            </svg>
          )}
          <figcaption>{t(row.left ? "scan.left" : "scan.right", { book: books[row.dongAt], dong: dong(dongNames[row.dongAt]), n: page, col: row.col })}
            {s.unsure && T("scan.unsure")}<br />{t(PUBLISHED ? "scan.credit.small" : "scan.credit")}</figcaption>
        </figure>
        {zoom && failed !== src && (
          <figure className="strip">
            <svg viewBox={zoom.join(" ")} role="img" aria-label={t("scan.strip.aria")}><image key={src} href={src} width={W} height={H} />{outline}</svg>
            <figcaption>{t("scan.strip")}</figcaption>
          </figure>
        )}
        <dl>
          <dt>{t("col.jibun")}</dt><dd>{read(row.jibun)}</dd>
          <dt>{t("col.jimok")}</dt><dd>{jimokBoth(row.jimok) || t("unread")}</dd>
          <dt>{t("card.area")}</dt><dd>{row.area === null ? t("unread") : t("n.pyeong", { n: n(row.area) })}</dd>
          <dt>{t("scan.address")}</dt><dd>{book(row.address) || t("empty")}</dd>
          <dt>{t("card.name")}</dt><dd>{read(row.name)}</dd>
          {ko && <><dt>{t("scan.sound")}</dt><dd>{row.sound}</dd></>}
          <dt>{t("scan.group")}</dt><dd>{code("class", row.cls)}</dd>
          <dt>{t("tab.shared")}</dt><dd>{t(row.shared ? "yes" : "no")}</dd>
          <dt>{t("card.flags")}</dt><dd>{row.marks.map((m) => code("flag", m)).join(comma) || t("none")}</dd>
          <dt className="wide">
            <Report key={row.id} form={() => ({
              title: t("report.title", { what: `${dong(dongNames[row.dongAt])} ${t("n.no", { n: book(row.jibun) })}` }),
              target: [[t("report.kind"), t("report.kind.lot")], [t("report.id"), `${eids[row.dongAt]}-${row.id}`], [t("col.dong"), dong(dongNames[row.dongAt])], [t("col.jibun"), book(row.jibun)]],
              current: [[t("card.name"), read(row.name)], [t("col.jimok"), jimokBoth(row.jimok) || t("unread")], [t("card.area"), row.area === null ? t("unread") : t("n.pyeong", { n: n(row.area) })], [t("scan.address"), book(row.address) || t("empty")], [t("report.address"), window.location.href]],
              source: [t("report.ledger", { book: books[row.dongAt], page: row.page })],
            })} />
          </dt>
        </dl>
      </div>
    </dialog>
  );
}
