# Telas v2 · escritório de 2005 (fundos do galpão, SQL)

Cinco telas e a cena, em ilustração chapada (formas simples, sem gradiente, sem sombra difusa). Base: `design/svg/quarto-2005.svg`, `dev-2005.svg`, `pc-2005.svg` e `tela-2005.svg`. Ficha e pontos: `docs/v2/escritorios/2005.md`.

## Arquivos

| Arquivo | Tamanho | Mostra |
| --- | --- | --- |
| `cena.svg` | 1280 x 800 | Cena inteira, sem interface. Cada objeto tocável é um `<g id="obj-...">` |
| `desktop-explorar.html` | 1280 x 800 | Dev junto à mesa, 3 objetos realçados, "Aqui perto", tarefa em curso (`sql-3`, etapa 1 de 3), feitas 2/5 |
| `desktop-conversa.html` | 1280 x 800 | Papo (mensageiro) aberto na conversa com a Marlene, `sql-3-demanda` + resposta + réplica |
| `desktop-porta.html` | 1280 x 800 | 5/5: porta aberta e acesa, boleto emoldurado na mesa, e-mail de fechamento (`sql-5-fim`) |
| `mobile-explorar.html` | 390 x 844 | Recorte que segue o dev, "Aqui perto" com alvos de 44 px |
| `mobile-conversa.html` | 390 x 844 | Pombal (e-mail) em tela cheia: `sql-3-e2`, com a tabela do anexo |

Escolha de tarefa: `sql-3` (A consulta lenta). Com 2/5 feitas, `sql-3` é a tarefa em curso, então explorar e conversa contam a mesma história. Duas telas de conversa para mostrar os dois canais da época: Papo (mensageiro) no desktop e Pombal (e-mail) no celular.

## Objetos da cena e o que cada um abre

| # | Id no SVG | Objeto | Tipo | Abre |
| --- | --- | --- | --- | --- |
| 1 | `obj-pc-dev` | PC do dev (monitor, gabinete escuro, post-its) | `editor` | Editor SQL |
| 2 | `obj-pc-marlene` | PC da Marlene (Pombal) | `canal` email | E-mails da Marlene e do Valadares |
| 3 | `obj-pc-dev` (janela do Papo na tela) | Mensageiro | `canal` mensageiro | Conversa com Gustavo, Anselmo, Marlene, Hello |
| 4 | `obj-celular` | Celular de plantão (tijolo com antena) | `canal` celular | Chamadas de `sql-4` e `sql-5` |
| 5 | `obj-impressora` | Impressora jato de tinta | `saida` | Última consulta impressa |
| 6 | `obj-servidor` | Armário do servidor com nobreak | `segredo` | Cabo de rede |
| 7 | `obj-janela-estoque` (etiqueta "KIT JANTAR: 1 un.") | Prateleira do kit | `lembranca` do estado | Vira "0 un." depois de `sql-4` |
| 8 | `obj-estante` (livro "MODELAGEM") | Estante | `guia` | Guia de SQL |
| 9 | `obj-calendario` | Calendário, 12 de junho | `calendario` | `feitas/5` |
| 10 | `obj-porta` | Porta (cadeado de papel `2/5`; aberta e acesa em 5/5) | `calendario` (saída) | `/viagem/4` |
| 11 | `npc-marlene` | Dona Marlene na janela do estoque | `npc` | Bordão |
| 12 | `npc-gustavo` | Gustavo, mesa do pinguim | `npc` | Bordão |
| 14 | `obj-boleto-emoldurado` (só em 5/5) | Boleto "pago uma só vez" | `lembranca` | Cartão do Final |
| 16 | `obj-caixas-panelas` | Caixas de panelas | `segredo` | "Mil panelas" (somem em 5/5) |

Extras sem número no plano: `obj-microondas` (em cima do armário, display "PIPOCA", gancho da piada da memória de receita), `obj-lcd-novo` (monitor LCD ainda na caixa, canon), `obj-mesa-dev`, `post-it-aposta`. O Seu Anselmo (13) e o Hello (15) só existem no Papo, como no plano.

## Falas dos NPCs

Reais, de `docs/mensagens/sql-3.json` e `sql-5.json`. Nada novo foi escrito.

- **Dona Marlene** (`sql-3-demanda`): "meu bem! a tela de PEDIDOS ABERTOS está lenta ... conserta antes que o telefone toque!!" e a réplica "você já viu?? então eu fico quieta / mentira, não fico. conserta logo!". Fechamento (`sql-5-fim`): "vinte avisos do banco ao mesmo tempo e só um valeu ... pago uma só vez".
- **Gustavo**: só aparece na cena e na lista de contatos. Visual: a aposta do café, que é de `sql-3-demanda`, virou post-it na parede ("aposta do café: índice em TUDO!").
- **Seu Anselmo** (`sql-3-e1`, usado só na faixa de rodapé): "Plano antes de índice."
- **Hello**: status "memória: 512 mega" (de `sql-3-fim`).

## O que é inventado

- Toda a composição da sala e a posição dos objetos; o desenho do Gustavo (moletom preto, fone no pescoço) e da Marlene (cardigã verde, coque, colar de pérolas). Marlene em verde vem da cor do contato (`#7CCB8A`), não de `historia.md`, que não descreve roupa.
- Piadas visuais: micro-ondas com display "PIPOCA" em cima do servidor, post-it da aposta, pinguim no gabinete do Gustavo, caixas "PANELAS" (a contagem "mil" fica para o segredo), o "LCD NOVO" ainda na caixa, "SAÍDA" sobre a porta.
- Textos de interface: "Ficar mais um pouco", "Responder depois", "Ver a mesa", "Ver os 16 pontos", "Porta aberta", "Boleto", "Ir para a tarefa".
- O boleto desenhado (moldura, "pago uma só vez"): sem banco, sem logotipo, sem código de barras.
- Nomes de programas: Papo e Pombal já existem no jogo (`resources/js/canais/2005/`). Nenhum nome ou marca real.

## Precisa de fonte ("a conferir")

- Servidor próprio da loja em armário com nobreak em 2005 (o plano já marca "provável").
- Ventilador de teto, monitor de tubo e LCD novo no mesmo escritório; adesivo de pinguim; celular de plantão com antena e tela pequena (formato do desenho).
- Impressora jato de tinta e calendário de parede com data marcada: comuns, mas sem fonte formal.
- Se o "chamar atenção" do mensageiro tinha som (canon na tela, não desenhado).

## Dúvidas de direção para o dono decidir

1. **Destino da porta.** O plano do escritório diz "2005 → 2015", mas `docs/dialogos/ponte_sql_md.json` pula 2015 e vai direto a 2026 (a versão 1). A tela de porta mostra "Atravessar a porta → 2015", como pede o `ESTILO.md`.
2. **Escala dos personagens.** O dev (de costas, em primeiro plano) é maior que os NPCs, que estão ao fundo, como numa casa de bonecas. Se o dono preferir todos do mesmo tamanho, a Marlene na janela fica pequena demais.
3. **Fontes.** Os HTML não carregam fontes; usam Space Grotesk, IBM Plex Mono e VT323 por nome, com fallback do sistema. Nas telas de 2005 a identidade fala em Tahoma/Verdana dentro da janela da época. Aqui os canais usam o chrome do jogo (cor da época só na barra). Decidir se o Papo e o Pombal devem trocar para Tahoma.
4. **Dois canais em dois tamanhos.** O desktop mostra o Papo e o celular mostra o Pombal. Alinhar quando o escritório tiver os dados reais.
5. **O painel "Aqui perto"** cobre o canto inferior direito da cena, incluindo parte da porta e a caixa do LCD.
