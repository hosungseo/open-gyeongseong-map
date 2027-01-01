"use client";

import { GROUPS, UNKNOWN } from "@/lib/derive";
import { useLang } from "@/lib/lang";
import type { GroupCell } from "@/lib/types";

/** One bar split by owner group; the same order everywhere. */
export function StackBar({ groups, by, height }: { groups: Record<string, GroupCell>; by: "area" | "parcel"; height: number }) {
  const { code, pct, comma } = useLang();
  const val = (k: string) => (by === "area" ? groups[k].area_pct : groups[k].parcel_pct) ?? 0;
  const on = GROUPS.filter((g) => val(g.key) > 0);
  return (
    <div className="stack" style={{ height }} role="img" aria-label={on.map((g) => `${code("group", g.key)} ${pct(val(g.key))}`).join(comma)}>
      {on.map((g) => (
        <span key={g.key} title={`${code("group", g.key)} ${pct(val(g.key))}`} className={g.key === UNKNOWN ? "dots" : ""} style={{ flexGrow: val(g.key), background: g.color }}>
          {val(g.key) >= 9 && <b>{code("mark", g.key)}</b>}
        </span>
      ))}
    </div>
  );
}
