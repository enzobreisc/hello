# "Ver por dentro" como objeto do escritório de 2026

Decisão do dono: não há página de entrevista. `/spec` (tabela de segurança com o teste de cada linha) e `/status` (números) viram **um objeto só** dentro do escritório de 2026, no estilo chapado de `../ESTILO.md`. Quem quiser ver as provas encontra o objeto no jogo; quem não quiser não percebe.

## O objeto: o quadro "Por dentro", na parede da Neide

Escolhi um objeto novo em vez de reaproveitar um existente. O Painel de alertas já abre o canal da demanda `md-3`, e transformá-lo em "Por dentro" quebraria o LEIAME de 2026. O quadro fica na parede esquerda, sob a janela, ao lado da Neide (x 252 a 408, y 329 a 496 da cena). Combina com ela: é quem diz "Desconfie com carinho." e carrega o chaveiro de fechaduras. Ele mostra oito cartões numerados, um por linha da tabela de segurança, na cor da fase (âmbar Assembly, azul SQL, rosa C/PHP/JS, lilás IA) e com um visto.

- **Ponto 17.** A lista de 2026 pula o 13 (é o Otávio, só no celular), então usei o próximo livre, o 17. O jogo passa de 16 para 17 pontos (o botão do mobile diz "Ver os 17 pontos").
- **O dev anda até o quadro.** Nas telas `escritorio-*` ele está de pé em x 470, ao lado da Neide, e não mais em x 730 como em `../2026/`. O painel "Aqui perto" fala "junto à Neide" por isso: Quadro, Neide, Caio e Notebook (no mobile, sem o Caio).
- A cena é a de `../2026/cena.svg`, copiada inline com duas mudanças: o `<g id="obj-pordentro">` novo e a posição do dev. Nada em `../2026/` foi alterado.
- No mobile o recorte (390 x 484, a 1:1) segue o dev e contém o quadro, a Neide e o Caio.

| Arquivo | Tamanho | Mostra |
| --- | --- | --- |
| `escritorio-desktop.html` | 1280 x 800 | Cena de 2026 com o quadro realçado (tracejado âmbar, pílula `17 Por dentro`, selo "novo"), "Aqui perto" e tarefa em curso (`md-3`, 17:51) |
| `escritorio-mobile.html` | 390 x 844 | Recorte que segue o dev, "Aqui perto" com alvos de 44 px, faixa da tarefa e "Ir direto ao código" |
| `spec-desktop.html` | 1280 x 800 | O quadro aberto sobre a cena escurecida, aba "Segurança": oito cartões presos com pino, cada um com risco, regra e o título do teste |
| `spec-mobile.html` | 390 x 2100 | O mesmo em coluna, tela cheia, rolável (altura medida: 2100) |
| `status-desktop.html` | 1280 x 800 | O mesmo quadro na aba "Números": aprovação por tarefa, tempo por corretor, execuções de IA e distribuição por modo |
| `status-mobile.html` | 390 x 844 | Os quatro gráficos empilhados, tudo numa tela |

Os selos "novo" e a pílula de rótulo seguem o `base.css`. O selo "novo" na cena é só para a revisão do desenho: indica objeto novo, não mensagem não lida.

## O que é real

- **As oito linhas da tabela de segurança** (risco, regra e o título do teste) foram lidas por script de `app/Status/Spec/FolhaDeSpec.php`, e o script confere que cada risco e cada título aparecem em `docs/seguranca.md`. Nada foi digitado à mão. Todos são `tests/Feature/Seguranca/TabelaDeSegurancaTest.php`.
- "tem teste" no cartão afirma só que o teste existe (é o que o `SpecTest` confere). Não afirma que passou.
- A cota global de IA é 100 por dia (`config/hello.php`); o "41/100" é exemplo.
- O corte de 5 s só aparece na linha do SQL, como em `docs/seguranca.md`.
- Os limites de privacidade do rodapé do `/status` ("nenhum jogador, IP, código ou resultado", cache de 1 minuto) vêm de `docs/seguranca.md`.

## O que é inventado

- **Todo número dos gráficos** é exemplo e carrega a etiqueta "exemplo": aprovação por tarefa (15 barras), medianas e p95 por corretor (41 ms e 180 ms, 640 ms e 2,4 s, 2,8 s e 7,5 s), execuções ao vivo e gravadas nos 7 dias, e a distribuição por modo (22, 61 e 17%). São os mesmos números de `../entrevista/`, para não contradizer. O "41" de hoje ao vivo é o mesmo "41/100" da cota. "Atualizado às 14:32" também é exemplo.
- Na `entrevista/` as barras de "gravadas por dia" não somavam com a cota de hoje; aqui o dia "hoje" fecha em 41 ao vivo e 12 gravadas.
- **Texto novo**, que não está em `docs/mensagens/` nem em `docs/dialogos/`: "Quadro da Neide · Por dentro", "Quadro “Por dentro”", os rótulos "Segurança" e "Números", "tem teste", a legenda "o que o servidor mede" e os textos dos painéis. A fala "Desconfie com carinho." é o bordão da Neide, que já existe.
- **Desenho**: o quadro e seus cartões, o pino coral, a jarra da cota, os quadradinhos dos modos e a ficha de cabeça da Neide.
- **O papel da Neide** como dona do quadro é minha ideia; nada em `docs/historia.md` diz quem cuida da segurança.
- As fases de cada linha (1 Assembly; 2 a 5 SQL; 6 C, PHP e JS; 7 e 8 Agentes de IA) são minha leitura do texto de cada risco.

## Precisa de fonte ("a conferir")

- O `PainelDeStatus` hoje só entrega mediana e p95 por fase e a cota de IA. **Não existem** aprovação por tarefa, distribuição por modo nem gravadas × ao vivo por dia; os três gráficos exigem consultas novas sobre `progressos`, `tentativas` e as gravações do agente, sempre como contagem.
- O gráfico supõe que o p95 do SQL fica abaixo do corte de 5 s.
- Quadro de revisão, tarefa `md-3` a 17:51 e o relógio da cena: herdados de `../2026/LEIAME.md`, com as mesmas dúvidas daquele.
- Esta rodada foi conferida em Chrome com as fontes do projeto carregadas por `@font-face` (`public/fontes/` e `entrada/fontes/`) só no arquivo de teste; os HTML entregues seguem o contrato e só nomeiam as fontes.
- Os textos que vêm da cena (plaquinhas, relógio, letreiros) continuam em 13 px, como em `../2026/`. Tudo o que desenhei nas telas novas tem 14 px ou mais.

## Dúvidas de direção para o dono

1. **Conflito de documentos.** `docs/seguranca.md` (e o título do teste da linha 6) diz "na versão 1 não há corretor para essas fases", mas o `CLAUDE.md` diz que o jogo sai com as seis. O cartão 6 mostra o título do teste como está, palavra por palavra. Quando a fase de navegador sair, o título do teste e a tabela precisam mudar, e este cartão muda junto.
2. **Quadro pequeno na cena.** Ele ocupa 156 x 167 px num escritório de 1280. Fica discreto, como pedido, mas no desktop pode passar batido. Se quiser mais chamativo: aumentar, ou usar o "dias sem incidente" (`obj-dias`) como o objeto.
3. **Número de pontos.** O 17 aumenta o total para 17. Se preferir não mexer na lista, o quadro pode ser um sub-objeto da Neide (ponto 12), abrindo na fala dela.
4. **Abas.** "Segurança" e "Números" são abas do mesmo objeto. Alternativa: dois objetos, o quadro (segurança) e o painel de bordo (números), em dois pontos.
5. **Rodapé de privacidade.** A frase "nenhum jogador, IP, código ou resultado" é verdade para o `/status` real; confirmar que quer mantê-la na tela.
6. **Privacidade da aprovação por tarefa.** Tarefa com poucas tentativas identifica quase um jogador. Sugestão: esconder tarefa com menos de 10 tentativas na janela (mesma da `../entrevista/`).
7. **Teste de carga.** `docs/carga.md` ficou de fora desta tela (não estava no pedido). Quem quiser pode voltar como quinto cartão "medido".
8. **Linha 6 versus a tabela real.** Os mobile mostram as oito linhas inteiras (a `entrevista/` mostrava quatro).
