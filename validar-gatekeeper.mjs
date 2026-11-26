import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const ESTADO_PATH = path.join(ROOT, "estado.json");

function lerJson(caminho) {
  const bruto = fs.readFileSync(caminho, "utf8");
  return JSON.parse(bruto);
}

function temTextoValido(valor, minLen = 5) {
  if (typeof valor !== "string") return false;
  const limpo = valor.trim();
  if (limpo.length < minLen) return false;
  const bloqueados = ["tbd", "todo", "em breve", "placeholder", "n/a"];
  return !bloqueados.includes(limpo.toLowerCase());
}

export function validarKit(kit, corteScore) {
  const erros = [];

  if (!kit || typeof kit !== "object") {
    return { aprovado: false, erros: ["kit.json invalido ou vazio"] };
  }

  const score = kit?.predicao_e_risco?.score_retorno;
  const curva = kit?.predicao_e_risco?.curva_vendas;
  const antiModinha = kit?.predicao_e_risco?.aprovado_anti_modinha;
  const gatilhoDefinido = kit?.predicao_e_risco?.gatilho_saida_definido;
  const gatilhoTexto = kit?.predicao_e_risco?.gatilho_saida;

  if (typeof score !== "number" || score < corteScore) {
    erros.push(`Score ${score ?? "ausente"} abaixo do minimo (${corteScore})`);
  }

  if (antiModinha !== true) {
    erros.push("Reprovado no filtro anti-modinha (aprovado_anti_modinha != true)");
  }

  if (!["decolagem", "janela_ativa"].includes(curva)) {
    erros.push(`Curva de vendas '${curva ?? "ausente"}' fora da janela permitida`);
  }

  if (gatilhoDefinido !== true || !temTextoValido(gatilhoTexto, 5)) {
    erros.push("Gatilho de saida indefinido ou incompleto");
  }

  const dor = kit?.oferta_e_campanha_ml?.dor_concorrente;
  const dif = kit?.oferta_e_campanha_ml?.diferencial_oferta;
  const msgCamp = kit?.oferta_e_campanha_ml?.mensagem_campanha_exclusiva;
  const titulo = kit?.oferta_e_campanha_ml?.ficha_ml?.titulo;
  const bullets = kit?.oferta_e_campanha_ml?.ficha_ml?.bullets;
  const copy = kit?.oferta_e_campanha_ml?.ficha_ml?.copy_conversao;

  if (!temTextoValido(dor, 5) || !temTextoValido(dif, 5)) {
    erros.push("Dor do concorrente ou diferencial da oferta ausente");
  }
  if (!temTextoValido(msgCamp, 10)) {
    erros.push("Mensagem de campanha exclusiva ausente ou curta");
  }
  if (!temTextoValido(titulo, 10) || !temTextoValido(copy, 10) || !Array.isArray(bullets) || bullets.length < 3) {
    erros.push("Ficha do Mercado Livre incompleta (titulo, >=3 bullets ou copy)");
  }

  const ganchoMain = kit?.video_morphix?.gancho_principal_0_3s;
  const variacoes = kit?.video_morphix?.variacoes_gancho_0_3s;
  const roteiro = kit?.video_morphix?.roteiro_completo;
  const promptMorphix = kit?.video_morphix?.prompt_morphix;

  if (
    !temTextoValido(ganchoMain, 5) ||
    !Array.isArray(variacoes) ||
    variacoes.length !== 2 ||
    !variacoes.every((v) => temTextoValido(v, 5)) ||
    !temTextoValido(roteiro, 20) ||
    !temTextoValido(promptMorphix, 20)
  ) {
    erros.push("Pacote Morphix incompleto (gancho 0-3s, 2 variacoes, roteiro ou prompt)");
  }

  const clips = kit?.distribuicao_multicanal?.clips_ml;
  const shorts = kit?.distribuicao_multicanal?.youtube_shorts_seo;
  const reelsDm = kit?.distribuicao_multicanal?.reels_tiktok_dm;

  if (!temTextoValido(clips, 5) || !temTextoValido(shorts, 5) || !temTextoValido(reelsDm, 5)) {
    erros.push("Distribuicao multi-canal incompleta (Clips ML, Shorts SEO ou Reels/TikTok DM)");
  }

  const proprio = kit?.kit_replicavel?.para_uso_proprio;
  const terceiros = kit?.kit_replicavel?.para_repasse_terceiros;
  const dos = kit?.kit_replicavel?.dos;
  const donts = kit?.kit_replicavel?.donts;

  if (
    !temTextoValido(proprio, 10) ||
    !temTextoValido(terceiros, 10) ||
    !Array.isArray(dos) ||
    dos.length < 2 ||
    !Array.isArray(donts) ||
    donts.length < 2
  ) {
    erros.push("Kit replicavel incompleto (uso proprio, repasse, dos ou donts)");
  }

  const termo = kit?.termometro_pos_publicacao;
  if (
    !temTextoValido(termo?.poucos_cliques, 5) ||
    !temTextoValido(termo?.cliques_sem_venda, 5) ||
    !temTextoValido(termo?.boa_conversao, 5) ||
    !temTextoValido(termo?.queda_retencao, 5)
  ) {
    erros.push("Termometro pos-publicacao incompleto");
  }

  return { aprovado: erros.length === 0, erros };
}

export function executar() {
  if (!fs.existsSync(ESTADO_PATH)) {
    console.error("Erro: estado.json nao encontrado em", ESTADO_PATH);
    process.exit(1);
  }

  const estado = lerJson(ESTADO_PATH);
  const rodada = estado.rodada_ativa;

  if (!rodada) {
    console.log("Nenhuma rodada_ativa em estado.json.");
    process.exit(0);
  }

  const corteScore = estado.corte_score_minimo ?? 75;
  const kitRelPath = rodada?.arquivos_saida?.kit_json;

  if (!kitRelPath) {
    console.error("Erro: caminho de kit_json ausente em rodada_ativa.arquivos_saida.");
    process.exit(1);
  }

  const kitAbsPath = path.isAbsolute(kitRelPath) ? kitRelPath : path.join(ROOT, kitRelPath);

  if (!fs.existsSync(kitAbsPath)) {
    console.error("Erro: arquivo kit.json nao encontrado em", kitAbsPath);
    process.exit(1);
  }

  const kit = lerJson(kitAbsPath);
  const resultado = validarKit(kit, corteScore);
  const agora = new Date().toISOString();
  const bloqueiosPublicacao = kit.operacao_execucao?.bloqueios_publicacao ?? [];
  const prontoParaPublicacao = resultado.aprovado && bloqueiosPublicacao.length === 0;

  const novoGatekeeper = {
    status: resultado.aprovado ? "APROVADO" : "REPROVADO",
    pronto_para_publicacao: prontoParaPublicacao,
    tentativas_autocorrecao: rodada?.gatekeeper?.tentativas_autocorrecao ?? 0,
    motivos: resultado.aprovado
      ? ["O kit passou nas checagens do Gatekeeper", ...bloqueiosPublicacao]
      : resultado.erros,
    validado_em: agora
  };

  rodada.gatekeeper = novoGatekeeper;
  if (resultado.aprovado) {
    rodada.etapa_atual = "concluida";
    if (!Array.isArray(rodada.etapas_concluidas)) rodada.etapas_concluidas = [];
    if (!rodada.etapas_concluidas.includes("validacao_gatekeeper")) {
      rodada.etapas_concluidas.push("validacao_gatekeeper");
    }
  }

  kit.gatekeeper = novoGatekeeper;
  if (kit.operacao_execucao || rodada.operacao_execucao) {
    const operacao = { ...rodada.operacao_execucao, ...kit.operacao_execucao };
    operacao.validacao_kit = novoGatekeeper.status;
    operacao.render_morphix ??= "pendente";
    if (operacao.publicacao !== "publicado") {
      operacao.publicacao = prontoParaPublicacao ? "pronto_para_disparo" : "bloqueada";
    }
    kit.operacao_execucao = operacao;
    rodada.operacao_execucao = operacao;
  }
  estado.atualizado_em = agora;

  fs.writeFileSync(kitAbsPath, JSON.stringify(kit, null, 2) + "\n", "utf8");
  fs.writeFileSync(ESTADO_PATH, JSON.stringify(estado, null, 2) + "\n", "utf8");

  console.log(`Rodada: ${rodada.rodada_id}`);
  console.log(`Status Gatekeeper: ${novoGatekeeper.status}`);
  console.log(`Pronto para publicacao: ${novoGatekeeper.pronto_para_publicacao}`);
  if (!resultado.aprovado) {
    console.log("Motivos da reprovacao:");
    for (const err of resultado.erros) {
      console.log(" -", err);
    }
    process.exit(2);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  executar();
}
