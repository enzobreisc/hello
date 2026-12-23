# Canal de 2026: a mesa do dev

`Canal2026` (export padrão de `index.ts`) implementa `CanalProps` de `../tipos.ts`. A mesa tem três superfícies, todas inventadas:

| Superfície | Onde fica | Canais (`mensagem.canal`) |
| --- | --- | --- |
| Mutirão, chat de equipe | Monitor | `chat` e qualquer canal desconhecido |
| Recado, mensageiro do celular | Celular de plantão, à direita | `celular`, `telefone`, `mensageiro` |
| Painel de alertas e Correio | Notebook, à esquerda | `alerta` (cartão de incidente) e `email`, `memorando` (resumo) |

`Notificacao` é o aviso de mensagem nova para quando a mesa não está à vista; mensagem do celular mostra o aparelho vibrando (só visual, sem som nem `navigator.vibrate`).

## Convenções sobre o contrato (sem mudar `tipos.ts`)

- **Fio e fixada:** a primeira mensagem de chat com `etapa: null` e `tipo` `demanda` ou `urgencia` é a raiz. Ela fica fixada no topo do canal; as mensagens com `etapa` 1 a 3 entram no fio dela. Etapa que chega por outra superfície deixa um aviso no fio.
- **Nome do jogador:** `{nome}` (a convenção de `docs/mensagens`) e `{jogador}` viram `nomeDoJogador`. `@{nome}` é menção a quem joga, com destaque próprio.
- **Reações:** uma resposta com `tom: 'reacao'` vira botão de reação; o `texto` é a chave do desenho (`olhos`, `certo`, `fogo`, `cafe`). Reagir com ela chama `onResponder` uma vez. As outras reações são só locais.
- **Áudio:** no celular, um anexo `arquivo` com extensão `.ogg`, `.m4a`, `.opus` ou `.mp3` faz do `corpo` a transcrição, e o `tamanho` é a duração.
- **Alerta:** com `assunto`, "INC-2291 · Login fora" vira código e título. Sem `assunto`, a primeira linha do corpo vira título e detalhe ("**LOGIN NO AR** · 100% ok"). `tipo` `resposta` ou `elogio` mostra o alerta resolvido.
- **E-mail:** o `pedido` é o resumo; o corpo inteiro abre por botão.
- **Respostas:** depois de escolher, as opções somem e a resposta entra na conversa como mensagem do jogador. É estado local: o contrato só avisa o pai.

## Segurança

O `corpo` é lido por `texto.tsx` em nós do React (nada de HTML). O `svg` de um anexo `imagem` vira `data:` URL num `<img>`, onde script não roda. O comentário nº 12 do `md-4` aparece como anexo de código: é dado.

## Bancada

Com o Vite rodando, abra `/resources/js/canais/2026/dev/index.html` (grava `hello.som=0` antes de tudo). Parâmetros: `?conversa=md-5&n=tudo&reduzir=1&largura=1024&nome=Ana`. Usa `docs/mensagens/*.json` quando existir; os testes usam só as fixtures de `dev/mensagens/`.

O dev de costas (`dev-2026.svg`) ficou fora de propósito: a vista é da cadeira, em primeira pessoa.
