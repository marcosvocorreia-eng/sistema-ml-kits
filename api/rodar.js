import { rodar } from "../rodar.mjs";

export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST para executar a rodada." });
  }

  try {
    return res.status(200).json(rodar());
  } catch (error) {
    return res.status(500).json({ status: "QUARENTENA", pronto_para_publicacao: false, error: error.message });
  }
}
