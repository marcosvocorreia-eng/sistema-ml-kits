---
name: 04-kit-multicanal-trava
description: Consolidar um Kit Replicável de afiliados, adaptar copy por canal, definir o termômetro e reunir a revisão final antes de publicar no Mercado Livre.
---

# Kit multicanal e trava de postagem

Leia os checkpoints `01-radar.md`, `02-oferta.md` e `03-video.md`. Consolide diagnóstico, comissão estimada, gatilho de saída, oferta, ficha, vídeo ou prompt e abordagem comercial. Indique quais dados e permissões foram confirmados e o que ainda depende de revisão, renderização ou acesso ao canal.

- **Clips Mercado Livre.** Escreva copy curta, CTA para o produto vinculado e transparência de afiliação. Confira se a conta pode publicar o formato e vincular o item.
- **YouTube Shorts.** Entregue título de busca perene, descrição, divulgação de afiliação e destino utilizável para a audiência. Confira as limitações de links do formato.
- **Reels e TikTok.** Entregue legenda, palavra-chave e resposta de Direct que identifique o link de afiliado. Use automação somente se já houver uma integração autorizada e o canal aceitar o fluxo. Inclua alternativa manual no kit quando necessário.

Para replicação, inclua um texto curto de repasse com anúncio e variante, o que gravar, o que mostrar, alegações a evitar e como usar o link próprio do parceiro. Use `{LINK_AFILIADO}` nas copys reutilizáveis e mantenha dados internos da conta fora do repasse.

No termômetro, acompanhe retenção inicial quando disponível, cliques e perguntas por canal, pedidos atribuídos e comissão aprovada. Separe venda direta de itens adicionais do carrinho somente quando o relatório distinguir as duas. Compare retenção e cliques nas primeiras 48 horas e o resultado atribuído em 7 dias, deixando explícito quando houver aprovação pendente. Defina condições para trocar o gancho, rever a oferta, escalar ou parar. Preserve o gatilho de saída do radar.

Grave `04-kit.md` para revisão humana e `04-kit.json` para portabilidade. No JSON, use `versao`, `rodada` e `revisao` e agrupe os dados em `produto`, `radar`, `oferta`, `video`, `canais`, `replicacao`, `termometro` e `fontes`. Use números para valores em reais, score e taxa percentual e `null` para valor desconhecido. Registre no mínimo a URL do anúncio e a elegibilidade em `produto`, a comissão e o gatilho de saída em `radar`, a ficha e a abordagem em `oferta`, os ganchos, roteiro, prompt, status e URL em `video`, e uma entrada para cada canal. Cada fonte inclui URL, data de consulta e evidência. Use `{LINK_AFILIADO}` na versão de repasse e mantenha o mesmo número de revisão nos dois arquivos.

Atualize `estado.json` para `aguardando_revisao` com a revisão recém-gerada e `proxima_etapa: null`. Mostre o dossiê consolidado, a ficha, os criativos, a situação real do vídeo e o destino. Se o vídeo requerido estiver pendente, apresente o kit e o bloqueio. Peça aprovação de postagem quando a mídia e o destino estiverem prontos, usando a pergunta abaixo para a versão apresentada.

> Prompt Mestre 5.0 concluído: análise preditiva, abordagem de Campanha Exclusiva, vídeo no Morphix, distribuição multi-canal e Kit Replicável prontos. Revisa tudo acima e me confirma: posso publicar agora no Mercado Livre?
