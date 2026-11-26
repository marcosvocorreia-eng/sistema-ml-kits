---
name: 01-predicao-risco
description: Triar oportunidades de afiliados do Mercado Livre por demanda recente, comissão, recorrência, saturação e elegibilidade. Use para iniciar uma rodada ou revalidar um anúncio antes de montar a oferta.
---

# Predição e risco

1. Cruze o Ganhos Extras e os anúncios exatos com Tendências, rankings, perguntas, avaliações recentes e Clips visíveis. Use fontes externas para corroborar recência ou recorrência. Extraia período e data de cada sinal. Ranqueamento e vendas acumuladas têm valor como contexto. Quando uma data corresponder à resposta do vendedor, registre-a dessa forma.
2. Confira o preço vigente, a comissão da conta, o vendedor, a variante e a disponibilidade. Teste a geração do link quando houver acesso e autorização. Registre condições visíveis, restrições e lacunas. Identifique um concorrente comparável no Mercado Livre e a dor de compra em perguntas ou avaliações críticas. Separe queixa comprovada de hipótese.
3. Aplique o filtro anti-modinha. Busque demanda orgânica recente ou reposição ligada a uma necessidade durável. Compare a semana recente com o período anterior quando houver dados. Registre sazonalidade, amostra, risco de queda, devolução, compatibilidade e bloqueio. Diferencie Clips do anúncio e vídeos de compradores. Trate cobertura de criadores fora do anúncio como desconhecida quando não for observável.

| Componente | Pontos máximos |
|---|---:|
| Economia por venda, ticket e recorrência observada | 30 |
| Tração recente, velocidade e persistência da demanda | 25 |
| Brecha competitiva e saturação | 20 |
| Acesso imediato à oferta exata | 15 |
| Dor verificada e potencial de melhoria | 10 |

Justifique cada nota com evidências e some as cinco parcelas. Lacunas reduzem a confiança e podem impedir a aprovação mesmo com score suficiente. Estime comissão em BRL pelo preço elegível multiplicado pela taxa aplicável. Calcule vendas necessárias pela divisão da meta pela comissão unitária, com arredondamento para cima. Quando houver opções de pagamento, informe a base usada.

Registre a fase como `decolagem`, `janela_ativa`, `pico_curto` ou `saturacao_queda`. Aplique os critérios de avanço do núcleo. Classifique o risco como baixo, moderado ou alto e, se o teste for viável, defina duração inicial e um gatilho mensurável de saída. Prefira uma shortlist curta e explique por que a melhor oferta passou ou por que nenhuma passou.

Grave `01-radar.md` com decisão, anúncio e vendedor, status e data da liberação, economia, score detalhado, previsão, risco, filtro anti-modinha, janela, concorrente, dor e fontes. Atualize `estado.json` com etapa 01 concluída e etapa 02 seguinte quando aprovado. Caso contrário, registre `sem_candidato` ou `bloqueado` e o motivo.
