import { makeGetHandler, runLookup } from "./_core.mjs";

export default makeGetHandler((q) => runLookup({ lat: q.lat, lng: q.lng, radius: q.radius }));
