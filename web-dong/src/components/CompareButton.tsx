"use client";

import { useLang } from "@/lib/lang";

/** Opens the four-time comparison of whatever the address has picked: the lot, else the dong. */
export default function CompareButton() {
  const { t } = useLang();
  return <button className="cmpOpen" onClick={() => { const q = new URLSearchParams(window.location.hash.slice(1)); q.set("cmp", "1"); window.location.hash = q.toString(); }}>{t("cmp.button")}</button>;
}
