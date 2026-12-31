# Revisão visual e de acessibilidade · 2000 (agência de sites, PHP)

Conferido no navegador (escritório ligado com `HELLO_ESCRITORIO=1`), sempre mudo, a 390 e a 1440 px, com 0/5, 2/5 e 5/5 tarefas (5/5 com o e-mail da Kelly lido, para a porta abrir), contra as telas desta pasta e contra o 1985. Teclado conferido a 1440 px: Tab (HUD, depois os objetos), setas (Carteiro, Pizza, PC, Porta e de volta), Enter no PC (leva ao editor da tarefa), `1`..`9` e Esc.

| Achado | Correção ou decisão |
| --- | --- |
| O "novo" do "Aqui perto" saltava para o canto de cima da tela (mesma classe `.esc-selo` do selo de som). Vale para as seis épocas. | **Corrigido** em `escritorio.css`, com teste (ver `2005/REVISAO.md`). |
| Textos da arte com contraste baixo: "(vazio)" na prateleira (3,1:1), "PIZZA" na caixa (3,8:1) e "NEW!" na camiseta do Tico (4,2:1). | **Corrigidos** na arte (`#D9D2C4`, `#9A3208`, `#8F2F06`, todos acima de 4,5:1) em `cena.svg` e nas telas; `Arte2000.tsx` regerado. Teste de contraste. |
| A pílula "Modem (#agencia)" cobria o balão "ENTROU ALGUÉM!" do Rubão (a área do modem começava no balão). | **Corrigido** no JSON: a área do modem começa em y 692 (antes 676), o rótulo sobe só até a cauda do balão. |
| A descrição da porta dizia "trancada" e o leitor de tela acrescentava "Aberta" em 5/5. | **Corrigido** no JSON (a descrição vale nos dois estados). Teste. |
| A 390 px o rótulo "Porta da casa" fica cortado na borda direita do recorte. | **Motor** (pílula presa ao recorte). O PC e a porta aparecem juntos na tela inicial, o que é o certo. |
| Alvos de toque a 390 px (0/5 e 5/5): todos com 44 px ou mais; a pizza (56 x 53 na cena) fica no mínimo imposto pelo motor. | Nada a corrigir. |
| Crachá em 5/5 aparece em cima da mesa e o nome errado ("DEVV" para "Dev") vem do motor; "Aqui perto" lista o Crachá. | Confere com `desktop-porta.html`. |
| Texto dentro da arte tem 13 px no desenho, mas a cena é escalada (~11 px a 1440 px, ~9 px a 390 px). | **Decisão do dono** (igual a 2005). |
