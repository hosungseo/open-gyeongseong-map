"use client";

import { useState } from "react";
import { useLang } from "@/lib/lang";
import { n } from "@/lib/say";
import { useV12 } from "@/lib/v12";

/** Lazy-loaded 133-Year Stories (5) & 6 Landmarks / RELJIBN Genealogy dialog. */
export function Stories133Dialog({
  initialTab = "stories",
  initialLandmarkId,
  onClose,
  onJump,
}: {
  initialTab?: "stories" | "landmarks";
  initialLandmarkId?: string;
  onClose: () => void;
  onJump: (eid: string, jibun?: string | null) => void;
}) {
  const { lang, t } = useLang();
  const { data, error } = useV12(true);
  const [tab, setTab] = useState<"stories" | "landmarks">(initialTab);
  const [storyId, setStoryId] = useState("s1");
  const [landmarkId, setLandmarkId] = useState(initialLandmarkId ?? "deoksugung_jeongdong");

  const story = data?.stories.stories.find((s) => s.id === storyId) ?? data?.stories.stories[0];
  const landmark = data?.vworld.landmarks_6.find((l) => l.id === landmarkId) ?? data?.vworld.landmarks_6[0];

  return (
    <dialog
      ref={(el) => { if (el && !el.open) el.showModal(); }}
      className="reportBox v12Box"
      aria-label={t("v12.stories.title")}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <header>
        <h2>{t("v12.stories.title")}</h2>
        <button type="button" onClick={onClose} aria-label={t("close")}>✕</button>
      </header>
      <div className="tourTabs" role="tablist" aria-label={t("v12.stories.title")}>
        <button type="button" role="tab" aria-selected={tab === "stories"} onClick={() => setTab("stories")}>
          {t("v12.btn.stories")}
        </button>
        <button type="button" role="tab" aria-selected={tab === "landmarks"} onClick={() => setTab("landmarks")}>
          {t("v12.btn.landmarks")}
        </button>
      </div>

      {error && <p className="state">{t("v12.error")}</p>}
      {!data && !error && <p className="state">{t("v12.loading")}</p>}

      {data && tab === "stories" && story && (
        <div className="v12Pane">
          <div className="v12Disclosure">
            {data.stories.disclosure[lang].map((line) => <span key={line}>{line}</span>)}
          </div>
          <div className="v12StoryTabs" role="tablist" aria-label={t("v12.btn.stories")}>
            {data.stories.stories.map((s, idx) => (
              <button key={s.id} type="button" role="tab" aria-selected={s.id === story.id} onClick={() => setStoryId(s.id)}>
                {idx + 1}. {s.title[lang].split(/\s*[—–]\s*/)[0]}
                {s.pub_grade !== "tier1" && <span className="v12MiniBadge">{t("v12.tier2.badge")}</span>}
              </button>
            ))}
          </div>
          <div className="tourDetail">
            <h3>
              {story.title[lang]}{" "}
              <span className={`v12Tag ${story.pub_grade === "tier1" ? "ok" : "warn"}`}>
                {t(story.pub_grade === "tier1" ? "v12.tier1.badge" : "v12.tier2.badge")}
              </span>
            </h3>
            {story.pub_grade !== "tier1" && <p className="muted v12Note">{t("v12.tier2.note")}</p>}
            <ol className="tourStops">
              {story.steps.map((step) => {
                const targetEid = step.d?.[0] ?? null;
                return (
                  <li key={`${story.id}-${step.n}`}>
                    <button
                      type="button"
                      className="tourStopBtn"
                      disabled={!targetEid}
                      onClick={() => {
                        if (!targetEid) return;
                        onClose();
                        onJump(targetEid);
                      }}
                    >
                      <span className="tourNo">{step.n}</span>
                      <span className="tourStopMain">
                        <strong>{step.era}</strong>
                        <span className="tourComment">{step[lang]}</span>
                      </span>
                      {targetEid && <span className="tourGo" aria-hidden="true">{t("tours.go")}</span>}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}

      {data && tab === "landmarks" && landmark && (
        <div className="v12Pane">
          <div className="v12StoryTabs" role="tablist" aria-label={t("v12.btn.landmarks")}>
            {data.vworld.landmarks_6.map((lm) => (
              <button key={lm.id} type="button" role="tab" aria-selected={lm.id === landmark.id} onClick={() => setLandmarkId(lm.id)}>
                {lm.label.split(" (")[0]} ({n(lm.count)})
              </button>
            ))}
          </div>
          <div className="v12LandmarkHead">
            <div>
              <h3>{landmark.label}</h3>
              <p className="muted v12Meta">
                1912: {landmark.base12.map(([jb, jm, ar, ow]) => `${jb} (${jm}, ${t("n.pyeong", { n: n(ar) })}, ${ow})`).join(" · ")}
              </p>
            </div>
            <button type="button" className="v12ChipBtn" onClick={() => { onClose(); onJump(landmark.eid); }}>
              {t("v12.openDong")} →
            </button>
          </div>
          <div className="tableWrap v12TableWrap">
            <table className="groups">
              <thead>
                <tr>
                  <th scope="col">{t("col.jibun")}</th>
                  <th scope="col">{t("v12.lm.move")}</th>
                  <th scope="col">{t("v12.lm.erase")}</th>
                  <th scope="col">{t("col.jimok")}</th>
                  <th scope="col">m²</th>
                </tr>
              </thead>
              <tbody>
                {landmark.ev.map((ev, i) => (
                  <tr key={`${ev[0]}-${ev[1]}-${i}`}>
                    <th scope="row">{ev[0]}</th>
                    <td>{ev[1] || "—"}</td>
                    <td>{ev[2] || t("v12.lm.active")}</td>
                    <td>{ev[3] || "—"}</td>
                    <td>{ev[4] !== null ? n(ev[4]) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3>{t("v12.genealogy.title")}</h3>
          <p className="muted v12Meta">
            {t("v12.genealogy.audit", {
              bjd: n(data.vworld.genealogy_highlights.audit.bjdongs),
              m: n(data.vworld.genealogy_highlights.audit.matched),
              all: n(data.vworld.genealogy_highlights.audit.tested),
              pct: data.vworld.genealogy_highlights.audit.rate_pct.toFixed(2),
            })}
          </p>
          <div className="v12TwoCol">
            <div className="tableWrap v12TableWrap">
              <table className="groups">
                <thead><tr><th scope="col">{t("v12.genealogy.split")}</th><th scope="col">{t("v12.genealogy.desc")}</th><th scope="col">{t("v12.lm.move")}</th></tr></thead>
                <tbody>
                  {data.vworld.genealogy_highlights.top_split.slice(0, 5).map((r) => (
                    <tr key={`${r[1]}-${r[2]}`}>
                      <th scope="row">{r[0]} {r[2]}</th>
                      <td><b>{n(r[4])}</b></td>
                      <td>{r[3] ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="tableWrap v12TableWrap">
              <table className="groups">
                <thead><tr><th scope="col">{t("v12.genealogy.merge")}</th><th scope="col">{t("v12.genealogy.anc")}</th><th scope="col">{t("v12.lm.move")}</th></tr></thead>
                <tbody>
                  {data.vworld.genealogy_highlights.top_merge.slice(0, 5).map((r) => (
                    <tr key={`${r[1]}-${r[2]}`}>
                      <th scope="row">{r[0]} {r[2]}</th>
                      <td><b>{n(r[4])}</b></td>
                      <td>{r[3] ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <h3>{t("v12.gangnam.title")}</h3>
          <p className="muted v12Meta">{t("v12.gangnam.note")}</p>
          <div className="tableWrap v12TableWrap">
            <table className="groups">
              <thead><tr><th scope="col">{t("col.dong")}</th><th scope="col">{t("v12.gangnam.peak")}</th><th scope="col">{t("v12.gangnam.count")}</th></tr></thead>
              <tbody>
                {Object.entries(data.vworld.gangnam_agg_peaks.dongs).map(([name, row]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    <td>{row[3] ? row[3][0] : "—"}</td>
                    <td><b>{row[3] ? n(row[3][1]) : n(row[2])}</b></td>
                  </tr>
                ))}
                <tr>
                  <th scope="row">{t("v12.galhyeon")}</th>
                  <td>{data.vworld.gangnam_agg_peaks.galhyeon_peak_62[0]}</td>
                  <td><b>{n(data.vworld.gangnam_agg_peaks.galhyeon_peak_62[1])}</b></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="muted v12Foot">{t("v12.src.vworld")}</p>
        </div>
      )}
    </dialog>
  );
}
