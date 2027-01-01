/** A correction or a new record for one thing on the screen: the text of the form and the address of a new issue. */
export type Line = [label: string, value: string];
export type ReportForm = { title: string; target: Line[]; current: Line[]; source: string[] };

export const formLines = (list: Line[]) => list.map(([k, v]) => `- ${k}: ${v}`).join("\n");

export function formText(f: ReportForm, heads: { target: string; current: string; source: string; say: string; proof: string }) {
  return [f.title, "", `## ${heads.target}`, formLines(f.target), "", `## ${heads.current}`, formLines(f.current), "", `## ${heads.source}`, f.source.map((s) => `- ${s}`).join("\n"), "", `## ${heads.say}`, "", "", `## ${heads.proof}`, "", ""].join("\n");
}

/** The fields are the ids of .github/ISSUE_TEMPLATE/data-error.yml. */
export function issueUrl(repo: string, f: ReportForm) {
  const q = new URLSearchParams({ template: "data-error.yml", title: f.title, target: formLines(f.target), current: formLines(f.current), source: f.source.map((s) => `- ${s}`).join("\n") });
  return `${repo.replace(/\/+$/, "")}/issues/new?${q}`;
}
