"use client";

import { useRef, useState } from "react";
import { REPO_URL } from "@/lib/config";
import { useLang } from "@/lib/lang";
import { formText, issueUrl, type ReportForm } from "@/lib/report";

/** 「report an error / add a record」 on a lot, a dong or a building. `form` is asked for only when the button is pressed. */
export default function Report({ form }: { form: () => ReportForm }) {
  const { t } = useLang();
  const [made, setMade] = useState<ReportForm | null>(null), [copied, setCopied] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const text = made ? formText(made, { target: t("report.target"), current: t("report.current"), source: t("report.source"), say: t("report.say"), proof: t("report.proof") }) : "";
  const copy = async () => {
    try { await navigator.clipboard.writeText(area.current!.value); setCopied(true); }
    catch { area.current!.select(); setCopied(document.execCommand("copy")); }
  };
  return (
    <>
      <button className="report" onClick={() => { setMade(form()); setCopied(false); }}>{t("report.button")}</button>
      {made && (
        <dialog ref={(d) => { if (d && !d.open) d.showModal(); }} className="reportBox" aria-label={t("report.button")} onClose={() => setMade(null)}>
          <header><h2>{t("report.button")}</h2><button onClick={() => setMade(null)} aria-label={t("report.close")}>✕</button></header>
          <p>{t("report.how")}</p>
          <p className="muted">{t(REPO_URL ? "report.open.note" : "report.norepo")}</p>
          <textarea ref={area} defaultValue={text} rows={18} aria-label={t("report.form")} />
          <div className="reportActs">
            {REPO_URL && <a href={issueUrl(REPO_URL, made)} target="_blank" rel="noreferrer">{t("report.issue")}</a>}
            <button onClick={copy}>{t("report.copy")}</button>
            <span role="status">{copied ? t("report.copied") : ""}</span>
          </div>
        </dialog>
      )}
    </>
  );
}
