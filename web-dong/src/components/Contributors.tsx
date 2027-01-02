"use client";

import { REPO_URL } from "@/lib/config";
import { ERRATA, listContributors } from "@/lib/errata";
import { useLang } from "@/lib/lang";
import { n } from "@/lib/say";

/** Shared list of contributors and lot-level changes generated from errata.csv. No external avatar fetches. */
export function ContributorsList({ onLot }: { onLot?: (eid: string, jibun: string) => void }) {
  const { t, dong, book } = useLang();
  const people = listContributors();
  const read = (s: string) => book(s) || t("unread");

  if (!ERRATA.length) return <p className="muted">{t("contrib.empty")}</p>;

  return (
    <div className="contribBody">
      <p className="contribSummary">{t("contrib.summary", { people: n(people.length), n: n(ERRATA.length) })}</p>
      <p className="contribInvite">{t("contrib.invite")}</p>

      <h3>{t("contrib.people")}</h3>
      <ul className="contribPeople">
        {people.map((p) => (
          <li key={p.by}>
            <a href={p.profile} target="_blank" rel="noreferrer">@{p.by}</a>
            <span className="contribBadge">{t("contrib.count", { n: n(p.items.length) })}</span>
          </li>
        ))}
      </ul>

      <h3>{t("contrib.changes")}</h3>
      <div className="contribTableWrap">
        <table className="contribTable">
          <thead>
            <tr>
              <th scope="col">{t("contrib.col.lot")}</th>
              <th scope="col">{t("contrib.col.change")}</th>
              <th scope="col">{t("contrib.col.by")}</th>
            </tr>
          </thead>
          <tbody>
            {ERRATA.map((e) => (
              <tr key={`${e.id}-${e.issue ?? e.by}`}>
                <td>
                  {onLot ? (
                    <button type="button" className="contribLotBtn" onClick={() => onLot(e.eid, e.jibun)} aria-label={`${dong(e.dong)} ${t("n.no", { n: book(e.jibun) })} · ${t("contrib.jump")}`}>
                      {dong(e.dong)} {t("n.no", { n: book(e.jibun) })}
                    </button>
                  ) : (
                    <span>{dong(e.dong)} {t("n.no", { n: book(e.jibun) })}</span>
                  )}
                </td>
                <td className="contribDiff">
                  <span className="contribPrev">{read(e.prev)}</span>
                  <span aria-hidden="true"> → </span>
                  <strong className="contribNext">{read(e.next)}</strong>
                </td>
                <td className="contribBy">
                  <a href={`https://github.com/${e.by}`} target="_blank" rel="noreferrer">@{e.by}</a>
                  {e.url && (
                    <>
                      {" "}
                      <a href={e.url} target="_blank" rel="noreferrer">
                        {e.issue ? `(GitHub #${e.issue})` : "(GitHub)"}
                      </a>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="muted contribSrc">
        {t("contrib.src")}
        {REPO_URL && (
          <>
            {" · "}
            <a href={`${REPO_URL}/blob/main/errata.csv`} target="_blank" rel="noreferrer">errata.csv</a>
          </>
        )}
      </p>
    </div>
  );
}

export function ContributorsDialog({ onClose, onLot }: { onClose: () => void; onLot: (eid: string, jibun: string) => void }) {
  const { t } = useLang();
  return (
    <dialog
      ref={(d) => { if (d && !d.open) d.showModal(); }}
      className="reportBox contribBox"
      aria-label={t("contrib.title")}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <header>
        <h2>{t("contrib.title")}</h2>
        <button type="button" onClick={onClose} aria-label={t("contrib.close")}>✕</button>
      </header>
      <ContributorsList onLot={(eid, jibun) => { onClose(); onLot(eid, jibun); }} />
    </dialog>
  );
}
