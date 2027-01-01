import { ringsOfPath } from "./lookup.mjs";
import type { View } from "./types";

/** Areas offered ready-made: the neighbourhoods of the ledger that make them up. */
export const PRESETS: { id: "jongno" | "bonjeong" | "bukchon" | "jeong" | "yongsan"; dongs: string[] }[] = [
  { id: "jongno", dongs: ["종로1정목", "종로2정목", "종로3정목", "종로4정목", "종로5정목", "종로6정목"] },
  { id: "bonjeong", dongs: ["본정1정목", "본정2정목", "본정3정목", "본정4정목", "본정5정목"] },
  { id: "bukchon", dongs: ["가회동", "제동", "계동", "원동", "화동", "안국동", "소격동", "송현동"] },
  { id: "jeong", dongs: ["정동"] },
  { id: "yongsan", dongs: ["한강통"] },
];
export const areaOfDongs = (view: View, names: string[]) => {
  const dongs = view.dongs.filter((d) => names.includes(d.dong)).map((d) => d.eid);
  return { type: "polygon" as const, rings: view.map.shapes.filter((s) => dongs.includes(s.eid)).flatMap((s) => ringsOfPath(s.path)), dongs };
};
/** What the viewpoints of the 3D map look at. */
export const CAMERA_DONGS = {
  jongno: ["종로1정목", "종로2정목", "종로3정목", "종로4정목", "본정1정목", "본정2정목", "본정3정목", "본정4정목", "남대문통1정목", "남대문통4정목"],
  yongsan: ["한강통", "이촌동", "청엽정1정목", "원정1정목"],
};

// the central blocks whose labels are placed before the others in the 3D view
export const FIRST = ["종로1정목", "본정1정목", "본정2정목", "종로2정목"];
