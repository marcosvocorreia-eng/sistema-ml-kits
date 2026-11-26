# Claude Code · Prompt Mestre 5.0

@SYSTEM_CORE.md

Ao iniciar ou retomar uma rodada, leia `saidas/<id-da-rodada>/estado.json`, quando existir, e carregue a skill correspondente à próxima etapa. Leia o checkpoint anterior para recuperar as decisões e evidências. Em execução pontual, siga até o checkpoint solicitado.

1. [Predição e risco](skills/01-predicao-risco/SKILL.md)
2. [Oferta e campanha](skills/02-oferta-campanha-ml/SKILL.md)
3. [Vídeo no Morphix](skills/03-video-morphix/SKILL.md)
4. [Kit multicanal e revisão](skills/04-kit-multicanal-trava/SKILL.md)

Execute `claude` na raiz desta pasta para trabalhar no modo interativo. Para uma análise pontual no PowerShell, ajuste a entrada e o ID da rodada e execute na mesma pasta.

```powershell
claude -p 'Leia skills/01-predicao-risco/SKILL.md e entradas/produtos.csv. Execute apenas a etapa 01. Grave 01-radar.md e estado.json em saidas/minha-rodada/ e reporte onde salvou.' --allowedTools 'Read,Glob,Grep,Write,Edit'
```
