# v2: decisões em aberto, riscos e perguntas ao dono

Cada decisão tem a **recomendação** deste plano. Só o dono decide.

## Decisões

| # | Pergunta | Recomendação | Se for diferente |
| --- | --- | --- | --- |
| **D1** | Onde fica cada época: o canon (`historia.md`: laboratório de universidade, agência, galpão, coworking, escritório de produto) ou o do briefing ("garagem ou quarto de 1985")? | **Canon.** 1985 e 1989 no laboratório; o quarto de casa fica como cena de abertura e lembrança. O briefing sugeria garagem ou quarto; mudar isso reescreve a história de Dalva, Zilda e Aristides | Trocar 1985 por quarto ou garagem exige reescrever `asm-*` (memorando de CPD e telefone do cliente não cabem na garagem) |
| **D2** | O escritório **substitui** a tela atual da fase ou é uma **camada opcional**? | **Camada opcional**, com o editor e a mesa de hoje intactos. Padrão: escritório para quem entra pela primeira vez; "Ir direto ao código" sempre à mão; uma preferência guardada | Substituir fura a acessibilidade e o fluxo de quem só quer resolver a tarefa |
| **D3** | A viagem entre épocas: **automática** depois do fechamento, ou **por clique na porta**? | **Clique na porta**, que substitui o botão "Fechar a fase" de hoje (não é um comando digitado, como pede o `CLAUDE.md`). Cena automática 3 s depois só com "Pular" e `prefers-reduced-motion` | Automática tira o controle; sem porta, o escritório perde o fim |
| **D4** | Tecnologia de movimento: SVG com pontos de passagem (D), grade com tiles, isométrico ou ponto-e-clique? | **D (SVG com waypoints)** de `tecnologia.md`, com lista de objetos como plano B | Grade com tiles: GG e fora do custo zero de arte |
| **D5** | O dev **anda de verdade** ou só vai ao ponto clicado? | Anda entre waypoints em até 800 ms, com atalho de cancelar. Sem colisão | Sem andar (ponto-e-clique puro, C) economiza M, mas perde "se mover" do briefing |
| **D6** | Mais tarefas por fase: os "bicos" opcionais? | **Depois de E12**, um por fase, bônus e fora da contagem de 5 | Aumentar as 5 tarefas muda ranking, pontos e testes de todas as fases |
| **D7** | Idioma: manter só pt-BR ou traduzir parte? | pt-BR no jogo; **inglês só em status e README** | Tudo em inglês é GG |
| **D8** | Domínio próprio, verificação de e-mail e recuperação de senha? | **Não na v2.** Sem domínio não há e-mail confiável (`contas.md`). O `README` mostra a decisão | Se houver domínio, abre E-mail, verificação e recuperação |
| **D9** | O jogo pode ler o **relógio do dispositivo** (por exemplo, para "Pulso único" depois da meia-noite)? | **Não.** Tudo derivado de progresso e da data da conversa. Sem dado pessoal e sem leitura de relógio | Ler o relógio é inofensivo, mas muda a privacidade que o jogo promete |
| **D10** | O escritório de 2026 termina no Final? E a **parede de lembranças** vira parte do Final? | **Sim.** As cinco lembranças derivadas de `progressos` entram no início do Final, sem mudar `final.json` | Mexer no Final pede revisão de texto de `historia.md` |
| **D11** | Um **novo corretor** (Regex, HTTP, Git) entra na v2 ou fica para depois? | **Depois.** O escritório é a v2; corretor novo é v2.1 | Um corretor novo é G cada, com ataques na suíte |
| **D12** | ~~Entrevista técnica para recrutador~~ | **Cortada (29/12).** O README já explica o projeto; `/spec` e `/status` viram o objeto "Ver por dentro" do escritório de 2026 | Uma página dedicada ao recrutador destoa da ficção e duplica o README |
| **D13** | Trilha sonora gravada? | **Não.** Só síntese Web Audio, mudo por padrão | Gravada exige direitos, peso e tempo |
| **D14** | A parte "NPC com IA" entra? | **Não na v2.** Cota do Groq é do agente, e a injeção precisa de testes novos | Se entrar, cota própria e teste de injeção por NPC |
| **D15** | Repositório público e nome no GitHub (herdadas de `estrutura.md`) | **Público desde já**; resolver o nome | Privado muda o plano de custo zero (GitHub Pages) |
| **D16** | Posição do dev: guardar no servidor para continuar em outro aparelho? | **Não.** `localStorage` só; o progresso de verdade já vai para outro aparelho | Gravar posição gasta Neon e dá pouco |

## Riscos

| # | Risco | Chance | Impacto | Mitigação |
| --- | --- | --- | --- | --- |
| R1 | O escritório vira "mais uma tela" e o jogador pula com o atalho | Média | Médio | Dar valor no escritório: lembranças, segredos, reações dos NPCs ao último resultado. Medir a taxa do atalho no `/status` |
| R2 | A arte atual (cenas de viagem) não serve como mapa | Alta | Médio | E1 desenha só 1985 e mede; nada de 6 escritórios antes |
| R3 | Peso em celular fraco | Média | Alto | Orçamento de `tecnologia.md`, modo leve (lista e fundo estático) |
| R4 | Anacronismo ou marca real na cena | Média | Alto (é a graça do jogo) | Validador e revisão de fonte por objeto ("a conferir" em cada arquivo de escritório); nomes inventados |
| R5 | Escopo cresce (mais tarefas, corretores, idiomas) e a v2 não fecha | Alta | Alto | Fechar E12 antes de qualquer extra; todo extra tem "prioridade 2 ou 3" em `ideias.md` |
| R6 | Plano gratuito muda de regra (Render, Neon, Groq) | Média | Alto | Contêiner Docker e PostgreSQL padrão (já assim); vídeo no README |
| R7 | Conteúdo escondido vaza pelo escritório | Baixa | Muito alto | Lista fixa de campos, `VazamentoTest` varrendo a prop, regra de que NPC não dá pista |
| R8 | Dois escritórios com o mesmo defeito, em paralelo | Média | Médio | Motor congelado depois de E1; comparação com o vizinho na entrega |
| R9 | O Neon gasta horas de computação com marcos | Baixa | Médio | Lote, limite, teste de orçamento de consultas |
| R10 | A tela do escritório falha para quem usa leitor de tela | Média | Alto | Lista como caminho principal, testes de teclado e de `aria` |
| R11 | O número de pessoas reais citadas cresce e vira risco de fonte | Baixa | Médio | Mesma regra de hoje: cartão "Quem foi", fonte e `vivo` conferidos |

## Perguntas rápidas (sem recomendação própria, só o dono sabe)

- Qual época deve ser o **cartão de visita** do portfólio (a que aparece no README e no vídeo)? Sugestão: 2005 (SQL) pelo banco e pelo humor da Marlene, ou 1985 pela estética.
- O dono quer **mostrar o escritório em vídeo** no README (30 a 45 s por escritório)? Isso muda a ordem de entrega (E1 e E7 primeiro).
- Há **pessoas reais** que o dono quer homenagear nos cartões "Quem foi" de cada escritório? (Pelo `docs/dialogos/README.md`, cada uma precisa de fonte.)
