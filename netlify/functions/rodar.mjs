import { rodar } from "../../rodar.mjs";

const cabecalhos = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers: { ...cabecalhos, Allow: "POST" }, body: JSON.stringify({ error: "Use POST para executar a rodada." }) };
  }

  try {
    return { statusCode: 200, headers: cabecalhos, body: JSON.stringify(rodar()) };
  } catch (error) {
    return { statusCode: 500, headers: cabecalhos, body: JSON.stringify({ status: "QUARENTENA", pronto_para_publicacao: false, error: error.message }) };
  }
}
