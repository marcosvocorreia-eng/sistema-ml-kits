import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { avaliarCandidato, lerCsv } from "./preparar-lote-csv.mjs";
import { validarKit } from "./validar-gatekeeper.mjs";

const raizes = [fileURLToPath(new URL("./", import.meta.url)), fileURLToPath(new URL("../../", import.meta.url)), process.cwd(), process.env.LAMBDA_TASK_ROOT].filter(Boolean);
const root = raizes.find(dir => fs.existsSync(path.join(dir, "estado.json"))) ?? raizes[0];
const aviso = "Este é um link de afiliado. Posso receber comissão pela compra.";
const confirmarOferta = "Identifique o anúncio exato e confirme a elegibilidade e o link de afiliado na Central.";

function estimarVendasMes(meta, comissaoUnidade) {
  const comissao = Number(comissaoUnidade);
  if (!Number.isFinite(comissao) || comissao <= 0 || !Number.isFinite(Number(meta)) || Number(meta) <= 0) return null;
  const vendas = Math.ceil(Number(meta) / comissao);
  const brl = (valor, casas) => `R$ ${valor.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}`;
  return {
    vendas_mes: vendas, meta_mensal_brl: Number(meta), comissao_unidade_brl: comissao,
    texto: `Para atingir ${brl(Number(meta), 0)}/mês com ${brl(comissao, 2)} de comissão por venda, seriam necessárias ${vendas} vendas no mês.`
  };
}

function lerJson(arquivo) {
  return JSON.parse(fs.readFileSync(arquivo, "utf8"));
}

function kitDoCheckpoint(rodada, candidato) {
  if (rodada?.candidato_id !== candidato.dados_brutos.candidato_id) return null;
  const arquivo = path.join(root, "saidas", rodada.rodada_id, "kit.json");
  if (!fs.existsSync(arquivo)) return null;
  const kit = lerJson(arquivo);
  return kit.rodada_id === rodada.rodada_id && kit.candidato_id === rodada.candidato_id ? kit : null;
}

function criarRascunho(candidato, meta, agora) {
  const dados = candidato.dados_brutos;
  const nome = dados.produto;
  const dor = dados.dor_concorrente_2_3_estrelas;
  const titulo = nome.length <= 60 ? nome : `${nome.slice(0, 57).trimEnd()}…`;
  const roteiro = [
    "00–03 s | Abra com a dúvida de compra em uma cartela.",
    `03–12 s | Explique a dúvida registrada no radar: ${dor}`,
    "12–20 s | Mostre em gráfico quais especificações a pessoa deve conferir na oferta. Identifique o gráfico como ilustração.",
    `20–28 s | Confira as especificações e as condições no anúncio. ${aviso}`
  ].join("\n");

  return {
    rodada_id: `rodada-${agora.slice(0, 10)}-${dados.candidato_id}`,
    candidato_id: dados.candidato_id,
    gerado_em: agora,
    meta_mensal_brl: meta,
    produto: {
      nome, tipo: candidato.tipo_item, vendedor: dados.vendedor,
      liberacao_aberta: candidato.liberacao_aberta,
      preco_brl: Number(dados.preco_brl), comissao_pct: Number(dados.comissao_pct),
      ganho_unidade_brl: Number(dados.ganho_unidade_brl)
    },
    predicao_e_risco: {
      score_retorno: candidato.score_preliminar, curva_vendas: candidato.curva_vendas,
      aprovado_anti_modinha: candidato.aprovado_anti_modinha,
      janela_estimada_dias: 7, gatilho_saida_definido: candidato.gatilho_saida_definido,
      gatilho_saida: "Pause se a oferta perder elegibilidade ou se 100 cliques rastreados não gerarem pedidos atribuídos."
    },
    oferta_e_campanha_ml: {
      dor_concorrente: dor,
      diferencial_oferta: "Explicar a dúvida do radar e orientar a checagem das condições no anúncio exato.",
      mensagem_campanha_exclusiva: `Olá, equipe ${dados.vendedor}! Quero preparar um guia de compra de ${nome}. Podem indicar o anúncio elegível e os detalhes técnicos? Há abertura para uma Campanha Exclusiva?`,
      ficha_ml: {
        titulo,
        bullets: [`Produto informado no CSV: ${nome}`, "Confira especificações e itens inclusos na oferta.", "Verifique o vendedor e as condições do anúncio antes de escolher."],
        copy_conversao: `Confira os detalhes da oferta e tire suas dúvidas antes de comprar. ${aviso}`,
        transparencia_afiliado: aviso
      }
    },
    video_morphix: {
      ferramenta_url: "https://morphix.pro/", formato: "Vertical 9:16, 28 s",
      gancho_principal_0_3s: "O que conferir antes de escolher este produto?",
      variacoes_gancho_0_3s: ["Confira estes detalhes antes de comprar.", "Já conferiu a ficha desta oferta?"],
      roteiro_completo: roteiro,
      prompt_morphix: `Crie um vídeo vertical 9:16 de 28 segundos em português do Brasil. Use gráficos originais. Sem simular teste, inventar especificações ou indicar preço fixo.\n\n${roteiro}`
    },
    distribuicao_multicanal: {
      clips_ml: `Confira as especificações na oferta vinculada. ${aviso}`,
      youtube_shorts_seo: `${nome}: o que conferir antes de comprar. ${aviso}`,
      reels_tiktok_dm: `Comente GUIA para pedir os detalhes por Direct, se disponível. ${aviso}`
    },
    kit_replicavel: {
      para_uso_proprio: "Confirme a oferta, gere seu link e revise roteiro e especificações antes de produzir.",
      para_repasse_terceiros: "Repasse as instruções e peça que cada parceiro gere um link próprio para a oferta confirmada.",
      dos: ["Identifique o anúncio exato.", "Informe que pode receber comissão."],
      donts: ["Evite prometer preço fixo.", "Evite afirmar especificações sem fonte."]
    },
    termometro_pos_publicacao: {
      poucos_cliques: "Compare a retenção inicial e teste outro gancho.",
      cliques_sem_venda: "Verifique o link, a oferta e a dúvida trabalhada.",
      boa_conversao: "Confira as comissões aprovadas antes de ampliar a divulgação.",
      queda_retencao: "Teste nova abertura e reavalie o gatilho de saída."
    },
    operacao_execucao: { render_morphix: "pendente", publicacao: "bloqueada", bloqueios_publicacao: [confirmarOferta] },
    pendencias: [confirmarOferta, "Rascunho automático baseado nas informações do CSV. Confira a ficha antes de divulgar."]
  };
}

export function rodar() {
  const estado = lerJson(path.join(root, "estado.json"));
  const csv = ["entradas/candidatos.csv", "entradas/teste-candidatos-ml.csv"].find(p => fs.existsSync(path.join(root, p)));
  if (!csv) throw new Error("Nenhum CSV de candidatos foi encontrado em entradas/.");

  const corte = estado.corte_score_minimo ?? 75;
  const meta = estado.meta_mensal_brl ?? 1000;
  const avaliados = lerCsv(path.join(root, csv)).map(row => avaliarCandidato(row, corte));
  const aprovados = avaliados.filter(x => x.aceito).sort((a, b) => b.score_preliminar - a.score_preliminar);
  const descartados = avaliados.filter(x => !x.aceito).map(x => ({
    candidato_id: x.dados_brutos.candidato_id, score: x.score_preliminar, motivos: x.motivos_rejeicao
  }));
  const dadosLote = { origem_dados: csv, total_avaliados: avaliados.length, meta_mensal_brl: meta, descartados };
  if (!aprovados.length) {
    return { ...dadosLote, status: "REPROVADO", pronto_para_publicacao: false, resumo: "Nenhum candidato passou na triagem." };
  }

  const rodada = estado.rodada_ativa;
  const candidato = aprovados.find(x => x.dados_brutos.candidato_id === rodada?.candidato_id) ?? aprovados[0];
  const agora = new Date().toISOString();
  const checkpoint = kitDoCheckpoint(rodada, candidato);
  const kit = checkpoint ?? criarRascunho(candidato, meta, agora);
  const resultado = validarKit(kit, corte);
  const status = resultado.aprovado ? "APROVADO" : "REPROVADO";
  const operacao = kit.operacao_execucao;
  const bloqueios = [...(operacao?.bloqueios_publicacao ?? [])];
  if (operacao?.render_morphix !== "renderizado") bloqueios.push("Renderização no Morphix pendente.");
  const pronto = resultado.aprovado && bloqueios.length === 0;
  kit.operacao_execucao = {
    ...operacao, validacao_kit: status, render_morphix: operacao?.render_morphix ?? "pendente",
    publicacao: operacao?.publicacao === "publicado" ? "publicado" : pronto ? "pronto_para_disparo" : "bloqueada",
    bloqueios_publicacao: bloqueios
  };
  kit.gatekeeper = {
    status, pronto_para_publicacao: pronto,
    tentativas_autocorrecao: kit.gatekeeper?.tentativas_autocorrecao ?? 0,
    motivos: [...resultado.erros, ...bloqueios], validado_em: agora
  };
  const estimativa = estimarVendasMes(meta, kit.produto?.ganho_unidade_brl);
  const resumo = [
    `Rodada ${kit.rodada_id} · ${checkpoint ? "Kit salvo reutilizado" : "Rascunho gerado para prévia"}`,
    `${kit.produto.nome} · score preliminar ${candidato.score_preliminar}/100`,
    `${avaliados.length} candidatos avaliados · ${descartados.length} descartados`,
    `Validação ${status} · Render ${kit.operacao_execucao.render_morphix} · Publicação ${kit.operacao_execucao.publicacao}`,
    ...(estimativa ? [estimativa.texto] : []),
    ...kit.gatekeeper.motivos.map(motivo => `- ${motivo}`),
    "", "Gancho 0–3 s", kit.video_morphix.gancho_principal_0_3s,
    "", "Prompt Morphix", kit.video_morphix.prompt_morphix,
    "", "Campanha Exclusiva · rascunho", kit.oferta_e_campanha_ml.mensagem_campanha_exclusiva,
    "", "Distribuição", ...Object.values(kit.distribuicao_multicanal)
  ].join("\n");
  return { ...dadosLote, rodada_id: kit.rodada_id, status, pronto_para_publicacao: pronto, operacao_execucao: kit.operacao_execucao, estimativa_meta: estimativa, kit, resumo };
}
