# hello.\*: lançar o escritório (v2)

30 de dezembro de 2026

Este arquivo é a checklist para **ligar o escritório no Render** e o roteiro do vídeo curto. Ligar o flag é decisão do dono: nada aqui o liga. O código dá o mesmo jogo da versão 1 com `HELLO_ESCRITORIO` desligado (padrão), e esse caminho continua testado.

## 0. Antes de ligar: o que ainda bloqueia

| Item | Estado | O que fazer |
| --- | --- | --- |
| **O navegador não envia os marcos** | **Bloqueia.** `enviarMarcos` (`resources/js/conquistas/avisos.ts`) existe e tem teste, mas nenhum componente o chama; só `MarcosController` concede conquista. Ligado assim, nenhuma das 16 conquistas é concedida, `/conquistas` mostra tudo por ganhar e o bloco do escritório em `/status` fica vazio | Ligar o envio em lote em `Escritorio.tsx` (no máximo 1 pedido a cada 20 s e 1 ao sair da fase), com teste. Ou decidir lançar sem conquistas e dizer isso no README, que hoje já fala da lacuna |
| Teste de carga com o flag ligado | Não existe (`docs/carga.md`) | Opcional; o custo medido é +3 consultas e +7 a 9 KB por visita à fase |
| `render.yaml` não lista `HELLO_ESCRITORIO` | Normal: o padrão é desligado | Não editar o arquivo; ligar só no painel (abaixo). Se o dono quiser que o flag fique registrado no Blueprint, acrescentar `HELLO_ESCRITORIO` com `value: "false"` primeiro, em PR à parte |

## 1. Ligar no Render

Ordem:

1. **Confirme que o deploy atual está verde.** `/saude` responde 200, o CI da `main` passou e `HELLO_EXIGIR_DESCARTAVEL` não existe no painel.
2. **As tabelas já existem.** A migration `2027_01_02_000010_cria_marcos_e_conquistas_do_escritorio` roda no `migrate --force` do start (`docker/entrypoint.sh`), com o flag ligado ou não. Confira nos logs do último deploy que ela rodou. Sem a tabela, ligar o flag derruba a página da fase.
3. **Crie a variável.** No painel do Render, serviço `hello`, *Environment*: `HELLO_ESCRITORIO` = `true`. Não é segredo.
4. **Reinicie.** O entrypoint grava `config:cache` no start, então a variável só vale depois de um restart ou redeploy (*Manual Deploy › Restart service*). Mudar a variável sozinha não basta. O plano grátis acorda a frio em cerca de 25 s: espere.
5. **Confira** (seção 2).

## 2. O que conferir depois de ligar

Faça na ordem, com a conta de um jogador de teste (visitante serve), **sempre mudo** e a **390 px e 1440 px**:

- [ ] `/saude` responde 200 e `/status` abre sem erro.
- [ ] `/conquistas` passou de 404 para 200, e o menu mostra o link.
- [ ] `/fase/1` abre no escritório de 1985 com o HUD (época, arquivo, feitas n/5, som mudo).
- [ ] **"Ir direto ao código"** leva ao editor, o editor funciona e a preferência é lembrada na próxima visita à fase.
- [ ] Teclado: Tab chega à lista "Aqui perto" e Enter abre o objeto; com "reduzir movimento" ligado o dev não caminha, aparece no destino.
- [ ] Abra uma tarefa, envie uma tentativa e confira que ponto, progresso e ranking mudam **como na versão 1** (o escritório não pode alterar nada disso).
- [ ] O objeto do Passeio mostra o aviso "0 ponto" antes de abrir.
- [ ] Em 2026, o quadro **Por dentro** abre `/spec` e `/status`; o bloco do escritório em `/status` aparece vazio ou escondido (ele só mostra uma fase com 5 jogadores diferentes).
- [ ] Os cabeçalhos de segurança continuam: o CSP no console do navegador sem violação, e `Cache-Control: no-store` na página da fase.
- [ ] **Neon:** no painel, as horas de computação do mês. Anote o ponto de partida antes de ligar e compare depois de uma semana. O limite é 100 horas por mês.
- [ ] Se o envio de marcos estiver ligado: um pedido `POST /escritorio/1/marcos` com 200 ou 201, e depois da visita a um objeto a linha aparece em `marcos_escritorio`. Um 429 nunca deve aparecer no uso normal.

Qualquer item vermelho: volte atrás (seção 3) e investigue com calma.

## 3. Como voltar atrás

1. No painel do Render, ponha `HELLO_ESCRITORIO` = `false` (ou apague a variável: o padrão é desligado).
2. Reinicie o serviço, pelo mesmo motivo do `config:cache`.
3. Confirme: `/conquistas` volta a 404, `/fase/1` é a mesa da versão 1 e a prop `escritorio` é nula.

O que **não** muda ao voltar: `marcos_escritorio` e `conquistas` ficam como estão (só ficam sem ser lidas ou escritas), e `progressos`, `tentativas` e pontos nunca foram tocados pelo escritório. Não é preciso desfazer migration. Ligar de novo traz de volta os marcos e as conquistas que já existiam. Um jogador que usou "Ir direto ao código" fica com a preferência guardada só no navegador dele, sem efeito com o flag desligado.

Voltar atrás não apaga nada de ninguém. Para zerar de propósito, "Nova jornada" apaga os marcos e as conquistas do jogador.

## 4. Depois de lançado

- Atualize `docs/producao.md` (a tabela de variáveis) com `HELLO_ESCRITORIO`.
- Se virar o padrão (decisão futura): mudar o padrão em `config/hello.php`, atualizar o README (que hoje diz que o site roda com o flag desligado), `.env.example` e `docs/v2/roteiro.md`. Os testes de "com o escritório desligado (o padrão)" mudam junto, e a v1 deixa de ser o padrão. Isso é uma etapa própria.

## 5. Roteiro do vídeo curto (cerca de 90 s)

Gravação em tela, a 1440 px, com a trilha escolhida por você (o jogo grava mudo; os sons sintetizados entram só se o vídeo quiser mostrá-los). Fale em português do Brasil, sem prometer o que o jogo não faz: o escritório é cenário e os NPCs têm falas fixas.

| Tempo | Na tela | Fala |
| --- | --- | --- |
| 0:00 a 0:08 | O ícone `hello.*`, depois o escritório de 1985 | "Isto é o hello: um jogo sobre a vida de dev, em seis épocas da programação, no Brasil." |
| 0:08 a 0:25 | O dev andando entre os objetos; a lista "Aqui perto"; a lembrança | "Cada fase agora tem um escritório. Cada objeto abre algo do jogo: as mensagens, o editor, a impressora." |
| 0:25 a 0:45 | Abrir o editor, errar, ler a saída, corrigir, "aprovada" | "A correção é de verdade, no servidor. O Assembly roda numa máquina que eu escrevi; o SQL, num banco descartável." |
| 0:45 a 0:55 | Clicar em "Ir direto ao código" | "Se você só quer o código, é um clique. O escritório é opcional." |
| 0:55 a 1:10 | As épocas mudando (1989, 2000, 2005, 2015, 2026) em cortes de 2 s | "Seis épocas, cada uma com o visual e as ferramentas do seu ano." |
| 1:10 a 1:25 | O quadro "Por dentro" em 2026, a tabela de `/spec` | "E dá para ver por dentro: cada proteção de segurança ao lado do teste que a garante." |
| 1:25 a 1:30 | O endereço do jogo e o repositório | "Custo zero, código aberto. Joga lá." |

Antes de gravar: ligue o flag **só no ambiente de gravação** (ou localmente), nunca grave com a conta de um jogador real, e confira que nenhuma tela mostra apelido, e-mail ou chave.
