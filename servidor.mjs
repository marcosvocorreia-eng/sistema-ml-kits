import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { rodar } from "./api/rodar.mjs";

const html = readFileSync(new URL("./index.html", import.meta.url));
const host = "127.0.0.1";
const port = Number(process.env.PORT ?? 3000);

function json(response, status, payload) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(payload));
}

const server = createServer((request, response) => {
  const endereco = `http://${host}:${server.address().port}`;
  if (request.headers.host !== new URL(endereco).host ||
      (request.headers.origin && request.headers.origin !== endereco)) {
    json(response, 403, { error: "Acesse o painel pelo endereço local exibido no terminal." });
    return;
  }

  if (request.url === "/" && request.method === "GET") {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    response.end(html);
    return;
  }

  if (request.url !== "/api/rodar") {
    json(response, 404, { error: "Página não encontrada." });
    return;
  }

  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    json(response, 405, { error: "Use POST para executar a rodada." });
    return;
  }

  try {
    json(response, 200, rodar());
  } catch (error) {
    json(response, 500, { status: "QUARENTENA", pronto_para_publicacao: false, error: error.message });
  }
});

server.listen(port, host, () => {
  console.log(`Painel ML Kits: http://${host}:${server.address().port}`);
});
