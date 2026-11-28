import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const RODADA_ID = "rodada-2026-11-26-01";
const SAIDA_DIR = path.join(ROOT, "saidas", RODADA_ID);
const KIT_REL_PATH = path.join("saidas", RODADA_ID, "kit.json");
const KIT_ABS_PATH = path.join(ROOT, KIT_REL_PATH);
const ESTADO_PATH = path.join(ROOT, "estado.json");
const VALIDADOR_PATH = path.join(ROOT, "validar-gatekeeper.mjs");

const agora = new Date().toISOString();

const kitExemplo = {
  rodada_id: RODADA_ID,
  candidato_id: "cand-01",
  gerado_em: agora,
  meta_mensal_brl: 1000,
  produto: {
    nome: "Bobina Etiqueta Térmica 50x30mm Compatível Niimbot B1 (Kit 3 Rolos)",
    tipo: "consumivel_reposicao",
    vendedor: "SUPRIMENTOS_ETQ_PRO",
    liberacao_aberta: true,
    preco_brl: 44.9,
    comissao_pct: 18.0,
    ganho_unidade_brl: 8.08
  },
  predicao_e_risco: {
    score_retorno: 84,
    curva_vendas: "janela_ativa",
    aprovado_anti_modinha: true,
    janela_estimada_dias: 45,
    gatilho_saida_definido: true,
    gatilho_saida:
      "Reduzir ou pausar se a taxa de conversão cair abaixo de 2,5% por 7 dias seguidos ou se a comissão cair abaixo de 12%."
  },
  oferta_e_campanha_ml: {
    dor_concorrente:
      "Dúvida sobre alinhamento correto da etiqueta 50x30mm na Niimbot B1 e aderência na embalagem sem descolar.",
    diferencial_oferta:
      "Foco em kit com 3 rolos para reposição recorrente, destacando medida exata 50x30mm e aplicação prática em envios e organização.",
    mensagem_campanha_exclusiva:
      "Olá, equipe SUPRIMENTOS_ETQ_PRO! Acompanho o kit de bobinas 50x30mm compatíveis com a Niimbot B1 no Mercado Livre e foco em responder dúvidas de compatibilidade e reposição com vídeos curtos de alto clique. Há abertura para Campanha Exclusiva ou ajuste de comissão para ampliarmos o tráfego qualificado?",
    ficha_ml: {
      titulo: "Bobina Etiqueta Térmica 50x30mm Niimbot B1 Kit 3 Rolos",
      bullets: [
        "Medida 50x30mm ideal para etiquetas de identificação, envio e organização",
        "Kit com 3 rolos voltado para reposição contínua sem interrupção de rotina",
        "Impressão térmica nítida sem necessidade de tinta"
      ],
      copy_conversao:
        "Se você já usa a Niimbot B1 no dia a dia, manter bobinas 50x30mm à mão evita parar a impressão na hora de etiquetar pedidos ou itens. Confira os detalhes no anúncio e aproveite a reposição em kit.",
      transparencia_afiliado:
        "Link de divulgação de afiliado do Mercado Livre; condições, estoque e preços sujeitos às regras do anúncio."
    }
  },
  video_morphix: {
    ferramenta_url: "https://morphix.pro/",
    formato: "Vertical 9:16, 25-30s, cortes a cada 2,5s",
    gancho_principal_0_3s:
      "A bobina 50x30mm da sua Niimbot B1 encaixa direito ou falha na hora de imprimir?",
    variacoes_gancho_0_3s: [
      "Se você usa Niimbot B1 todo dia, esse erro na escolha da bobina 50x30mm atrasa seu envio.",
      "Quantos rolos de etiqueta 50x30mm você precisa deixar separados para não ficar sem reposição?"
    ],
    roteiro_completo:
      "0-3s: Gancho direto sobre encaixe e reposição da bobina 50x30mm na Niimbot B1. 3-10s: Mostre o tamanho 50x30mm e o kit de 3 rolos em uso prático de organização/etiquetagem. 10-20s: Explique por que ter reposição pronta evita gargalo no dia a dia e reforça o efeito de compra no Mercado Livre. 20-28s: Chamada clara para conferir o anúncio pelo link de afiliado.",
    prompt_morphix:
      "Crie um vídeo vertical 9:16 de 28 segundos, ritmo dinâmico com cortes a cada 2.5 segundos, iluminação limpa de estúdio/mesa de trabalho, mostrando uma impressora térmica compacta branca/cinza imprimindo etiquetas 50x30mm e um kit de 3 bobinas térmicas ao lado. Narração objetiva em português do Brasil: 'A bobina 50x30mm da sua Niimbot B1 encaixa direito ou falha na hora de imprimir? Ter um kit com 3 rolos garante reposição rápida para etiquetas e organização sem depender de tinta. Veja os detalhes no link do Mercado Livre.' Sem prometer desconto fixo."
  },
  distribuicao_multicanal: {
    clips_ml:
      "Clip ML (9:16): Bobina térmica 50x30mm na Niimbot B1 — uso prático e reposição em kit. Confira no anúncio.",
    youtube_shorts_seo:
      "Bobina 50x30mm para Niimbot B1: como funciona a reposição em kit",
    reels_tiktok_dm:
      "Comente BOBINA que eu te envio o link da bobina 50x30mm compatível com Niimbot B1 no Direct."
  },
  kit_replicavel: {
    para_uso_proprio:
      "Gerar o vídeo no Morphix usando o prompt da rodada, publicar no Clip ML, Shorts e Reels/TikTok e monitorar cliques e carrinho nas primeiras 72h.",
    para_repasse_terceiros:
      "Entregar roteiro, ganchos 0-3s, prompt do Morphix, checklist do que falar/evitar e instrução para o parceiro inserir o próprio link de afiliado do Mercado Livre antes de divulgar.",
    dos: [
      "Mostrar medida 50x30mm e aplicação real de etiquetagem com clareza",
      "Destacar a vantagem de reposição contínua do kit de 3 rolos"
    ],
    donts: [
      "Não cravar preço fixo ou percentual de desconto que possa mudar no anúncio",
      "Não inventar compatibilidade com modelos fora da especificação confirmada"
    ]
  },
  termometro_pos_publicacao: {
    poucos_cliques:
      "Trocar abertura 0-3s para a Variação 1 ou 2 no Morphix e ajustar capa/título.",
    cliques_sem_venda:
      "Reforçar na copy o uso do kit de reposição 50x30mm e checar condições do anúncio.",
    boa_conversao:
      "Promover para kit_oficial_rede e repassar aos parceiros com o próprio link de afiliado.",
    queda_retencao:
      "Aplicar gatilho de saída se conversão cair abaixo de 2,5% por 7 dias."
  },
  gatekeeper: {
    status: "PENDENTE",
    pronto_para_publicacao: false,
    tentativas_autocorrecao: 0,
    motivos: [],
    validado_em: null
  }
};

const estadoInicialOuAtual = fs.existsSync(ESTADO_PATH)
  ? JSON.parse(fs.readFileSync(ESTADO_PATH, "utf8"))
  : {
      versao_schema: "1.0.0",
      modo_execucao: "AUTOMATICO_COM_GATEKEEPER",
      meta_mensal_brl: 1000,
      corte_score_minimo: 75,
      atualizado_em: agora,
      rodada_ativa: null,
      historico_rodadas: []
    };

estadoInicialOuAtual.modo_execucao = "AUTOMATICO_COM_GATEKEEPER";
estadoInicialOuAtual.meta_mensal_brl = estadoInicialOuAtual.meta_mensal_brl ?? estadoInicialOuAtual.meta_semanal_brl ?? 1000;
delete estadoInicialOuAtual.meta_semanal_brl;
estadoInicialOuAtual.corte_score_minimo = estadoInicialOuAtual.corte_score_minimo ?? 75;
estadoInicialOuAtual.atualizado_em = agora;
estadoInicialOuAtual.rodada_ativa = {
  rodada_id: RODADA_ID,
  criado_em: agora,
  agente_responsavel: "agente-validador-gatekeeper",
  etapa_atual: "validacao_gatekeeper",
  etapas_concluidas: [
    "skill_1_predicao",
    "skill_2_oferta_campanha",
    "skill_3_video_morphix",
    "skill_4_kit_multicanal"
  ],
  arquivos_entrada_usados: [],
  arquivos_saida: {
    diretorio: path.join("saidas", RODADA_ID),
    kit_json: KIT_REL_PATH
  },
  produto: {
    nome: kitExemplo.produto.nome,
    tipo: kitExemplo.produto.tipo,
    vendedor_ou_origem: kitExemplo.produto.vendedor,
    liberacao_aberta: kitExemplo.produto.liberacao_aberta,
    comissao_estimada_pct: kitExemplo.produto.comissao_pct,
    ganho_estimado_unidade_brl: kitExemplo.produto.ganho_unidade_brl
  },
  metricas_preditivas: {
    score_retorno: kitExemplo.predicao_e_risco.score_retorno,
    curva_vendas: kitExemplo.predicao_e_risco.curva_vendas,
    aprovado_anti_modinha: kitExemplo.predicao_e_risco.aprovado_anti_modinha,
    gatilho_saida_definido: kitExemplo.predicao_e_risco.gatilho_saida_definido
  },
  gatekeeper: kitExemplo.gatekeeper
};

fs.mkdirSync(SAIDA_DIR, { recursive: true });
fs.writeFileSync(KIT_ABS_PATH, JSON.stringify(kitExemplo, null, 2) + "\n", "utf8");
fs.writeFileSync(ESTADO_PATH, JSON.stringify(estadoInicialOuAtual, null, 2) + "\n", "utf8");

console.log("Rodada de exemplo salva em:", KIT_REL_PATH);
console.log("Executando validar-gatekeeper.mjs...\n");

const { executar } = await import(pathToFileURL(VALIDADOR_PATH).href);
executar();
