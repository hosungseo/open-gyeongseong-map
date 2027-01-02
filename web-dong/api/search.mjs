import { makeGetHandler, runSearch } from "./_core.mjs";

export default makeGetHandler((q) => runSearch({ q: q.q, limit: q.limit, dong: q.dong, jibun: q.jibun }));
