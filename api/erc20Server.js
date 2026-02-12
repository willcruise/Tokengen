/* eslint-disable no-console */

const http = require("http");
const { handler: deployHandler } = require("./erc20Deploy");

function sendJson(res, statusCode, obj) {
  const body = JSON.stringify(obj);
  res.statusCode = statusCode;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("content-length", Buffer.byteLength(body));
  res.end(body);
}

const PORT = Number(process.env.PORT || 3001);

const server = http.createServer(async (req, res) => {
  const { method, url } = req;

  // Minimal CORS (helpful if you call from a browser-based frontend)
  res.setHeader("access-control-allow-origin", "*");
  res.setHeader("access-control-allow-headers", "content-type");
  res.setHeader("access-control-allow-methods", "GET,POST,OPTIONS");
  if (method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (method === "GET" && url === "/health") {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (url === "/erc20/deploy") {
    await deployHandler(req, res);
    return;
  }

  sendJson(res, 404, { error: "Not Found" });
});

server.listen(PORT, () => {
  console.log(`ERC20 API server listening on :${PORT}`);
  console.log("POST /erc20/deploy");
  console.log("GET /health");
});
