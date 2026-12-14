// Stand-in for the Resend email API during tests: records what the site would send; nothing leaves the machine.
// A message containing "force-fail" gets a 500 so the failure path can be tested.
import { createServer } from "node:http";
const sent = [];
createServer((req, res) => {
  if (req.method === "POST" && req.url === "/emails") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const msg = JSON.parse(body);
      msg.auth = req.headers.authorization;
      sent.push(msg);
      if (body.includes("force-fail")) { res.writeHead(500); res.end("{}"); return; }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ id: `test-${sent.length}` }));
    });
    return;
  }
  if (req.url === "/sent") { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(sent)); return; }
  res.writeHead(200); res.end("ok");
}).listen(3199, "127.0.0.1");
