# Codex e outros agentes · Prompt Mestre 5.0

Para operar uma rodada, leia primeiro [SYSTEM_CORE.md](SYSTEM_CORE.md). Use `entradas/` para arquivos de origem e `saidas/<id-da-rodada>/` para o estado e os checkpoints. Na retomada, confira `estado.json`, leia o checkpoint mais recente e carregue somente a skill seguinte. Para uma etapa solicitada isoladamente, pare ao gravar o checkpoint dessa etapa.

1. [Predição e risco](skills/01-predicao-risco/SKILL.md)
2. [Oferta e campanha](skills/02-oferta-campanha-ml/SKILL.md)
3. [Vídeo no Morphix](skills/03-video-morphix/SKILL.md)
4. [Kit multicanal e revisão](skills/04-kit-multicanal-trava/SKILL.md)

Em um chat sem acesso à pasta, forneça o núcleo, a skill da etapa e os checkpoints necessários. Entregue o Markdown e o JSON no chat para que possam ser salvos nos mesmos caminhos.
