import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const ESTADO_PATH = path.join(ROOT, "estado.json");
const CSV_CANDIDATOS = path.join(ROOT, "entradas", "candidatos.csv");
const CSV_TESTE = path.join(ROOT, "entradas", "teste-candidatos-ml.csv");

function parseCsvLinha(linha) {
  const cols = [];
  let atual = "";
  let entreAspas = false;

  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i];
    const prox = linha[i + 1];

    if (ch === '"' && entreAspas && prox === '"') {
      atual += '"';
      i++;
    } else if (ch === '"') {
      entreAspas = !entreAspas;
    } else if (ch === "," && !entreAspas) {
      cols.push(atual.trim());
      atual = "";
    } else {
      atual += ch;
    }
  }
  cols.push(atual.trim());
  return cols;
}

export function lerCsv(caminho) {
  const raw = fs.readFileSync(caminho, "utf8").replace(/^\uFEFF/, "");
  const linhas = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (linhas.length < 2) return [];
  const headers = parseCsvLinha(linhas[0]).map((h) => h.toLowerCase());
  const registros = [];

  for (let i = 1; i < linhas.length; i++) {
    const valores = parseCsvLinha(linhas[i]);
    const item = {};
    headers.forEach((h, idx) => {
      item[h] = valores[idx] ?? "";
    });
    registros.push(item);
  }
  return registros;
}

function toBool(val, padrao = false) {
  if (typeof val === "boolean") return val;
  const s = String(val || "").trim().toLowerCase();
  if (["true", "1", "sim", "yes"].includes(s)) return true;
  if (["false", "0", "nao", "não", "no"].includes(s)) return false;
  return padrao;
}

function toNum(val, padrao = 0) {
  const limpo = String(val || "")
    .replace(/[^\d,.-]/g, "")
    .replace(",", ".");
  const n = Number(limpo);
  return Number.isFinite(n) ? n : padrao;
}

export function avaliarCandidato(row, corteScore) {
  const motivosRejeicao = [];
  let score = 45;

  const tipo = String(row.tipo_item || "principal").trim().toLowerCase();
  const liberacaoAberta = toBool(row.liberacao_aberta, false);
  const comissaoPct = toNum(row.comissao_pct, 0);
  const ganhoUnidade = toNum(row.ganho_unidade_brl, 0);
  const cliques = toNum(row.cliques_7d, 0);
  const vendas = toNum(row.vendas_7d, 0);
  const curva = String(row.curva_vendas || "").trim().toLowerCase();
  const antiModinha = toBool(row.aprovado_anti_modinha, false);
  const gatilhoSaida = toBool(row.gatilho_saida, false);
  const dorConcorrente = String(row.dor_concorrente_2_3_estrelas || "").trim();

  if (!liberacaoAberta) {
    motivosRejeicao.push("liberacao_aberta=false");
  } else {
    score += 10;
  }

  if (["consumivel_reposicao", "isca_carrinho_24h"].includes(tipo)) {
    score += 12;
  }

  if (comissaoPct >= 15) score += 8;
  else if (comissaoPct >= 10) score += 4;

  if (ganhoUnidade >= 8) score += 5;

  const conv = cliques > 0 ? vendas / cliques : 0;
  if (conv >= 0.06) score += 8;
  else if (conv >= 0.03) score += 4;

  if (!antiModinha) {
    motivosRejeicao.push("aprovado_anti_modinha=false");
  } else {
    score += 10;
  }

  if (!["decolagem", "janela_ativa"].includes(curva)) {
    motivosRejeicao.push(`curva_vendas='${curva || "ausente"}' invalida`);
  } else {
    score += 8;
  }

  if (!gatilhoSaida) {
    motivosRejeicao.push("gatilho_saida=false");
  } else {
    score += 5;
  }

  if (dorConcorrente.length < 10) {
    motivosRejeicao.push("dor_concorrente_2_3_estrelas ausente ou curta");
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  if (score < corteScore) {
    motivosRejeicao.push(`score_preliminar=${score} < ${corteScore}`);
  }

  return {
    aceito: motivosRejeicao.length === 0,
    score_preliminar: score,
    curva_vendas: curva || "indefinida",
    tipo_item: tipo,
    liberacao_aberta: liberacaoAberta,
    aprovado_anti_modinha: antiModinha,
    gatilho_saida_definido: gatilhoSaida,
    motivos_rejeicao: motivosRejeicao,
    dados_brutos: row
  };
}

function executar() {
  const csvPath = fs.existsSync(CSV_CANDIDATOS) ? CSV_CANDIDATOS : fs.existsSync(CSV_TESTE) ? CSV_TESTE : null;

  if (!csvPath) {
    console.error("Erro: nenhum arquivo CSV encontrado em entradas/candidatos.csv ou entradas/teste-candidatos-ml.csv");
    process.exit(1);
  }

  const agora = new Date().toISOString();
  const estado = fs.existsSync(ESTADO_PATH)
    ? JSON.parse(fs.readFileSync(ESTADO_PATH, "utf8"))
    : {
        versao_schema: "1.0.0",
        modo_execucao: "AUTOMATICO_COM_GATEKEEPER",
        meta_semanal_brl: 1000,
        corte_score_minimo: 75,
        atualizado_em: agora,
        rodada_ativa: null,
        historico_rodadas: []
      };

  const corteScore = estado.corte_score_minimo ?? 75;
  const linhas = lerCsv(csvPath);
  const aprovados = [];
  const descartados = [];

  for (const row of linhas) {
    const res = avaliarCandidato(row, corteScore);
    if (res.aceito) aprovados.push(res);
    else descartados.push(res);
  }

  aprovados.sort((a, b) => b.score_preliminar - a.score_preliminar);

  const relCsv = path.relative(ROOT, csvPath);
  const stamp = new Date().toISOString().slice(0, 10);
  const primeiro = aprovados[0] || null;

  let rodadaAtiva = estado.rodada_ativa;
  if (primeiro) {
    const candId = primeiro.dados_brutos.candidato_id || "cand-01";
    const rodadaId = `rodada-${stamp}-${candId}`;
    rodadaAtiva = {
      rodada_id: rodadaId,
      criado_em: agora,
      agente_responsavel: "agente-oferta-criativo",
      etapa_atual: "skill_2_oferta_campanha",
      etapas_concluidas: ["skill_1_predicao"],
      arquivos_entrada_usados: [relCsv],
      arquivos_saida: {
        diretorio: path.join("saidas", rodadaId),
        kit_md: path.join("saidas", rodadaId, "kit.md"),
        kit_json: path.join("saidas", rodadaId, "kit.json")
      },
      produto: {
        nome: primeiro.dados_brutos.produto || "",
        tipo: primeiro.tipo_item,
        vendedor_ou_origem: primeiro.dados_brutos.vendedor || "",
        liberacao_aberta: primeiro.liberacao_aberta,
        comissao_estimada_pct: toNum(primeiro.dados_brutos.comissao_pct, 0),
        ganho_estimado_unidade_brl: toNum(primeiro.dados_brutos.ganho_unidade_brl, 0)
      },
      metricas_preditivas: {
        score_retorno: primeiro.score_preliminar,
        curva_vendas: primeiro.curva_vendas,
        aprovado_anti_modinha: primeiro.aprovado_anti_modinha,
        gatilho_saida_definido: primeiro.gatilho_saida_definido
      },
      operacao_execucao: {
        validacao_kit: "PENDENTE",
        render_morphix: "pendente",
        publicacao: "bloqueada"
      },
      gatekeeper: {
        status: "PENDENTE",
        pronto_para_publicacao: false,
        tentativas_autocorrecao: 0,
        motivos: [],
        validado_em: null
      }
    };
  }

  estado.modo_execucao = "AUTOMATICO_COM_GATEKEEPER";
  estado.atualizado_em = agora;
  estado.rodada_ativa = rodadaAtiva;
  estado.triagem_lote = {
    arquivo_origem: relCsv,
    processado_em: agora,
    total_avaliados: linhas.length,
    total_aprovados: aprovados.length,
    total_descartados: descartados.length,
    fila_aprovados: aprovados.slice(1).map((a) => ({
      candidato_id: a.dados_brutos.candidato_id || "",
      produto: a.dados_brutos.produto || "",
      score_preliminar: a.score_preliminar,
      tipo_item: a.tipo_item
    })),
    descartados: descartados.map((d) => ({
      candidato_id: d.dados_brutos.candidato_id || "",
      produto: d.dados_brutos.produto || "",
      score_preliminar: d.score_preliminar,
      motivos_rejeicao: d.motivos_rejeicao
    }))
  };

  fs.writeFileSync(ESTADO_PATH, JSON.stringify(estado, null, 2) + "\n", "utf8");

  console.log(`CSV processado: ${relCsv}`);
  console.log(`Total avaliados: ${linhas.length} | Aprovados: ${aprovados.length} | Descartados: ${descartados.length}`);
  if (primeiro) {
    console.log(
      `Rodada ativa preparada: ${rodadaAtiva.rodada_id} (${primeiro.dados_brutos.candidato_id} - score ${primeiro.score_preliminar})`
    );
  } else {
    console.log("Nenhum candidato aprovado no lote.");
  }
  for (const d of descartados) {
    console.log(`Descartado ${d.dados_brutos.candidato_id || "?"}: ${d.motivos_rejeicao.join("; ")}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  executar();
}
