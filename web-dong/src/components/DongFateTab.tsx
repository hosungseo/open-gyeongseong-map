"use client";

import { useLang } from "@/lib/lang";
import { n } from "@/lib/say";
import { dongFate, dongLandmarks, dongNotices, dongPop, useHgis, useV12 } from "@/lib/v12";

const MT_WORDS: Record<number, "v12.mt.0" | "v12.mt.1" | "v12.mt.2"> = {
  0: "v12.mt.0", 1: "v12.mt.1", 2: "v12.mt.2",
};

/** Lazy-loaded Fate & Population tab inside DongPanel (only fetches v12 when opened). */
export default function DongFateTab({
  eid,
  onLandmark,
}: {
  eid: string;
  onLandmark?: (landmarkId: string) => void;
}) {
  const { t } = useLang();
  const { data, error } = useV12(true);
  const { data: hgis } = useHgis(true);

  if (error) return <p className="fact">{t("v12.error")}</p>;
  if (!data) return <p className="fact">{t("v12.loading")}</p>;

  const fate = dongFate(data, eid);
  const pops = dongPop(data, eid);
  const notices = dongNotices(data, eid);
  const landmarks = dongLandmarks(data, eid);
  const adminHist = hgis?.admin_by_eid[eid] ?? [];

  return (
    <div className="v12FateTab">
      {fate ? (
        <>
          <div className="v12FateHead">
            <span className="v12Tag">{t(MT_WORDS[fate[3]] ?? "v12.mt.2")}</span>
            {fate[6] < 30 && <span className="v12Tag warn">{t("v12.smallSample")}</span>}
            {fate[4].length > 0 && <span className="v12Meta">{fate[4].join(" · ")}</span>}
          </div>
          <div className="v12KpiGrid">
            <div className="v12Kpi"><small>{t("v12.kpi.n12")}</small><b>{n(fate[5])}</b></div>
            <div className="v12Kpi"><small>{t("v12.kpi.match")}</small><b>{fate[7].toFixed(1)}%</b><span>{n(fate[6])}</span></div>
            <div className="v12Kpi"><small>{t("v12.kpi.immut")}</small><b>{fate[10].toFixed(1)}%</b><span>{n(fate[9])}</span></div>
            <div className="v12Kpi"><small>{t("v12.kpi.split")}</small><b>{fate[13] !== null ? `${fate[13].toFixed(1)}%` : "—"}</b></div>
            <div className="v12Kpi"><small>{t("v12.kpi.road")}</small><b>{fate[17] !== null ? `${fate[17].toFixed(1)}%` : "—"}</b></div>
          </div>
          <p className="muted v12Note">{t("v12.unmatched.note")}</p>
          {fate[18] !== null && fate[19] !== null && fate[20] !== null ? (
            <div className="v12EraShare">
              <p className="v12SectionLbl">{t("v12.eraShare")}</p>
              <div className="v12Stack">
                <i style={{ width: `${fate[18]}%`, background: "#94a3b8" }} title={`1910-1949: ${fate[18]}%`} />
                <i style={{ width: `${fate[19]}%`, background: "#3b82f6" }} title={`1950-1969: ${fate[19]}%`} />
                <i style={{ width: `${fate[20]}%`, background: "#0f766e" }} title={`1970-2026: ${fate[20]}%`} />
              </div>
              <div className="v12EraKeys">
                <span>1910–1949 <b>{fate[18]}%</b></span>
                <span>1950–1969 <b>{fate[19]}%</b></span>
                <span>1970–2026 <b>{fate[20]}%</b></span>
              </div>
            </div>
          ) : (
            <p className="muted v12Note">{t("v12.eraShare.none")}</p>
          )}
        </>
      ) : (
        <p className="fact">{t("v12.fate.none")}</p>
      )}

      {landmarks.length > 0 && (
        <div className="v12Block">
          <p className="v12SectionLbl">{t("v12.btn.landmarks")}</p>
          <div className="v12Chips">
            {landmarks.map((lm) => (
              <button key={lm.id} type="button" className="v12ChipBtn" onClick={() => onLandmark?.(lm.id)}>
                {lm.label} ({n(lm.count)}) →
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="v12Block">
        <p className="v12SectionLbl">{t("v12.pop.title")}</p>
        {pops.length > 0 ? (
          <div className="tableWrap v12TableWrap">
            <table className="groups">
              <thead>
                <tr>
                  <th scope="col">{t("v12.pop.name")}</th>
                  <th scope="col">1923</th>
                  <th scope="col">1925</th>
                  <th scope="col">{t("v12.pop.dens")}</th>
                  <th scope="col">{t("v12.pop.chg")}</th>
                </tr>
              </thead>
              <tbody>
                {pops.map((r, i) => (
                  <tr key={`${r[1]}-${i}`}>
                    <th scope="row">
                      {r[1]}
                      {r[4] === 1 && <span className="v12Tag warn">{t("v12.pop.shifted")}</span>}
                    </th>
                    <td>{r[14] !== null ? n(r[14]) : "—"}</td>
                    <td><b>{r[8] !== null ? n(r[8]) : "—"}</b></td>
                    <td>{r[9] !== null ? r[9].toFixed(1) : "—"}</td>
                    <td>{r[16] !== null ? `${r[16] > 0 ? "+" : ""}${r[16].toFixed(1)}%` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted v12Note">{t("v12.pop.none")}</p>
        )}
      </div>

      {adminHist.length > 0 && (
        <div className="v12Block">
          <p className="v12SectionLbl">{t("hg.admin.title")}</p>
          <ul className="v12MiniNotices">
            {adminHist.map(([yr, before, after], i) => (
              <li key={`${yr}-${i}`}>
                <span className="v12Date">{yr}</span> {before} → <b>{after}</b>
              </li>
            ))}
          </ul>
          <p className="muted v12Note">{t("hg.admin.src")}</p>
        </div>
      )}

      {notices.length > 0 && (
        <div className="v12Block">
          <p className="v12SectionLbl">{t("v12.dongNotices")} ({n(notices.length)})</p>
          <ul className="v12MiniNotices">
            {notices.map((item) => (
              <li key={item[0]}>
                <span className="v12Date">{item[2]}</span> <b>{item[6]}</b>
                <small> · {item[3]} {item[4]}</small>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="muted v12Foot">{t("v12.src.dong")}</p>
    </div>
  );
}
