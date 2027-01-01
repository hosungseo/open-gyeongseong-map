import { useLang } from "@/lib/lang";
import { n } from "@/lib/say";

export default function Pager({ page, last, onPage }: { page: number; last: number; onPage: (p: number) => void }) {
  const { t } = useLang(), near = [...new Set([0, page - 1, page, page + 1, last].filter((p) => p >= 0 && p <= last))];
  return (
    <nav aria-label={t("table.pages")}>
      <button disabled={page === 0} onClick={() => onPage(page - 1)}>{t("table.prev")}</button>
      {near.map((p, i) => <span key={p}>{i > 0 && p - near[i - 1] > 1 && "… "}<button aria-current={p === page ? "page" : undefined} onClick={() => onPage(p)}>{n(p + 1)}</button></span>)}
      <button disabled={page === last} onClick={() => onPage(page + 1)}>{t("table.next")}</button>
    </nav>
  );
}
