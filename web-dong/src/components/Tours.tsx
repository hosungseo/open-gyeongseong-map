"use client";

import { useState } from "react";
import raw from "@/lib/tours.json";
import { useLang } from "@/lib/lang";
import { n } from "@/lib/say";

export type TourStop = {
  order: number;
  eid: string;
  jibun: string;
  title: { ko: string; ja: string; en: string };
  area: number | null;
  status: string;
  commentary: { ko: string[]; ja: string[]; en: string[] };
};

export type Tour = {
  id: string;
  order: number;
  slug: string;
  theme: { ko: string; ja: string; en: string };
  summary: { ko: string; ja: string; en: string };
  stops: TourStop[];
};

export const TOURS: Tour[] = (raw as { tours: Tour[] }).tours;

export function findTour(tourId: string): Tour | null {
  return TOURS.find((t) => t.id === tourId) ?? null;
}

/** Walking-tour picker dialog: 5 curated courses x 5 stops with 2-line commentary. */
export function ToursDialog({
  initialTourId,
  onClose,
  onStop,
}: {
  initialTourId?: string;
  onClose: () => void;
  onStop: (tourId: string, stopIndex: number, stop: TourStop) => void;
}) {
  const { lang, t } = useLang();
  const [selectedId, setSelectedId] = useState(initialTourId ?? TOURS[0].id);
  const tour = TOURS.find((x) => x.id === selectedId) ?? TOURS[0];

  return (
    <dialog
      ref={(d) => { if (d && !d.open) d.showModal(); }}
      className="reportBox toursBox"
      aria-label={t("tours.title")}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <header>
        <h2>{t("tours.title")}</h2>
        <button type="button" onClick={onClose} aria-label={t("tours.close")}>✕</button>
      </header>
      <p className="muted toursSub">{t("tours.sub")}</p>
      <div className="tourTabs" role="tablist" aria-label={t("tours.title")}>
        {TOURS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === tour.id}
            onClick={() => setSelectedId(item.id)}
          >
            {item.order}. {item.theme[lang].split(/\s*[—–]\s*/)[0]}
          </button>
        ))}
      </div>
      <div className="tourDetail">
        <h3>{tour.theme[lang]}</h3>
        <p className="tourSummary">{tour.summary[lang]}</p>
        <ol className="tourStops">
          {tour.stops.map((stop, idx) => (
            <li key={`${stop.eid}-${stop.jibun}`}>
              <button
                type="button"
                className="tourStopBtn"
                onClick={() => {
                  onClose();
                  onStop(tour.id, idx, stop);
                }}
              >
                <span className="tourNo">{stop.order}</span>
                <span className="tourStopMain">
                  <strong>{stop.title[lang]}</strong>
                  <span className="tourMeta">
                    {stop.area !== null && t("n.pyeong", { n: n(stop.area) })}
                    {" · "}
                    {t(stop.status === "sure" ? "tours.sure" : "tours.doubt")}
                  </span>
                  <span className="tourComment">
                    {stop.commentary[lang][0]}
                    <br />
                    {stop.commentary[lang][1]}
                  </span>
                </span>
                <span className="tourGo" aria-hidden="true">{t("tours.go")}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </dialog>
  );
}

/** Compact non-obstructive bar shown inside the side panel while following a tour stop. */
export function TourBar({
  tour,
  stopIndex,
  onPick,
  onAll,
  onClose,
}: {
  tour: Tour;
  stopIndex: number;
  onPick: (idx: number, stop: TourStop) => void;
  onAll: () => void;
  onClose: () => void;
}) {
  const { lang, t } = useLang();
  const stop = tour.stops[stopIndex];
  if (!stop) return null;
  const hasPrev = stopIndex > 0;
  const hasNext = stopIndex < tour.stops.length - 1;
  return (
    <section className="tourBar" aria-label={tour.theme[lang]}>
      <header>
        <span className="tourBarTag">{tour.theme[lang].split(/\s*[—–]\s*/)[0]} · {t("tours.stop.of", { n: stop.order, all: tour.stops.length })}</span>
        <button type="button" onClick={onClose} aria-label={t("tours.closebar")}>✕</button>
      </header>
      <b>{stop.title[lang]}</b>
      <p>{stop.commentary[lang][0]}</p>
      <p>{stop.commentary[lang][1]}</p>
      <div className="tourBarActs">
        <button type="button" disabled={!hasPrev} onClick={() => onPick(stopIndex - 1, tour.stops[stopIndex - 1])}>{t("tours.prev")}</button>
        <button type="button" disabled={!hasNext} onClick={() => onPick(stopIndex + 1, tour.stops[stopIndex + 1])}>{t("tours.next")}</button>
        <button type="button" onClick={onAll}>{t("tours.all")}</button>
      </div>
    </section>
  );
}
