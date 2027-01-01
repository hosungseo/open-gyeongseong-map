import { memo } from "react";
import type { CSSProperties } from "react";
import { GROUPS, UNKNOWN } from "@/lib/derive";
import { useLang } from "@/lib/lang";
import { MIXED, guessFill, guessInk, lotColor, pathOf, placeName, type DongLots, type Doubt, type Place } from "@/lib/lots";

/** The hatching of estimated places, one per owner group. The map keeps its step in screen pixels (tiles of 10 units, see guessStep). */
export const GuessPatterns = () => [...GROUPS.map((g) => g.key as string), MIXED].map((key) => (
  <pattern key={key} id={guessFill(key).slice(5, -1)} className="guessTile" width={10} height={10} patternUnits="userSpaceOnUse">
    <rect width={10} height={10} fill={guessInk(key).ground} /><rect width={3.4} height={10} fill={guessInk(key).line} />
  </pattern>
));
/** The same hatching for a small sample outside the map. */
export const guessStyle = (key: string) => ({ "--line": guessInk(key).line, "--ground": guessInk(key).ground }) as CSSProperties;

/** All lots of one dong: a path per owner group, one for the lines, and one for each kind of grey. Clicks are worked out by the map. */
export const LotFills = memo(function LotFills({ eid, d, grey, here, small }: { eid: string; d: DongLots; grey: boolean; here: boolean; /** The lots are small on screen: thinner dashes. */ small: boolean }) {
  return (
    <g className="lots" data-lots={eid}>
      {grey && <><path d={d.paths.blank} className={here ? "lotBlank here" : "lotBlank"} fillRule="evenodd" /><path d={d.paths.cell} className="lotUnsure" fillRule="evenodd" />{d.guesses.map((g) => <path key={g.key} d={g.path} fill={guessFill(g.key)} fillRule="evenodd" />)}</>}
      {d.fills.map((f) => <path key={f.key} d={f.path} fill={f.key === UNKNOWN ? "url(#dotted)" : lotColor(f.key)} fillRule="evenodd" />)}
      <path d={d.lines} className="lotLines" />
      {grey && d.paths.doubt && <><path d={d.paths.doubt} className="guessHalo" /><path d={d.paths.doubt} className={small ? "lotDoubt small" : "lotDoubt"} /></>}
    </g>
  );
});

/** Lot numbers, with the letter of the owner group when there is room, so colour is not the only sign. Grey ones carry no letter; estimated ones always say so, by the word or by a question mark. */
export const LotNames = memo(function LotNames({ d, k, grey }: { d: DongLots; k: number; grey: boolean }) {
  const { t, code, dot } = useLang(), cand = t("cand"), word = t("stage:doubt"), nameOf = (p: Place) => placeName(p, cand, dot);
  const fits = (r: number, text: string) => r >= 6.5 && r * 1.8 > text.length * 6.2;
  const wide = (s: string) => [...s].reduce((a, c) => a + (c > "\u2e80" ? 11 : 6.2), 0);
  const guessLines = (l: Doubt): string[] => {
    const r = l.r * k, room = r * 1.8, no = [l.row, ...l.mates].map((x) => x.jibun).join(dot), mark = l.group === MIXED ? [] : [code("mark", l.group)];
    if (r > 14 && wide(`${no} ${word}`) < room) return [`${no} ${word}`, ...mark];
    if (r > 14 && wide(no) < room && wide(word) < room) return [no, word, ...(r > 22 ? mark : [])];
    if (fits(r, no)) return [`${no}?`];
    const many = `${t("n.lots", { n: l.mates.length + 1 })}?`;
    return l.mates.length && r >= 6.5 && wide(many) < room ? [many] : [];
  };
  const said = new Set<string>(); // the lots of one outline are named once
  return (
    <g className="lots">
      {grey && d.places.filter((p) => !p.rings.length).map((p) => (
        <g key={p.key}><circle cx={p.cx} cy={p.cy} r="3em" className={p.on ? "lotSpot near" : "lotSpot"} />{k > 1.9 && !p.on && <text x={p.cx} y={p.cy} dy="1.35em" fontSize="10.5em" className="label lotName grey">{nameOf(p)}</text>}</g>
      ))}
      {grey && d.doubts.map((l) => {
        const at = `${l.cx} ${l.cy}`, lines = l.mates.length && said.has(at) ? [] : guessLines(l); said.add(at);
        return lines.length > 0 && (
          <text key={l.row.id} x={l.cx} y={l.cy} fontSize="11em" className="label lotName guess">
            {lines.map((s, i) => <tspan key={i} x={l.cx} dy={i ? "1.24em" : `${0.36 - 0.62 * (lines.length - 1)}em`} className={i ? "mark" : undefined}>{s}</tspan>)}
          </text>
        );
      })}
      {grey && d.places.filter((p) => p.rings.length).map((p) => ({ ...p, id: p.key, label: nameOf(p) })).map((l) => {
        const text = fits(l.r * k, l.label) ? l.label : l.label.endsWith(cand) && fits(l.r * k, l.label.slice(0, -cand.length)) ? l.label.slice(0, -cand.length) : null;
        return text && <text key={l.id} x={l.cx} y={l.cy} dy="0.36em" fontSize="11em" className="label lotName grey">{text}</text>;
      })}
      {d.lots.map((l) => {
        const r = l.r * k;
        if (!fits(r, l.row.jibun)) return null;
        const two = r > 14;
        return (
          <text key={l.row.id} x={l.cx} y={l.cy} fontSize="11em" className="label lotName">
            <tspan x={l.cx} dy={two ? "-0.1em" : "0.36em"}>{l.row.jibun}</tspan>
            {two && <tspan x={l.cx} dy="1.1em" className="mark">{code("mark", l.group)}</tspan>}
          </text>
        );
      })}
      {grey && k > 1.9 && d.places.filter((p) => p.on).map((p) => <text key={p.key} x={p.cx} y={p.cy} dy="-0.8em" fontSize="11em" className="label lotName near">{`${nameOf(p)} ${t("near")}`}</text>)}
    </g>
  );
});
export const LotRing = ({ rings }: { rings: number[][] }) => <><path d={pathOf(rings)} className="pickHalo" /><path d={pathOf(rings)} className="pick" /></>;
