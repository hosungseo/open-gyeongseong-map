import { makeGetHandler, runDong } from "./_core.mjs";

export default makeGetHandler((q) => runDong({ id: q.id, name: q.name }));
