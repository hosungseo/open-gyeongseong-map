"use client";

import { useMemo, useState } from "react";
import { useLang } from "@/lib/lang";
import type { Parcel } from "@/lib/parcels";
import { n } from "@/lib/say";
import { dongsOf, findName, KINDS, type Kind } from "@/lib/who";

/** The box for an owner's name. It answers with how many lots there are, never with names to choose from. */
export default function NameSearch({ rows, variants, who, onPick, onWake }: { rows: Parcel[] | null; variants: Record<string, string>; who: string; onPick: (name: string, kind: Kind) => void; onWake: () => void }) {
  const { t, T } = useLang();
  const [q, setQ] = useState(who), [open, setOpen] = useState(false), [at, setAt] = useState(0);
  const found = useMemo(() => (open && rows && q.trim() ? findName(rows, q, variants) : null), [open, rows, q, variants]);
  const kinds = found ? KINDS.filter((k) => found[k].length) : [];
  const choose = (k: Kind) => { onPick(q.trim(), k); setOpen(false); };
  return (
    <div className="whoBox">
      <label className="field"><b>{t("who.box")}</b>
        <input role="combobox" aria-label={t("who.label")} aria-expanded={open && kinds.length > 0} aria-controls="who-hits" aria-activedescendant={open && kinds[at] ? `who-${kinds[at]}` : undefined} placeholder={t("who.hint")} value={q}
          onFocus={onWake} onBlur={() => setOpen(false)}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setAt(0); }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "ArrowDown") { e.preventDefault(); setAt((i) => Math.min(i + 1, kinds.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(i - 1, 0)); }
            if (e.key === "Enter") { if (open && kinds[at]) choose(kinds[at]); else setOpen(true); }
            if (e.key === "Escape") { setQ(who); setOpen(false); }
          }} />
      </label>
      {open && q.trim() && (
        <ul id="who-hits" role="listbox">
          {kinds.map((k, i) => <li key={k} id={`who-${k}`} role="option" aria-selected={i === at} onMouseDown={(e) => { e.preventDefault(); choose(k); }}>{T(`who.${k}`, { n: n(found![k].length), d: n(dongsOf(found![k])) })}</li>)}
          {!kinds.length && <li className="none">{t(found ? "who.none" : "state.rows")}</li>}
        </ul>
      )}
    </div>
  );
}
