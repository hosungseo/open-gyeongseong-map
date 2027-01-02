"use client";

import { LazyMotion, MotionConfig, domMax } from "motion/react";
import { type CSSProperties, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BIG, inkOn, GROUPS, ROYAL, UNKNOWN, ranking, summarize } from "@/lib/derive";
import { LangProvider, useLang } from "@/lib/lang";
import { romanize } from "@/lib/romanize";
import { modernNames, modernOf } from "@/lib/modern";
import { n, say } from "@/lib/say";
import type { Lang } from "@/lib/words";
import { findDongs, unpack, type Parcel, type ParcelFile, type Query } from "@/lib/parcels";
import type { Dong, View } from "@/lib/types";
import { findName, KINDS, type Kind, type PlaceFile } from "@/lib/who";
import DongList from "./DongList";
import DongMap from "./DongMap";
import DongPanel from "./DongPanel";
import NamePanel from "./NamePanel";
import NameSearch from "./NameSearch";
import Term from "./Term";
import Ink from "./Ink";
import Compare from "./Compare";
import Num from "./Num";
import { cssTimes } from "@/lib/motion";
import FindPage from "./FindPage";
import LedgerDialog from "./LedgerDialog";
import Notes from "./Notes";
import AreaPanel from "./AreaPanel";
import type { Area, Draw, Tool } from "./DongMap";
import Quiz from "./Quiz";
import Overview from "./Overview";
import { ContributorsDialog } from "./Contributors";
import { findTour, TourBar, ToursDialog } from "./Tours";
import { ChronicleStrip, type ChronicleTab } from "./Chronicle";
import { StackBar } from "./StackBar";
import { ERAS, type EraId } from "@/lib/v14";

// the 3D map and its library are fetched only when that page is opened
const Map3D = lazy(() => import("./Map3D"));
const ChronicleDialog = lazy(() => import("./Chronicle").then((m) => ({ default: m.ChronicleDialog })));
const Stories133Dialog = lazy(() => import("./Stories133").then((m) => ({ default: m.Stories133Dialog })));
const EraView = lazy(() => import("./EraView"));

const PAGES = ["map", "3d", "find", "list", "quiz", "notes"] as const;
type Page = (typeof PAGES)[number];
/** Each language by its own name, whichever is on. */
const LANGS: [Lang, string][] = [["ko", "한국어"], ["ja", "日本語"], ["en", "English"]];
export type Mode = "lead" | string;

function readHash() {
  const q = new URLSearchParams(window.location.hash.slice(1));
  return { page: (q.get("page") as Page) || "map", dong: q.get("dong"), lot: q.get("dong") ? q.get("lot") : null, mode: q.get("mode") || "lead", drop: q.get("drop") === "1",
    cmp: q.get("cmp") === "1", who: q.get("who") ?? "", kind: KINDS.find((k) => k === q.get("kind")) ?? "same",
    find: { name: q.get("name") ?? "", dong: q.get("at") ?? "", jibun: q.get("no") ?? "" } };
}

/** Puts the language into the address, beside the hash that holds everything else. */
function keepLang(lang: Lang) {
  const u = new URL(window.location.href);
  if (lang === "ko") u.searchParams.delete("lang"); else u.searchParams.set("lang", lang);
  if (u.href !== window.location.href) history.replaceState(null, "", u.pathname + u.search + u.hash);
}

export default function App() {
  const [lang, setLang] = useState<Lang>("ko");
  const [shownLang, setShownLang] = useState(false);
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState(false);
  const [file, setFile] = useState<ParcelFile | null>(null);
  const [query, setQuery] = useState<Query>({ name: "", dong: "", jibun: "" });
  const [page, setPage] = useState<Page>("map");
  const [picked, setPicked] = useState<string | null>(null);
  const [lot, setLot] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("lead");
  const [dropBig, setDropBig] = useState(false);
  const [cmp, setCmp] = useState(false);
  // the name whose lots are shown together on the map
  const [who, setWho] = useState(""), [kind, setKind] = useState<Kind>("same"), [places, setPlaces] = useState<PlaceFile | null>(null);
  const side = useRef<HTMLElement>(null);
  // an area drawn on the map, and the tool drawing it; off until asked for
  const [areaOn, setAreaOn] = useState(false), [tool, setTool] = useState<Tool>("polygon"), [area, setArea] = useState<Area | null>(null), [drawing, setDrawing] = useState(false), [cleared, setCleared] = useState(0);
  const [ledger, setLedger] = useState<Parcel | null>(null);
  const [contrib, setContrib] = useState(false);
  const [toursOpen, setToursOpen] = useState(false);
  const [activeTour, setActiveTour] = useState<{ tourId: string; stopIndex: number } | null>(null);
  const [chronicleTab, setChronicleTab] = useState<ChronicleTab | null>(null);
  const [storiesOpen, setStoriesOpen] = useState<{ tab: "stories" | "landmarks"; landmarkId?: string } | null>(null);
  const [era, setEra] = useState<EraId>("1912");

  // the page is built in Korean; the language of the address is taken over before the first picture (see layout.tsx)
  useLayoutEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const asked = sp.get("lang");
    if (asked === "ja" || asked === "en") setLang(asked);
    const askedEra = sp.get("era") as EraId | null;
    if (askedEra && ERAS.includes(askedEra)) setEra(askedEra);
    setShownLang(true);
  }, []);
  const pickEra = useCallback((next: EraId) => {
    setEra(next);
    const u = new URL(window.location.href);
    if (next === "1912") u.searchParams.delete("era"); else u.searchParams.set("era", next);
    history.replaceState(null, "", u.pathname + u.search + u.hash);
  }, []);
  useLayoutEffect(() => {
    if (!shownLang) return;
    const el = document.documentElement;
    el.lang = lang; el.removeAttribute("data-wait");
    keepLang(lang);
    // going back to an address from before the change keeps the language
    const stay = () => keepLang(lang);
    window.addEventListener("popstate", stay);
    return () => window.removeEventListener("popstate", stay);
  }, [lang, shownLang]);

  useEffect(() => {
    fetch("/data/view.json").then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then(setView).catch(() => setError(true));
    fetch("/data/parcels.json").then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then(setFile).catch(() => setError(true));
    const apply = () => { const h = readHash(); setPage(h.page); setPicked(h.dong); setLot(h.lot); setMode(h.mode); setDropBig(h.drop); setCmp(h.cmp); setWho(h.who); setKind(h.kind); setQuery(h.find); };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  // state lives in the address so back, reload and sharing within this PC keep the place
  const go = useCallback((next: Partial<{ page: Page; dong: string | null; lot: string | null; mode: Mode; drop: boolean; cmp: boolean; who: string; kind: Kind; find: Query }>, quiet = false) => {
    const h = { ...readHash(), ...("dong" in next ? { lot: null, cmp: false } : null), ...next }, q = new URLSearchParams();
    if (h.page !== "map") q.set("page", h.page);
    if (h.dong) q.set("dong", h.dong);
    if (h.dong && h.lot) q.set("lot", h.lot);
    if (h.mode !== "lead") q.set("mode", h.mode);
    if (h.drop) q.set("drop", "1");
    if (h.dong && h.cmp) q.set("cmp", "1");
    if (h.page === "map" && h.who) { q.set("who", h.who); if (h.kind !== "same") q.set("kind", h.kind); }
    if (h.page === "find") for (const [k, v] of [["name", h.find.name], ["at", h.find.dong], ["no", h.find.jibun]]) if (v) q.set(k, v);
    // typing must not fill the browser history
    if (quiet) history.replaceState(null, "", `#${q}`); else window.location.hash = q.toString();
  }, []);

  const shown = useMemo(() => view?.dongs.filter((d) => !dropBig || d.dong !== BIG) ?? [], [view, dropBig]);
  const sum = useMemo(() => (shown.length ? summarize(shown) : null), [shown]);
  const rows = useMemo(() => (file ? unpack(file) : null), [file]);
  const names = useMemo(() => view?.dongs.map((d) => d.dong) ?? [], [view]);
  const hanja = useMemo(() => view?.dongs.map((d) => d.hanja) ?? [], [view]);
  const books = useMemo(() => view?.dongs.map((d) => d.book_mngno) ?? [], [view]);
  const byName = (name: string) => go({ page: "find", find: { name, dong: "", jibun: "" } });
  const dong = view?.dongs.find((d) => d.eid === picked) ?? null;
  const found = useMemo(() => (who && rows && file ? findName(rows, who, file.variants) : null), [who, rows, file]);
  const hits = found && (found[kind].length ? kind : KINDS.find((k) => found[k].length) ?? "same");
  const marked = useMemo(() => (found && hits && places ? { rows: found[hits], places } : null), [found, hits, places]);
  const chosen = useMemo(() => (dong && lot && found && hits ? found[hits].find((r) => r.jibun === lot && view!.dongs[r.dongAt] === dong) ?? null : null), [dong, lot, found, hits, view]);
  const asked = useRef(false);
  const wake = useCallback(() => {
    if (asked.current) return;
    asked.current = true;
    fetch("/data/places.json").then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then(setPlaces).catch(() => { asked.current = false; setError(true); });
  }, []);
  useEffect(() => { if (who) wake(); }, [who, wake]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !ledger && !cmp && (picked || who) && !(e.target instanceof HTMLInputElement) && !document.querySelector("dialog[open]")) go(chosen ? { dong: null } : lot ? { lot: null } : picked ? { dong: null } : { who: "" }); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [ledger, cmp, picked, lot, who, chosen, go]);

  const pickLang = (next: Lang) => {
    if (next === lang || !view) return;
    // a dong name in the search is the same dong in the other language
    const at = view.dongs.find((d) => query.dong !== "" && (d.dong === query.dong || d.hanja === query.dong || romanize(d.dong) === query.dong));
    if (page === "find" && at) { const find = { ...query, dong: next === "ko" ? at.dong : next === "en" ? romanize(at.dong) : at.hanja }; setQuery(find); go({ find }, true); }
    setLang(next);
  };
  const t = (key: Parameters<typeof say>[1]) => say(lang, key);
  const goHome = useCallback(() => {
    setLedger(null);
    setContrib(false);
    setToursOpen(false);
    setActiveTour(null);
    setChronicleTab(null);
    setStoriesOpen(null);
    setAreaOn(false);
    setArea(null);
    setDrawing(false);
    setCmp(false);
    setPage("map");
    setPicked(null);
    setLot(null);
    setWho("");
    setKind("same");
    setMode("lead");
    setDropBig(false);
    setQuery({ name: "", dong: "", jibun: "" });
    const u = new URL(window.location.href);
    u.hash = "";
    history.replaceState(null, "", u.pathname + u.search);
  }, []);
  const draw: Draw | null = areaOn && !picked && !who ? { tool, area, drawing, cleared, onArea: (a) => { setArea(a); if (!a) setCleared((c) => c + 1); }, onTool: (k) => { setTool(k); setArea(null); }, onDrawing: setDrawing } : null;
  // opening a neighbourhood or a name leaves the drawing mode, so closing it returns to the ordinary screen
  useEffect(() => { if (picked || who) { setAreaOn(false); setArea(null); } }, [picked, who]);
  const toggleArea = () => { if (draw) { setAreaOn(false); setArea(null); } else { go({ dong: null, who: "" }); setTimeout(() => setAreaOn(true), 0); } };

  return (
    <LangProvider lang={lang} dongs={view?.dongs}>
      <title>{`${say(lang, "title")} | ${say(lang, "subtitle")}`}</title><meta name="description" content={say(lang, "about")} />
    <LazyMotion features={domMax} strict><MotionConfig reducedMotion="user">
    <div className="app" style={cssTimes as CSSProperties}>
      <header className="top">
        <h1><button type="button" className="brandHome" onClick={goHome} aria-label={t("nav.home.aria")}>{t("title")} <small>{t("subtitle")}</small></button></h1>
        <nav aria-label={t("nav")}>
          <button type="button" className="homeBtn" onClick={goHome} aria-label={t("nav.home.aria")}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 7.2 8 2.5l5.5 4.7" /><path d="M4.2 6.2V13h7.6V6.2" /></svg>
            {t("nav.home")}
          </button>
          {PAGES.map((k) => (
            <button key={k} aria-current={page === k ? "page" : undefined} onClick={() => go({ page: k })}><Ink group="page" on={page === k} />{t(`nav.${k}`)}</button>
          ))}
        </nav>
        <p className="always">
          <span>{t("always.tool")}</span>
          <span>{t("always.ai")}</span>
          <span>{t("always.then")}</span>
        </p>
        <div className="langs" role="group" aria-label={t("lang")}>
          {LANGS.map(([k, name]) => <button key={k} lang={k} aria-pressed={lang === k} onClick={() => pickLang(k)}>{name}</button>)}
        </div>
      </header>

      {error && <p className="state">{t("state.error")}</p>}
      {!view && !error && <p className="state">{t("state.view")}</p>}

      {view && sum && page === "map" && (
        <div
          className="eraBar"
          role="tablist"
          aria-label={t("era.label")}
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            e.preventDefault();
            const i = ERAS.indexOf(era);
            pickEra(ERAS[(i + (e.key === "ArrowRight" ? 1 : ERAS.length - 1)) % ERAS.length]);
          }}
        >
          {ERAS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={era === id}
              data-era={id}
              onClick={() => pickEra(id)}
            >
              {id === "1950" ? t("era.1950") : id}
            </button>
          ))}
        </div>
      )}

      {view && sum && page === "map" && era !== "1912" && (
        <Suspense fallback={<p className="state">{t("v12.loading")}</p>}>
          <EraView
            era={era}
            view={view}
            onOpen1912={(eid) => { pickEra("1912"); go({ page: "map", dong: eid, who: "" }); }}
            onJump1950={() => pickEra("1950")}
          />
        </Suspense>
      )}

      {view && sum && page === "map" && era === "1912" && (
        <main className={dong || who ? "mapPage picked" : "mapPage"}>
          {/* while a dong is open its own figures stand beside the map, and the map takes this room */}
          {!dong && !who && <Headline view={view} sum={sum} dropBig={dropBig} onDrop={(v) => go({ drop: v })} />}
          <DongMap who={who ? marked ?? { rows: [], places: [] } : null} side={side} view={view} sum={sum} picked={picked} mode={mode} dropBig={dropBig} rows={rows} lot={lot} onLot={(dong, lot) => go({ dong, lot })} onPick={(eid) => go({ dong: eid })} onMode={(m) => go({ mode: m })} draw={draw} onDrawStart={toggleArea} onToursOpen={() => setToursOpen(true)} />
          <aside className="side" ref={side} aria-label={t("picked.dong")}>
            <div className="searches">
              <NameSearch key={who} rows={rows} variants={file?.variants ?? {}} who={who} onWake={wake} onPick={(name, kind) => go({ who: name, kind, dong: null })} />
              <DongSearch dongs={view.dongs} variants={file?.variants ?? {}} onPick={(eid) => go({ dong: eid, who: "" })} />
            </div>
            {activeTour && dong && (() => {
              const tr = findTour(activeTour.tourId);
              if (!tr) return null;
              return (
                <TourBar
                  tour={tr}
                  stopIndex={activeTour.stopIndex}
                  onPick={(idx, stop) => { setActiveTour({ tourId: tr.id, stopIndex: idx }); go({ page: "map", dong: stop.eid, lot: stop.jibun, who: "" }); }}
                  onAll={() => setToursOpen(true)}
                  onClose={() => setActiveTour(null)}
                />
              );
            })()}
            {who && (!dong || chosen) ? (rows && found && hits
              ? found[hits].length > 0
                ? <NamePanel key={who} view={view} rows={rows} found={found} kind={hits} places={places} chosen={chosen} onKind={(kind) => go({ kind, dong: null })} onLot={(dong, lot) => go({ dong, lot })} onOpen={setLedger} onClose={() => go({ who: "", dong: null })} />
                : <div className="panel"><p className="fact">{t("who.none")}</p><button className="back" onClick={() => go({ who: "" })}>{t("who.close")}</button></div>
              : <div className="panel"><p className="fact">{t("state.rows")}</p></div>)
            : dong
              ? <DongPanel key={dong.eid} dong={dong} index={view.lots[dong.eid]} lot={lot} onLot={(lot) => go({ lot })} old={view.old_map} loose={view.map.loose.find((l) => l.eid === dong.eid) ?? null} missing={view.missing.find((m) => m.eid === dong.eid) ?? null} onClose={() => go({ dong: null })} rows={rows?.filter((r) => view.dongs[r.dongAt].eid === dong.eid) ?? null} onOpen={setLedger} onName={byName} onBack={who ? () => go({ dong: null }) : undefined} onLandmark={(landmarkId) => setStoriesOpen({ tab: "landmarks", landmarkId })} />
              : draw ? <AreaPanel view={view} file={file} draw={draw} onClose={toggleArea} />
              : <Overview sum={sum} dropBig={dropBig} onContrib={() => setContrib(true)} onTours={() => setToursOpen(true)} />}
          </aside>
          <ChronicleStrip onOpen={(tab) => setChronicleTab(tab)} onStories={(tab) => setStoriesOpen({ tab })} />
        </main>
      )}
      {view && page === "3d" && <Suspense fallback={<p className="state">{t("m3.loading")}</p>}><Map3D view={view} onDong={(eid) => go({ page: "map", dong: eid, who: "" })} /></Suspense>}
      {view && page === "list" && <DongList variants={file?.variants ?? {}} lots={view.lots} dongs={view.dongs} onPick={(eid) => go({ page: "map", dong: eid })} />}
      {view && page === "notes" && <Notes view={view} onLot={(eid, lot) => go({ page: "map", dong: eid, lot, who: "" })} />}
      {view && page === "quiz" && (rows
        ? <Quiz view={view} rows={rows} onOpen={setLedger} onMap={(eid, lot) => go({ page: "map", dong: eid, lot, who: "" })} />
        : <p className="state">{t("state.rows")}</p>)}
      {view && page === "find" && (rows && file
        ? <FindPage rows={rows} file={file} dongNames={names} hanja={hanja} q={query} onQuery={(find) => { setQuery(find); go({ find }, true); }} onOpen={setLedger} onMap={(name, kind) => go({ page: "map", dong: null, who: name, kind })} />
        : <p className="state">{t("state.rows")}</p>)}
      {cmp && view && dong && page === "map" && <Compare view={view} rows={rows} eid={dong.eid} lot={lot} onClose={() => go({ cmp: false })} />}
      {ledger && view && rows && file && <LedgerDialog start={ledger} rows={rows} file={file} dongNames={names} books={books} eids={view.dongs.map((d) => d.eid)} onClose={() => setLedger(null)} />}
      {contrib && <ContributorsDialog onClose={() => setContrib(false)} onLot={(eid, lot) => go({ page: "map", dong: eid, lot, who: "" })} />}
      {toursOpen && (
        <ToursDialog
          initialTourId={activeTour?.tourId}
          onClose={() => setToursOpen(false)}
          onStop={(tourId, stopIndex, stop) => {
            setActiveTour({ tourId, stopIndex });
            go({ page: "map", dong: stop.eid, lot: stop.jibun, who: "" });
          }}
        />
      )}
      {chronicleTab && (
        <Suspense fallback={null}>
          <ChronicleDialog
            initialTab={chronicleTab}
            onClose={() => setChronicleTab(null)}
            onDong={(eid) => go({ page: "map", dong: eid, who: "" })}
          />
        </Suspense>
      )}
      {storiesOpen && (
        <Suspense fallback={null}>
          <Stories133Dialog
            initialTab={storiesOpen.tab}
            initialLandmarkId={storiesOpen.landmarkId}
            onClose={() => setStoriesOpen(null)}
            onJump={(eid, jibun) => go({ page: "map", dong: eid, lot: jibun ?? null, who: "" })}
          />
        </Suspense>
      )}
    </div>
    </MotionConfig></LazyMotion>
    </LangProvider>
  );
}

function Headline({ view, sum, dropBig, onDrop }: { view: View; sum: ReturnType<typeof summarize>; dropBig: boolean; onDrop: (v: boolean) => void }) {
  const { t, T, code, dong, pct0 } = useLang();
  const [first] = ranking(sum.groups);
  const big = view.dongs.find((d) => d.dong === BIG);
  const share = big && first.key === "국유지" && !dropBig ? (100 * big.groups["국유지"].area_pyeong) / sum.groups["국유지"].area_pyeong : null;
  const topKey = Object.entries(sum.leads).sort((a, b) => b[1] - a[1])[0];
  const name = code("group", first.key), top = <Num key={first.key} v={first.area_pct} as="pct0" />;
  return (
    <section className="headline">
      <div className="say">
        <p>{share !== null && big ? T("head.big", { name, pct: top, share: pct0(share), bu: code("bu", big.bu), dong: dong(BIG) }) : T("head.area", { name, pct: top, state: <Num v={sum.groups["국유지"].area_pct} as="pct0" /> })}</p>
        <p>{T("head.count", { name: code("group", topKey[0]), all: <Num v={sum.dongs} />, n: <Num key={topKey[0]} v={topKey[1]} /> })}</p>
        <p className="source">{t("head.source")}</p>
      </div>
      <div className="totalBar">
        <div className="barTitle">
          <span>{T(dropBig ? "head.bar.without" : "head.bar", { big: dong(BIG), d: <Num v={sum.dongs} />, a: <Num v={sum.area_pyeong} />, u: n(sum.area_unread) })}</span>
          <label className="switch"><input type="checkbox" checked={dropBig} onChange={(e) => onDrop(e.target.checked)} /> {t("head.drop", { big: dong(BIG) })}</label>
        </div>
        <StackBar groups={sum.groups} by="area" height={26} />
        <ul className="barKeys">
          {GROUPS.map((g) => (
            <li key={g.key}><i className={g.key === UNKNOWN ? "sw mk dots" : "sw mk"} style={{ background: g.color, color: inkOn(g.key) }}>{g.key === UNKNOWN ? "" : code("mark", g.key)}</i>{g.key === "이왕직" ? <Term text={t("yi.what")}>{code("group", g.key)}</Term> : code("group", g.key)} <b><Num v={sum.groups[g.key].area_pct} as="pct0" /></b>
              {g.key === "조선인" && <em>{t("royal.area", { royal: code("class", ROYAL), n: n(sum.royal.area_pyeong) })}</em>}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function DongSearch({ dongs, variants, onPick }: { dongs: Dong[]; variants: Record<string, string>; onPick: (eid: string) => void }) {
  const { t, code, dong, lang } = useLang();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const found = q.trim() ? findDongs(dongs.map((d) => d.dong), dongs.map((d) => d.hanja), q.trim(), variants) : [];
  const hits = dongs.filter((_, i) => found[i]).slice(0, 8);
  const choose = (d: Dong) => { onPick(d.eid); setQ(""); };
  return (
    <div className="search">
      <label className="field"><b>{t("col.dong")}</b><input role="combobox" aria-label={t("search.label")} aria-expanded={hits.length > 0} aria-controls="dong-hits" aria-activedescendant={hits[at] ? `hit-${hits[at].eid}` : undefined}
        placeholder={t("search.hint")} value={q}
        onChange={(e) => { setQ(e.target.value); setAt(0); }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setAt((i) => Math.min(i + 1, hits.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(i - 1, 0)); }
          if (e.key === "Enter" && hits[at]) choose(hits[at]);
          if (e.key === "Escape") setQ("");
        }} /></label>
      {q.trim() && (
        <ul id="dong-hits" role="listbox">
          {hits.map((d, i) => (
            <li key={d.eid} id={`hit-${d.eid}`} role="option" aria-selected={i === at} onMouseDown={(e) => { e.preventDefault(); choose(d); }}>{dong(d.dong)} <span>{code("bu", d.bu)}{modernOf(d.dong).length > 0 && ` · ${t("dong.today", { names: modernNames(d.dong, lang).slice(0, 2).join(", ") })}`}</span></li>
          ))}
          {!hits.length && <li className="none">{t("search.none", { q: q.trim() })}</li>}
        </ul>
      )}
    </div>
  );
}
