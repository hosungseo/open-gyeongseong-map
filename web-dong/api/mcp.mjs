import { API_META, ApiError, handleMcpRpc, readJsonBody, sendJson, setCors } from "./_core.mjs";

export default async function handler(req, res) {
  setCors(res, "POST, OPTIONS");
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    sendJson(res, 405, {
      jsonrpc: "2.0",
      id: null,
      error: { code: -32600, message: "Method not allowed. Use POST with JSON-RPC 2.0." },
      meta: API_META,
    });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    if (err instanceof ApiError) {
      sendJson(res, err.status, { jsonrpc: "2.0", id: null, error: { code: -32600, message: err.message } });
      return;
    }
    sendJson(res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
    return;
  }

  if (Array.isArray(body)) {
    if (!body.length) {
      sendJson(res, 400, { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } });
      return;
    }
    const results = [];
    for (const item of body) {
      const r = await handleMcpRpc(item);
      if (r.body !== null) results.push(r.body);
    }
    if (!results.length) {
      res.statusCode = 202;
      res.end();
      return;
    }
    sendJson(res, 200, results);
    return;
  }

  const out = await handleMcpRpc(body);
  if (out.body === null) {
    res.statusCode = out.status;
    res.end();
    return;
  }
  sendJson(res, out.status, out.body);
}
