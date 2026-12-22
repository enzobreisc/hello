# Agentes

Fase de IA e avaliação (fase 6, tarefas `md-1` a `md-5`): o agente de código, as ferramentas, as defesas contra texto hostil, a cota, as gravações, o streaming e o corretor.

Tudo está descrito em `docs/agentes.md`. Resumo das pastas:

- `AgenteDeCodigo.php`: o agente (AI SDK do Laravel).
- `Repositorio/`, `Ferramentas/`, `Seguranca/`: o repositório de mentira, a lista fixa de ferramentas e as defesas.
- `Cota/`: cota diária por modelo, jogador e IP (`usos_ia`).
- `Gravacao/`, `Gravacoes/`: gravar e reproduzir partidas (JSON versionado).
- `Partida/`, `Http/`: a partida como fluxo de eventos (SSE).
- `Avaliacao/`: `CorretorAgentes`, analisadores, agentes simulados e o juiz por modelo.
- `Console/`: `php artisan agentes:avaliar`.
