import { rodar } from "../../rodar.mjs";

const cabecalhos = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };

function json(status, payload, extras = {}) {
  return new Response(JSON.stringify(payload), { status, headers: { ...cabecalhos, ...extras } });
}

export default async function handler(request) {
  if (request.method !== "POST") {
    return json(405, { error: "Use POST para executar a rodada." }, { Allow: "POST" });
  }

  try {
    return json(200, rodar());
  } catch (error) {
    return json(500, { status: "QUARENTENA", pronto_para_publicacao: false, error: error.message });
  }
}

export const config = { path: "/api/rodar" };
