import raw from "./errata.json";

export type ErrataItem = {
  id: string;
  eid: string;
  row: number;
  dong: string;
  jibun: string;
  field: string;
  prev: string;
  next: string;
  by: string;
  issue: number | null;
  url: string;
};

export const ERRATA: ErrataItem[] = raw as ErrataItem[];

const BY_ID = new Map<string, ErrataItem[]>();
for (const item of ERRATA) {
  const list = BY_ID.get(item.id);
  if (list) list.push(item);
  else BY_ID.set(item.id, [item]);
}

export function errataFor(eid: string, row: number): ErrataItem[] {
  return BY_ID.get(`${eid}-${row}`) ?? [];
}

export type Contributor = {
  by: string;
  profile: string;
  items: ErrataItem[];
};

export function listContributors(): Contributor[] {
  const map = new Map<string, ErrataItem[]>();
  for (const item of ERRATA) {
    const list = map.get(item.by);
    if (list) list.push(item);
    else map.set(item.by, [item]);
  }
  return [...map.entries()]
    .map(([by, items]) => ({ by, profile: `https://github.com/${by}`, items }))
    .sort((a, b) => b.items.length - a.items.length || a.by.localeCompare(b.by));
}
