import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CORTE_SCORE_PADRAO = 75;
const META_SEMANAL_PADRAO = 1000;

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

function lerCandidatosDoDisco() {
  const caminhos = [
    path.join(ROOT, "entradas", "candidatos.csv"),
    path.join(ROOT, "entradas", "teste-candidatos-ml.csv")
  ];

  const arquivo = caminhos.find((p) => fs.existsSync(p));
  if (!arquivo) {
    return {
      origem: "padrao_em_memoria",
      itens: [
        {
          candidato_id: "cand-01",
          produto: "Bobina Etiqueta Termica 50x30mm Compativel Niimbot B1 (Kit 3 Rolos)",
          tipo_item: "consumivel_reposicao",
          vendedor: "SUPRIMENTOS_ETQ_PRO",
          liberacao_aberta: "true",
          preco_brl: "44.90",
          comissao_pct: "18.0",
          ganho_unidade_brl: "8.08",
          cliques_7d: "420",
          vendas_7d: "38",
          curva_vendas: "janela_ativa",
          aprovado_anti_modinha: "true",
          dor_concorrente_2_3_estrelas:
            "Comprador nao sabe se a bobina sem chip/sensor e de 50x30mm alinha sem falhar ou se descasca rapido em embalagem.",
          gatilho_saida: "true"
        },
        {
          candidato_id: "cand-02",
          produto: "Mini Luminaria LED Astronauta Projetor Galaxia Quarto",
          tipo_item: "principal",
          vendedor: "MODINHA_FLASH_STORE",
          liberacao_aberta: "true",
          preco_brl: "59.90",
          comissao_pct: "12.0",
          ganho_unidade_brl: "7.19",
          cliques_7d: "190",
          vendas_7d: "6",
          curva_vendas: "pico_curto",
          aprovado_anti_modinha: "false",
          dor_concorrente_2_3_estrelas:
            "Efeito bonito nos primeiros dois dias mas perde graca rapido; foco em projecao fraca em ambiente claro.",
          gatilho_saida: "false"
        }
      ]
    };
  }

  const raw = fs.readFileSync(arquivo, "utf8").replace(/^\uFEFF/, "");
  const linhas = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (linhas.length < 2) {
    return { origem: path.relative(ROOT, arquivo), itens: [] };
  }

  const headers = parseCsvLinha(linhas[0]).map((h) => h.toLowerCase());
  const itens = [];

  for (let i = 1; i < linhas.length; i++) {
    const valores = parseCsvLinha(linhas[i]);
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = valores[idx] ?? "";
    });
    itens.push(obj);
  }

  return { origem: path.relative(ROOT, arquivo), itens };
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

function avaliarCandidato(row, corteScore) {
  const motivos = [];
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
  const dor = String(row.dor_concorrente_2_3_estrelas || "").trim();

  if (!liberacaoAberta) motivos.push("liberacao_aberta=false");
  else score += 10;

  if (["consumivel_reposicao", "isca_carrinho_24h"].includes(tipo)) score += 12;
  if (comissaoPct >= 15) score += 8;
  else if (comissaoPct >= 10) score += 4;
  if (ganhoUnidade >= 8) score += 5;

  const conv = cliques > 0 ? vendas / cliques : 0;
  if (conv >= 0.06) score += 8;
  else if (conv >= 0.03) score += 4;

  if (!antiModinha) motivos.push("aprovado_anti_modinha=false");
  else score += 10;

  if (!["decolagem", "janela_ativa"].includes(curva)) {
    motivos.push(`curva_vendas='${curva || "ausente"}' fora da janela`);
  } else {
    score += 8;
  }

  if (!gatilhoSaida) motivos.push("gatilho_saida=false");
  else score += 5;

  if (dor.length < 10) motivos.push("dor_concorrente_2_3_estrelas ausente ou curta");

  score = Math.max(0, Math.min(100, Math.round(score)));
  if (score < corteScore) motivos.push(`score=${score} < ${corteScore}`);

  return {
    aprovado: motivos.length === 0,
    score,
    tipo,
    liberacaoAberta,
    comissaoPct,
    ganhoUnidade,
    curva: curva || "indefinida",
    antiModinha,
    gatilhoSaida,
    dor,
    motivos,
    raw: row
  };
}

function construirKit(rodadaId, candidato, agora) {
  const nome = candidato.raw.produto || "Item de Reposicao Mercado Livre";
  const vendedor = candidato.raw.vendedor || "VENDEDOR_PARCEIRO_ML";
  const preco = toNum(candidato.raw.preco_brl, 0);
  const dor =
    candidato.dor ||
    "Duvida sobre compatibilidade, uso continuo e reposicao sem falha no dia a dia.";

  return {
    rodada_id: rodadaId,
    candidato_id: candidato.raw.candidato_id || "cand-01",
    gerado_em: agora,
    meta_semanal_brl: META_SEMANAL_PADRAO,
    produto: {
      nome,
      tipo: candidato.tipo,
      vendedor,
      liberacao_aberta: candidato.liberacaoAberta,
      preco_brl: preco,
      comissao_pct: candidato.comissaoPct,
      ganho_unidade_brl: candidato.ganhoUnidade
    },
    predicao_e_risco: {
      score_retorno: candidato.score,
      curva_vendas: candidato.curva,
      aprovado_anti_modinha: candidato.antiModinha,
      janela_estimada_dias: 30,
      gatilho_saida_definido: candidato.gatilhoSaida,
      gatilho_saida:
        "Pausar ou substituir se conversao ficar abaixo de 2,5% por 7 dias seguidos ou se comissao cair abaixo de 12%."
    },
    oferta_e_campanha_ml: {
      dor_concorrente: dor,
      diferencial_oferta:
        "Foco em reposicao recorrente e clareza de uso pratico, atacando diretamente a duvida do comprador antes do clique.",
      mensagem_campanha_exclusiva: `Ola, equipe ${vendedor}! Acompanho "${nome}" no Mercado Livre e produzo videos curtos (9:16) focados em tirar duvidas reais de uso e reposicao. Ha abertura para Campanha Exclusiva ou ajuste de comissao para escalarmos vendas qualificadas?`,
      ficha_ml: {
        titulo: nome.slice(0, 70),
        bullets: [
          "Foco em reposicao pratica para uso recorrente no dia a dia",
          "Abordagem direta na dor principal vista em avaliacoes de concorrentes",
          "Pronto para entrada rapida em carrinho e compra recorrente"
        ],
        copy_conversao:
          "Garanta sua reposicao com antecedencia e evite paradas na rotina. Confira os detalhes e condicoes vigentes diretamente no anuncio pelo link de afiliado.",
        transparencia_afiliado:
          "Divulgacao com link de afiliado do Mercado Livre; precos, estoque e condicoes sujeitos a alteracao no anuncio."
      }
    },
    video_morphix: {
      ferramenta_url: "https://morphix.pro/",
      formato: "Vertical 9:16, 25-30s, cortes a cada 2,5s",
      gancho_principal_0_3s: `Antes de comprar ${nome}, veja o detalhe que evita dor de cabeca na reposicao.`,
      variacoes_gancho_0_3s: [
        `Se voce precisa repor ${nome} sem perder tempo, olhe isso em 3 segundos.`,
        `O erro comum na hora de escolher ${nome} que trava o uso no dia a dia.`
      ],
      roteiro_completo: `0-3s: Gancho direto sobre a dor principal (${dor}). 3-12s: Demonstracao rapida do uso e da vantagem de reposicao continua. 12-22s: Reforco de praticidade e confianca na compra. 22-28s: Chamada clara para conferir o anuncio no Mercado Livre.`,
      prompt_morphix: `Crie um video vertical 9:16 de 28 segundos, ritmo rapido com cortes a cada 2.5 segundos, iluminacao limpa, mostrando "${nome}" em uso real e organizacao de reposicao. Narracao objetiva em portugues do Brasil focada na dor "${dor}" e na praticidade de reposicao, sem citar preco fixo. Link de divulgacao de afiliado do Mercado Livre.`
    },
    distribuicao_multicanal: {
      clips_ml: `Clip ML (9:16): ${nome} — uso real e reposicao pratica. Confira no anuncio (link de afiliado).`,
      youtube_shorts_seo: `${nome}: como resolver a reposicao no dia a dia`,
      reels_tiktok_dm: `Comente EU QUERO que eu te envio o link de afiliado de ${nome} no Direct.`
    },
    kit_replicavel: {
      para_uso_proprio:
        "Gerar o video vertical 9:16 no Morphix (https://morphix.pro/), publicar em Clips ML, Shorts e Reels/TikTok e acompanhar cliques e conversao.",
      para_repasse_terceiros:
        "Entregar roteiro, ganchos 0-3s, prompt do Morphix, regras do que fazer/evitar e orientacao para o parceiro inserir seu proprio link de afiliado do Mercado Livre com aviso de transparencia.",
      dos: [
        "Mostrar uso real e clareza na proposta de reposicao",
        "Manter aviso de transparencia de afiliado e condicoes sujeitas ao anuncio"
      ],
      donts: [
        "Nao informar preco fixo sem ressalva de variacao",
        "Nao usar formato diferente de vertical 9:16 nem omitir https://morphix.pro/"
      ]
    },
    termometro_pos_publicacao: {
      poucos_cliques: "Trocar gancho 0-3s para a Variacao 1 ou 2 no Morphix e melhorar a abertura visual.",
      cliques_sem_venda: "Reforcar clareza de uso e reposicao na copy e revisar aderencia ao publico do anuncio.",
      boa_conversao: "Promover para kit_oficial_rede e repassar a parceiros com link proprio de afiliado.",
      queda_retencao: "Aplicar gatilho de saida se a conversao cair abaixo de 2,5% por 7 dias."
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

function aplicarGatekeeper(kit, corteScore, agora) {
  const motivos = [];

  if (kit?.produto?.liberacao_aberta !== true) {
    motivos.push("liberacao_aberta != true");
  }
  if (typeof kit?.predicao_e_risco?.score_retorno !== "number" || kit.predicao_e_risco.score_retorno < corteScore) {
    motivos.push(`score abaixo de ${corteScore}`);
  }
  if (kit?.predicao_e_risco?.aprovado_anti_modinha !== true) {
    motivos.push("aprovado_anti_modinha != true");
  }
  if (!["decolagem", "janela_ativa"].includes(kit?.predicao_e_risco?.curva_vendas)) {
    motivos.push("curva_vendas fora de decolagem/janela_ativa");
  }
  if (kit?.predicao_e_risco?.gatilho_saida_definido !== true) {
    motivos.push("gatilho_saida_definido != true");
  }
  if (kit?.video_morphix?.ferramenta_url !== "https://morphix.pro/") {
    motivos.push("ferramenta_url deve ser https://morphix.pro/");
  }
  if (!/9\s*:\s*16|vertical/i.test(String(kit?.video_morphix?.formato || ""))) {
    motivos.push("formato deve ser vertical 9:16");
  }
  if (!/afiliad/i.test(String(kit?.oferta_e_campanha_ml?.ficha_ml?.transparencia_afiliado || ""))) {
    motivos.push("aviso de transparencia de afiliado ausente");
  }

  const aprovado = motivos.length === 0;
  kit.gatekeeper = {
    status: aprovado ? "APROVADO" : "REPROVADO",
    pronto_para_publicacao: aprovado,
    tentativas_autocorrecao: 0,
    motivos: aprovado ? ["Aprovado automaticamente pelo Gatekeeper"] : motivos,
    validado_em: agora
  };
  kit.operacao_execucao = {
    validacao_kit: kit.gatekeeper.status,
    render_morphix: "pendente",
    publicacao: aprovado ? "pronto_para_disparo" : "bloqueada"
  };

  return kit;
}

export default async function handler(req, res) {
  if (req.method !== "POST" && req.method !== "GET") {
    return res.status(405).json({ error: "Metodo nao permitido" });
  }

  try {
    const agora = new Date().toISOString();
    const { origem, itens } = lerCandidatosDoDisco();
    const avaliados = itens.map((row) => avaliarCandidato(row, CORTE_SCORE_PADRAO));
    const aprovados = avaliados.filter((a) => a.aprovado).sort((a, b) => b.score - a.score);
    const descartados = avaliados.filter((a) => !a.aprovado);

    if (aprovados.length === 0) {
      return res.status(200).json({
        status: "REPROVADO",
        pronto_para_publicacao: false,
        origem_dados: origem,
        total_avaliados: avaliados.length,
        descartados: descartados.map((d) => ({
          candidato_id: d.raw.candidato_id,
          score: d.score,
          motivos: d.motivos
        })),
        resumo: `Nenhum candidato aprovado (score >= ${CORTE_SCORE_PADRAO}). Total avaliado: ${avaliados.length}.`
      });
    }

    const escolhido = aprovados[0];
    const candId = escolhido.raw.candidato_id || "cand-01";
    const rodadaId = `rodada-${agora.slice(0, 10)}-${candId}`;
    const kitValidado = aplicarGatekeeper(construirKit(rodadaId, escolhido, agora), CORTE_SCORE_PADRAO, agora);

    const resumo = [
      `Rodada: ${rodadaId} | Origem: ${origem}`,
      `Produto aprovado: ${kitValidado.produto.nome} (Score ${kitValidado.predicao_e_risco.score_retorno}/100, ${kitValidado.produto.tipo})`,
      `Descartados na triagem: ${descartados.map((d) => `${d.raw.candidato_id || "item"} (${d.motivos.join(", ")})`).join(" | ") || "nenhum"}`,
      `Estados -> validacao_kit: ${kitValidado.operacao_execucao.validacao_kit} | render_morphix: ${kitValidado.operacao_execucao.render_morphix} | publicacao: ${kitValidado.operacao_execucao.publicacao}`,
      ``,
      `Gancho 0-3s: ${kitValidado.video_morphix.gancho_principal_0_3s}`,
      `Prompt Morphix (${kitValidado.video_morphix.ferramenta_url}):`,
      kitValidado.video_morphix.prompt_morphix,
      ``,
      `Campanha Exclusiva (${kitValidado.produto.vendedor}):`,
      kitValidado.oferta_e_campanha_ml.mensagem_campanha_exclusiva,
      ``,
      `Clips ML: ${kitValidado.distribuicao_multicanal.clips_ml}`,
      `YouTube Shorts: ${kitValidado.distribuicao_multicanal.youtube_shorts_seo}`,
      `Reels/TikTok DM: ${kitValidado.distribuicao_multicanal.reels_tiktok_dm}`
    ].join("\n");

    return res.status(200).json({
      rodada_id: rodadaId,
      status: kitValidado.gatekeeper.status,
      pronto_para_publicacao: kitValidado.gatekeeper.pronto_para_publicacao,
      operacao_execucao: kitValidado.operacao_execucao,
      kit: kitValidado,
      resumo
    });
  } catch (err) {
    return res.status(500).json({
      status: "QUARENTENA",
      pronto_para_publicacao: false,
      error: String(err?.message || err)
    });
  }
}
