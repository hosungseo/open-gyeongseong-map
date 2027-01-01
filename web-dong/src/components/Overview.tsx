import Num from "./Num";
import { inkOn, GROUPS, UNKNOWN, BIG } from "@/lib/derive";
import type { Summary } from "@/lib/derive";
import { useLang } from "@/lib/lang";

/** Shown before a dong is picked: the same groups measured three ways. */
export default function Overview({ sum, dropBig }: { sum: Summary; dropBig: boolean }) {
  const { t, T, code, dong } = useLang();
  return (
    <div className="panel">
      <h2>{t("over.title")}</h2>
      <p className="muted">{dropBig ? t("over.sub.without", { big: dong(BIG) }) : t("over.sub")}</p>
      <table className="three">
        <thead><tr><th scope="col">{t("col.group")}</th><th scope="col">{t("col.area")}</th><th scope="col">{t("col.lotcount")}</th><th scope="col">{t("over.leads")}</th></tr></thead>
        <tbody>
          {GROUPS.map((g) => (
            <tr key={g.key}>
              <th scope="row"><i className={g.key === UNKNOWN ? "sw mk dots" : "sw mk"} style={{ background: g.color, color: inkOn(g.key) }}>{g.key === UNKNOWN ? "" : code("mark", g.key)}</i>{code("group", g.key)}</th>
              <td><Num v={sum.groups[g.key].area_pct} as="pct" /></td>
              <td><Num v={sum.groups[g.key].parcel_pct} as="pct" /></td>
              <td>{g.key === UNKNOWN ? "—" : T("n.dongs", { n: <Num v={sum.leads[g.key]} /> })}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="read">
        <li>{T("over.state")}</li>
        <li>{T("over.people")}</li>
        <li>{T("over.yi", { yi: T("yi.what") })}</li>
        <li>{T("over.roads")}</li>
      </ul>
    </div>
  );
}
