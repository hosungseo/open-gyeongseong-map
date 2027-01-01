"use client";

import { useEffect, useState } from "react";
import type { LotFile } from "./lots";
import { unpackLotFile } from "./lookup.mjs";

// one request per dong, kept for the life of the page
const asked = new Map<string, Promise<LotFile>>(), ready = new Map<string, LotFile>();
export const loaded = (eid: string) => ready.get(eid);
export function loadLots(eid: string): Promise<LotFile> {
  let p = asked.get(eid);
  if (!p) {
    p = fetch(`/data/lots/${eid}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((raw) => { const f = unpackLotFile(raw) as LotFile; ready.set(eid, f); return f; });
    p.catch(() => asked.delete(eid)); // a failed file may be asked for again
    asked.set(eid, p);
  }
  return p;
}
export function useLots(eid: string | null): LotFile | null {
  const [, tick] = useState(0), file = eid ? ready.get(eid) ?? null : null;
  // judged by what this render saw: the map may have brought the file in the meantime
  useEffect(() => { let on = true; if (eid && !file) loadLots(eid).then(() => on && tick((t) => t + 1), () => {}); return () => { on = false; }; }, [eid, file]);
  return file;
}
