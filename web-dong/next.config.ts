// A static site. Ledger page images, if you have them, are read from public/scans/.
export default { output: "export", env: { NEXT_PUBLIC_PUBLISH: "1" }, turbopack: { root: import.meta.dirname }, devIndicators: false };
