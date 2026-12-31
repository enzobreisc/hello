# 1985 · Revisão visual e de acessibilidade

Conferido no navegador (Chrome), **mudo**, em 390 x 844 (celular, toque) e 1440 x 900, com 0/5, 2/5 e 5/5 tarefas (5/5 com o fechamento lido, que é quando a porta abre), contra as telas aprovadas desta pasta. Teclado conferido com Tab, setas, Enter, 1..9 e Esc. O que é do motor (`motor/`, `Escritorio.tsx`, `app/Escritorio/`) só foi listado.

## Corrigido (arte, CSS da época e JSON da época)

| # | Achado | Correção |
| --- | --- | --- |
| 1 | **ENZ-232**: a cena desenhava ~530 nós de DOM por estado (meta 300). | `tools/escritorio/gerar-cena.mjs` agora junta `rect` e `circle` de mesma cor num único `path` (só quando nenhuma forma pintada no meio encosta na peça, então a ordem de pintura não muda), troca ladrilhos do piso por dois `path` e tira os `<g>` sem atributo. Resultado: **287 / 289 / 295** nós (janeiro, março, dezembro), mesmo desenho (comparei os PNG antes e depois: só ~360 pixels de 1 milhão mudam, os cantos de 1 px de raio dos retângulos). O teste de peso do 1985 caiu de 600 para 300. `<use>`/`<defs>` ficaram de fora: o contrato E9 proíbe `<use>` na arte. |
| 2 | O rótulo "Impressora" cobria a plaquinha "Aristides" desenhada logo acima. | `escritorio1985.css`: o rótulo da impressora desce para baixo do objeto. |
| 3 | No celular, com 5/5, o rótulo "Folha do caderno" saía da tela pela esquerda ("lha do caderno"). | `escritorio1985.css`: só no celular, o rótulo desce, alinha à esquerda e não esbarra no do telefone. |
| 4 | A última linha do formulário contínuo ("ROCK IN RIO 85") passava dos furos de trator (o "5" ficava sob os furos). | `desktop-porta.html`: começa 2 px mais à direita e `textLength` de 102 para 94 (acaba antes dos furos). |
| 5 | O Passeio (Hello) abre na tela do XT, mas não havia nada desenhado ali: o contorno âmbar ficava sobre um pedaço vazio da tela. | O gerador acrescenta uma etiqueta "Hello" (verde de fósforo, 13 px) no canto da tela, dentro da área do objeto `obj-passeio` (como o 1989 já fazia). Estática: aparece mesmo nas tarefas sem Passeio, o contorno só nas que têm. |
| 6 | "plim." (papel `#F2F0E8` sobre o linóleo `#7E6D50`) dava contraste 4,4:1, abaixo de 4,5:1 para texto de 13 px. | Cor do texto `#FFFFFF` (5,0:1), nos cinco arquivos da pasta. |

## Conferido, sem defeito

| Item | Resultado |
| --- | --- |
| Alvos de toque no celular | Todos os botões (objetos, "Aqui perto", "Ir direto ao código", Mesa, som) têm 44 px ou mais; os objetos de área pequena (telefone) usam o mínimo de 44 px do motor. |
| Texto cortado ou cobrindo a porta | Nenhum texto da arte tem menos de 13 px (teste novo). Nada cobre a porta; o cartaz "PROTOCOLO PENDENTE" cabe nela. |
| Teclado | Tab: "Ir direto ao código" primeiro e depois os objetos na ordem do número (1..12). Setas: todos os objetos são alcançáveis a partir do computador (conferi a geometria, antes e depois do fechamento). Enter abre a mesa (modal, o Tab fica preso nela), Esc fecha e devolve o foco ao objeto que abriu. 1..9 selecionam o objeto do número. |
| Leitor de tela | Cada botão de objeto tem nome + descrição + estado + mensagens novas; a cena é um SVG decorativo. A ordem do DOM é a do número do objeto. |
| "Aqui perto" x cena | Em 0/5, 2/5 e 5/5 a lista traz os objetos do ponto do dev (computador, telefone, impressora/passeio/folha), todos com contorno na cena. |
| Contraste da arte | Texto de papel/tinta e verde sobre preto: acima de 4,5:1. |

## Decisão do dono

| Item | Observação |
| --- | --- |
| Impressora com `AX=0037` em 0/5 | A tela aprovada de janeiro mostra uma saída já impressa antes de o jogador executar qualquer coisa. Mantive o aprovado. Trocar por papel em branco em janeiro? |
| Etiqueta "Hello" sempre desenhada | Fica na tela do XT mesmo nas tarefas sem Passeio. Esconder quando a tarefa não tem Passeio exigiria variar a arte por tarefa (o motor não passa isso à arte). |
| Mural destacado em 2/5 | O mural aparece com contorno e "novo" (mensagem não lida) sem estar em "Aqui perto" no ponto do computador. É regra do motor (destaca quem tem mensagem nova), então só listo. |

## Do motor (não toquei)

- Em 5/5 no celular, o cartão "Atravessar a porta" empurra "Ir direto ao código" e "Mesa" para fora da primeira tela (ficam abaixo dos 844 px, sem rolagem da página).
- A caixa "Da próxima vez, ir direto ao código" da mesa tem o `input` com 20 x 20 px; o toque depende do rótulo.
