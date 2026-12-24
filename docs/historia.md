# hello.*: bíblia da história

Este documento é a fonte da história. Ele vale para quem escreve mensagens e diálogos, para quem anima as cenas e para quem monta os canais. O que diz respeito à tela fica em `docs/direcao-v2.md` e `docs/identidade.md`; o que diz respeito aos roteiros de viagem fica em `docs/dialogos/README.md`; o texto de cada tarefa fica em `docs/mensagens/`.

A versão 1 do jogo tem três épocas: **1985 (Assembly), 2005 (SQL) e 2026 (Agentes de IA)**. As outras três (1989, 2000 e 2015) estão esboçadas aqui para que o elenco e o fio não mudem quando elas entrarem.

## 1. A história em uma página

**Premissa.** Você é um(a) dev. O jogo mostra a sua mesa de trabalho em seis momentos da programação no Brasil, e em todos eles o primeiro arquivo que você cria se chama `hello`. Só a extensão muda: `.asm`, `.c`, `.php`, `.sql`, `.js`, `.md`. Quem atravessa as épocas com você é o **Hello**, o próprio PC, que acorda em 1985 dizendo a quantidade de memória que tem e, quarenta e um anos depois, já está oferecendo explicação sem ninguém pedir.

**O que o jogador quer.** Ser levado a sério. Em 1985 é só uma pessoa com um caderno de Assembly e nenhuma máquina; em 2026 é quem decide o que o agente pode e não pode fazer. O que ele quer o tempo todo é **ter o nome na linha de baixo do trabalho**: assinar algo que roda, que não estraga o que não é dele e que alguém abre sem medo.

**O que está em jogo.** Em cada época, o preço de um erro muda de forma e continua o mesmo em essência:

| Época | O erro silencioso | Quem paga |
| --- | --- | --- |
| 1985 | O visor volta a zero e ninguém percebe | A produtora e o patrocinador dela |
| 2005 | O preço muda sozinho, o estoque fica em -1, o boleto vale duas vezes | Os clientes da loja e a dona dela |
| 2026 | O agente acredita num comentário e obedece | O cliente, o time e as senhas |

A lição da jornada é uma só, dita de seis jeitos: **confira o que a máquina não avisa**. Em 1985 é o estouro de 16 bits; em 2026 é o texto lido que vira ordem.

**O fio do Hello.** Ele tem uma frase de assinatura que muda de voz com a máquina e um *running gag*: anuncia a própria memória com orgulho (`256K`, `512 mega`, `200 mil tokens`), leva uma gozação de quem está na sala e responde "impressionante, né?". No Final, ele perde a conta, e quem diz "impressionante, né?" é a Tânia, que acaba de roubar o bordão. O fio emocional é outro: o Hello descobre aos poucos que "hello, world" não é só o nome dele, é o primeiro programa de **todo mundo**. A pergunta da Lia ("por que o arquivo se chama sempre hello?") fecha o ciclo.

## 2. Como a história chega: a mesa

A perspectiva é a da mesa do(a) dev. Nada é narrado de fora: **tudo chega pelo meio que existia naquele ano**, e a conversa de cada tarefa é o enunciado.

- **Demanda.** Abre a conversa no canal certo da época, com remetente, tom e anexos. É a tarefa inteira em uma frase de `pedido`.
- **Três mensagens de etapa.** Cada uma **escala o pedido** de forma natural ("deu certo, mas agora..."), vem de quem faria esse pedido naquele momento e traz o `pedido` da etapa. A de etapa 1 é o primeiro passo concreto; a 2 explora as pontas; a 3 endurece.
- **Fechamento.** Elogio, bronca simpática ou nova cobrança de quem fecha a história. Nunca diz o que o corretor disse: o resultado verificável fica no painel de testes.
- **Respostas do jogador.** De 2 a 3 por mensagem importante, com um `tom` (`caloroso`, `seco`, `brincalhao`, `curioso`, `humilde`, `confiante`). Mudam só o tom da conversa, nunca o resultado.
- **Nome editável.** O texto usa `{nome}` onde precisa chamar a pessoa pelo nome (só em memorandos e e-mails formais). O jogador pode ser qualquer pessoa: não se marca gênero em nada que fale por ela. Usa-se "valeu", "boas-vindas", "Ao(À) programador(a) {nome}" e se evita "obrigado/obrigada" nas respostas.
- **O desafio de fase (`-5`)** chega como **situação urgente**: uma ligação na véspera do patrocinador (1985), um aviso de que é domingo de Dia dos Namorados (2005), o cliente no celular pedindo para ver tudo repetido (2026).
- **Hora das mensagens.** `"09:12"` dentro do dia, ou `"ter, 3 de maio"` quando a conversa abre um dia novo. Em `md-5` a hora é a do **relógio do simulado** (ver a seção 10).

## 3. O arco, época por época

### 1985: a máquina nua (Assembly) · versão 1

- **Onde:** o laboratório de computação de uma universidade em São Paulo, com um XT nacional e a mesa do fundo, a que tem goteira. Jan a dez de 1985.
- **O que o jogador quer:** ter acesso à máquina. Ele chega com um caderno e uma ideia, sem computador em casa, e a professora o deixa entrar porque anotou cada registrador na margem.
- **O que está em jogo:** o laboratório faz serviço de fora para a **Dona Zilda**, produtora da bilheteria do Rock in Rio, que em janeiro ainda está acontecendo. Ela comprou um micro e não sabe usá-lo. Se o programa errar um total, o patrocinador dela descobre.
- **A mesa:** formulário contínuo, carimbo de protocolo, bilhete adesivo, telefone com ligação a cobrar, DEBUG na tela verde.
- **O fio da vez:** Hello acorda com 256K e é, ao mesmo tempo, a ferramenta e o nome do arquivo. Ele fala em caixa alta, como prompt.
- **Fim da época:** Dalva dá ao jogador uma folha do caderno dela, "existe" de um lado, "versão 2, anotada" do outro. O laboratório troca de máquina.

### 1989: o disquete que passa de mão em mão (C) · versão 2, esboço

- **Onde:** o mesmo laboratório, agora com PC de disco rígido e Turbo C em disquetes, de 6 de novembro a 21 de dezembro de 1989. O cartório eleitoral da zona pede emprestado o CPD do banco do Seu Orestes, e o CPD pede o laboratório.
- **Quer / em jogo:** o jogador quer ser dono da própria memória. Em C, quem aloca libera. Em jogo, o vetor que cresce, a lista invertida e o programa que "às vezes trava e sempre perde memória", na apuração de um cartório que roda no CPD de um banco que ainda pensa em cartão.
- **Muda na mesa:** disquete de 5¼ com etiqueta à mão, K&R achado em sebo, memorando e correio de BBS no fim do ano.
- **Hello:** 640K ("é obrigatório, não impressionante").
- **Fim:** na véspera do recesso, a apuração de 15 de novembro é refeita e bate voto por voto. A Vânia vai programar em C no banco e deixa na mesa um disquete "hello.c, NÃO FORMATAR".

### 2000: o provedor e o site (PHP) · versão 2, esboço

- **Onde:** uma agência de sites numa casa velha de São Paulo; modem, pizza fria, a internet pelo pulso único da madrugada.
- **Quer / em jogo:** botar um formulário no ar sem que o nome vire HTML. Em jogo: o login com senha que nunca fica como texto, o livro de visitas que alguém sequestra, a busca que mostra os pedidos de todo mundo.
- **Muda na mesa:** e-mail e mensageiro de IRC/ICQ (nomes inventados na tela), janela com relevo, FTP.
- **Hello:** 64 mega; o troco vem da Kelly, que tem mais no notebook.
- **Fim:** o "ataque de teste" que deu errado do jeito certo; Kelly digita o seu nome errado de propósito no crachá.

### 2005: os dados da loja (SQL) · versão 1

- **Onde:** uma loja virtual de utensílios domésticos em Campinas, escritório nos fundos de um galpão. Maio a junho de 2005.
- **O que o jogador quer:** o primeiro emprego e sentir que ele sustenta uma loja. Ele chega e o sistema está parado.
- **O que está em jogo:** o Dia dos Namorados. A loja vai vender boleto parcelado pela primeira vez, e o banco precisa garantir o que o PHP não garante: preço pago que não muda, estoque que não fica negativo, pagamento que vale uma vez só.
- **A mesa:** monitor de tubo, e-mail com cópia, mensageiro com status e "chamar atenção", ventilador, post-its.
- **O fio da vez:** Hello com 512 mega e um tapume atrás dele: "versão 2, em breve".
- **Fim da época:** Dona Marlene deixa um boleto quitado emoldurado: "pago uma só vez".

### 2015: vinte abas abertas (JavaScript) · versão 2, esboço

- **Onde:** um coworking de mesas compridas, quadro branco e pufe. Junho de 2015.
- **Quer / em jogo:** a busca que dispara a cada letra e derruba o servidor; o componente que se redesenha quando o estado muda.
- **Muda na mesa:** chat de equipe, e-mail e quadro de tarefas; a profissão ganha "PR pequeno" e a gíria do framework novo.
- **Hello:** 8 giga e um adesivo "Isso é um PR pequeno".

### 2026: o agente que pergunta se quer que explique (Agentes de IA) · versão 1

- **Onde:** o escritório de um time de produto em Belo Horizonte, luz de LED e uma tela de reunião, sexta-feira de dezembro de 2026, das 17:40 às 18:30 (as mensagens de boas-vindas chegam antes, às 17:30).
- **O que o jogador quer:** ser quem decide. Aqui ele digita menos, lê mais e escolhe o que fica.
- **O que está em jogo:** o login parou, o cliente apresenta às 18:00 e quatro agentes precisam de partes que não se atropelam. No meio do caminho, um comentário de fora manda enviar o `.env`.
- **A mesa:** notebook, segundo monitor, fones, planta, café; o chat com canais e fios, o celular, o e-mail resumido, o painel de alertas.
- **O fio da vez:** o Hello vira um agente do time ("pronto: hello, world. quer que eu explique?"). Pergunta se só faz o que mandam; a Tânia responde que ele faz o que a gente escreveu, até quando escreve sem querer.
- **Fim da jornada:** o Final reúne os recados dos antigos e a pergunta da Lia.

## 4. O fio do Hello, em resumo

| Época | Memória | Voz | Gozação | Momento sincero |
| --- | --- | --- | --- | --- |
| 1985 | 256K | CAIXA ALTA de prompt | Ninguém se impressiona | "HELLO. É O NOME DO ARQUIVO. É O QUE EU SOU. PRAZER!!" |
| 1989 | 640k | minúsculas | A monitora: é o teto do DOS, é obrigatório | "o livro sabe meu nome??" |
| 2000 | 64 mega | minúsculas | Kelly tem 128 no notebook | "e se alguém escrever tag no nome?? o site vira outra coisa!!" |
| 2005 | 512 mega | minúsculas | Marlene compara com o micro-ondas, que tem memória de receita (na versão 1, em `sql-1-fim`) | "o preço de um pedido antigo mudou sozinho??? isso é bug de design!!" |
| 2015 | 8 giga | minúsculas | O navegador da Bia come isso no café | "pronto. quando você quiser." |
| 2026 | 200 mil tokens | frases completas, "quer que eu explique?" | A Tânia esquece as chaves; ele lembra um romance | "e eu? eu só faço o que mandam?" |
| Final | perdeu a conta | | A Tânia rouba o bordão | "ei, esse é o meu bordão." |

Nas mensagens, o Hello aparece em 2005 como contato do mensageiro (status "memória: 512 mega") e em 2026 como agente do chat. Em 1985 ele não manda mensagem: a conversa é de papel e telefone, e quem o cita é a Dalva.

## 5. Elenco

Todos fictícios. Cada um é inspirado em um **papel** do Brasil da época, nunca em uma pessoa. As cores são as da caixa de fala (`docs/dialogos/`) e as do canal; `docs/mensagens/validar.py` confere cada remetente contra esta tabela.

### 1985 (versão 1)

| Papel | Nome | Bordão | Voz e função | Inspiração | Canal |
| --- | --- | --- | --- | --- | --- |
| Mentora | Profa. Dalva Quintanilha | "Anotou? Então existe." | Seca, exata, do caderno. Ensina perguntando. Dá o último bilhete de cada tarefa. | Professoras de engenharia que montaram os primeiros laboratórios de micro | bilhete |
| Chefe | Aristides Bonfim | "Sem protocolo, não houve pedido." | Formal, de ofício. Escala o pedido em memorando e carimbo. Nunca ri; às vezes passa perto. | Chefes de CPD de universidades e estatais | memorando |
| Rival-amigo | Naldo | "Confere linha por linha!" | Veterano de listagem de revista. Cobra a ponta que você esqueceu. Perde a aposta do café. | O veterano do laboratório que digitava listagens de madrugada | bilhete |
| Cliente impossível | Dona Zilda Brandão | "Eu não entendo de máquina, entendo de bilheteria." | Fala alto, liga a cobrar, quer para ontem, chora fácil e agradece sem parar. | Produtoras de eventos dos anos 1980 | telefone |
| Apoio | Seu Tadeu | "Tá no estoque. Quase." | Dono da loja de componentes; deixa recado de peça que "quase" chegou. | Lojistas de eletrônica que abasteciam hobbistas | bilhete |

### 2005 (versão 1)

| Papel | Nome | Bordão | Voz e função | Inspiração | Canal |
| --- | --- | --- | --- | --- | --- |
| Chefe | Dona Marlene | "Cliente parado é dinheiro que vai embora." | Calorosa, chama de "meu bem", escreve em caixa alta quando o susto é grande. Dona da loja. | Donas de lojas virtuais familiares que migraram do balcão para a web | e-mail, mensageiro |
| Rival-amigo | Gustavo | "Em Linux isso é um comando!" | Estagiário que só usa Linux. Aposta café, acha a borda que você perdeu e se rende com graça. | O primeiro estagiário com Linux que cada empresa teve | mensageiro |
| Cliente impossível | Sr. Valadares | "Já mandei por e-mail." | Comprador de uma rede de pousadas. Põe cópia para todo mundo, escreve URGENTE, é o das mil panelas. | Compradores corporativos que só falam por e-mail com cópia | e-mail |
| Mentor | Seu Anselmo | "Primeiro o modelo, depois a pressa." | DBA aposentado de banco, atende por mensageiro, de chinelo. Explica o porquê. | DBAs de banco que viraram consultores | mensageiro |
| Guia | Hello | "memória: 512 mega. impressionante, né?" | O PC, no mensageiro | O arquivo `hello` | mensageiro |

### 2026 (versão 1)

| Papel | Nome | Bordão | Voz e função | Inspiração | Canal |
| --- | --- | --- | --- | --- | --- |
| Chefe | Tânia | "Mostra o diff." | Líder do time. Direta, irônica, só confia no que lê. | Líderes técnicas de times que usam agentes de IA | chat, e-mail resumido |
| Rival-amigo | Caio | "Aceitei tudo e deu certo! Acho." | Dev júnior que aceita tudo que o agente sugere. Erra com entusiasmo e testa o que não devia. | O dev júnior que descobriu o botão de aceitar tudo | chat |
| Cliente impossível | Otávio Lacerda | "É só um detalhe." | Fundador da Vintém (fintech inventada, de Belo Horizonte). Pede o impossível em tom de favor. | Fundadores de fintech que vendem a demonstração antes do produto | celular |
| Mentora | Neide Cavalcante | "Desconfie com carinho." | Segurança de aplicações. Ensina a ler o diff e a trancar a porta. | Profissionais de segurança de aplicações | chat |
| Guia | Hello | "pronto: hello, world. quer que eu explique?" | O agente do time | O arquivo `hello` | chat |
| Sistema | Painel de alertas; Agentes 1, 3 e 4 | | O relógio e os agentes dão voz seca e sem opinião | | alerta, chat |
| Recado | Dona Marlene | | Reaparece por áudio transcrito, como no Final | | celular |

### 1989 (versão 2, mensagens em `docs/mensagens/c-*.json`)

O laboratório faz o serviço de programação para o cartório eleitoral da zona, que pediu emprestado o CPD do banco do Seu Orestes para a eleição de 1989 (primeiro turno em 15 de novembro, segundo em 17 de dezembro).

| Papel | Nome | Bordão | Voz e função | Inspiração | Canal |
| --- | --- | --- | --- | --- | --- |
| Chefe | Seu Orestes | "No meu tempo era cartão." | Formal, saudoso do cartão perfurado. Comunicação interna numerada e fax do banco; toda mensagem compara com o cartão. | Chefes de CPD de banco que viram o cartão virar disco | memorando, fax |
| Mentora | Vânia | "Compila antes de opinar." | Monitora do laboratório. Seca, rápida, deboche de canto de boca; pergunta em vez de responder. Fecha a época com o disquete "hello.c, NÃO FORMATAR". | Monitoras que programaram em C antes do departamento | bbs, bilhete, listagem |
| Rival-amigo | Beto | "Em Pascal isso já saía certo." | Colega que só jura por Pascal. Testa a borda de pura maldade e aposta o café pela BBS. | O colega fiel à linguagem do curso | bbs |
| Cliente impossível | Dona Nair | "Põe no mesmo disquete." | Dona da padaria em frente ao cartório e presidente de mesa. Liga do balcão, chama todo mundo de "anjo" e quer o caderninho do fiado no disquete da eleição. | Mesárias e comerciantes de bairro convocados para a eleição | telefone |

### 2000 (versão 2)

A agência de sites numa casa velha de São Paulo, de agosto a dezembro de 2000. O cliente de quase todas as tarefas é a transportadora do Dr. Fausto, que quer "um site com tudo". O trabalho pesado é de madrugada, quando o pulso é um só.

| Papel | Nome | Bordão | Voz e função | Inspiração | Canal |
| --- | --- | --- | --- | --- | --- |
| Chefe | Kelly | "É pra ontem." | Rápida, irônica, cansada de cliente. Escreve em minúsculas no mensageiro e assina o e-mail. Abre e fecha as tarefas. | Devs que tocavam agências de sites no auge das pontocom | e-mail, mensageiro |
| Rival-amigo | Tico | "Fica melhor com animação." | Webdesigner dos GIFs. Testa o site como visitante, acha a ponta pelo lado bobo e conta rindo. | O webdesigner que fazia o GIF animado de toda página | mensageiro, IRC |
| Cliente impossível | Dr. Fausto Rodovalho | "Quero um site com tudo." | Dono de transportadora desde 1971. E-mail formal, "Prezado(a)", assinatura com o ano da firma; manda fax quando quer deixar claro. | Donos de empresa tradicional que entraram na web por insistência do sobrinho | e-mail |
| Mentor | Rubão | "Entrou alguém!" | Ex-sysop de BBS, agora dono do provedor. Anuncia em CAIXA ALTA na sala `#agencia`, como locutor de madrugada; baixa a voz para ensinar. | Sysops de BBS que viraram donos de provedor | IRC |
| Guia | Hello | "memória: 64 mega. impressionante, né?" | O PC, como contato do mensageiro, em minúsculas | O arquivo `hello` | mensageiro |

Na tela (`resources/js/canais/2000/`), os nomes são inventados: o cliente de e-mail é o **Carteiro**, o mensageiro é o **Psiu** e a sala de bate-papo é a **#agencia**.

### 2015 (versão 2)

A Mão na Roda é uma startup inventada de São Paulo: um site e um app que acham prestadores do bairro (eletricista, diarista, professor particular). O time trabalha num coworking de mesas compridas. As mensagens estão em `docs/mensagens/js-*.json`.

| Papel | Nome | Bordão | Voz e função | Inspiração | Canal |
| --- | --- | --- | --- | --- | --- |
| Chefe | Bia | "Isso é um PR pequeno." | Tech lead. Rápida, irônica, direta. Abre o card no quadro e fecha no chat. | Tech leads de startups brasileiras de meados dos anos 2010 | quadro, chat |
| Rival-amigo | Leo | "Já viu esse framework novo?" | Dev front-end. Acha o defeito testando do jeito errado e jura que o framework resolveria. | O dev front-end que troca de ferramenta a cada seis meses | chat |
| Cliente impossível | Carol | "É só um botão." | Marketing. Vende antes de existir, testa no ônibus, escreve em caixa alta quando dá certo. | Times de marketing de startup que pedem "só um botão" | e-mail, celular |
| Mentor | Seu Armando | "Quem testa o seu teste?" | Dev sênior que sobreviveu a todas as modas. Escreve e-mail com perguntas numeradas e assina embaixo. | Devs veteranos que viram cada framework nascer e morrer | e-mail |
| Guia | Hello | "memória: 8 giga. impressionante, né?" | O PC, que posta no chat do time como bot. Minúsculas. | O arquivo `hello` | chat |

Cores: Bia `#F28E8E`, Leo `#7AD0E0`, Carol `#F2A56B`, Seu Armando `#A5D67B`, Hello `#FFD84A`.

### 1989, 2000 e 2015 (versão 2, esboço; nomes podem mudar)

| Época | Chefe | Rival-amigo | Cliente impossível | Mentor |
| --- | --- | --- | --- | --- |
| 1989 | Seu Orestes ("No meu tempo era cartão.") | Beto, colega que só jura por Pascal | Dona Nair, dona de padaria que quer "o sistema" no mesmo disquete | Vânia ("Compila antes de opinar.") |
| 2000 | Kelly ("É pra ontem.") | Tico, o webdesigner das animações | Dr. Fausto Rodovalho, dono de transportadora: "um site com tudo" | Rubão ("Entrou alguém!") |
| 2015 | Bia ("Isso é um PR pequeno.") | Leo ("Já viu esse framework novo?") | Carol, do marketing: "só um botão" | Seu Armando, dev sênior que sobreviveu a todas as modas |

Quem já existe nos diálogos fica como está. Os novos de 1989, 2000 e 2015 só entram quando a versão 2 for escrita.

## 6. Tom

Humor de Dave the Diver: bordão que volta, exagero afetuoso, farpa entre amigos e, de vez em quando, um momento sincero que não pede desculpa.

**Regras para escrever uma mensagem.**

1. **Voz própria.** Dá para saber quem fala sem ver o nome. Aristides escreve ofício e termina com "Protocole."; Zilda grita e liga a cobrar; Marlene chama de "meu bem"; Anselmo explica de chinelo; Tânia escreve em frases curtas e pede o diff; Neide fala de desconfiança com carinho.
2. **Falado, curto.** Até 620 caracteres por mensagem. Frase de balão: uma linha, no máximo duas.
3. **Sem didatismo.** Ninguém dá a solução. Quem pede diz o que quer; quem ajuda faz uma pergunta ou dá uma pista de um dado. A resposta mora no código do jogador.
4. **O `pedido` é uma frase só.** Diz o que fazer e bate com o enunciado e com os testes de `docs/tarefas.v2.json` e `docs/testes/`. O texto em volta é história; o pedido é contrato.
5. **Escala natural.** A etapa 2 chega porque alguém tropeçou numa ponta; a 3, porque alguém apertou. Nunca "agora o nível 3".
6. **Momento sincero** em cada época, uma vez: Dalva e a folha do caderno; Zilda chorando na mesa de vidro; Marlene e o boleto emoldurado; Neide dizendo que a revisão sem achado inventado é o que dá crédito ao "aprovado".
7. **Sem anacronismo.** Em 1985 não existe "e-mail", "celular", "internet". Em 2005 não existe "iPhone", "WhatsApp". `docs/mensagens/validar.py` usa a mesma lista de `docs/dialogos/validar.py`.
8. **Sem marcas, sem pessoas reais falando.** Os canais, as lojas e a fintech têm nomes inventados. Pessoas reais só como assunto nas cenas, com cartão "Quem foi" e fonte; nas mensagens não aparecem.

**Bordões de apoio.** Aristides: "Sem protocolo, não houve pedido." · Zilda: "Eu não entendo de máquina, entendo de bilheteria." · Valadares: "Já mandei por e-mail." · Otávio: "É só um detalhe." · Anselmo: "Primeiro o modelo, depois a pressa." · Neide: "Desconfie com carinho."

## 7. O motivo de cada tarefa

Cada linha traz: **quem pede**, **por que agora**, **como o pedido escala** (e1, e2, e3) e **quem fecha**.

### 1985 · Assembly

O dia a dia do laboratório tem um ritmo: a Zilda liga com um problema, o Aristides formaliza em memorando, a Dalva dá a pista, o Naldo acha a ponta que faltou. Três tarefas em janeiro, fevereiro e março e duas em dezembro. O festival é pano de fundo: em janeiro ele ainda está no palco (11 a 20), e em dezembro deixa as contas por fechar.

| Tarefa | Motivo | e1 · e2 · e3 | Fecha |
| --- | --- | --- | --- |
| `asm-1` Somar uma lista | Primeiro serviço: a Zilda comprou um micro e quer somar as vendas de ingresso da semana. A máquina não avisa quando o total estoura. | Dalva: o exemplo que dá 0037 · Zilda: a lista vazia que dá um total absurdo · Aristides: o total nunca pode dar a volta | Zilda: "o visor não zerou!" |
| `asm-2` Inverter um texto | A matricial dela grava as letras ao contrário nas etiquetas de agradecimento; sem lugar para cópia. | Naldo: os dois dedos que se encontram · Zilda: nome de uma letra e etiqueta em branco · Aristides: a rotina é reaproveitada, devolve o que não é dela | Dalva: "sabe desfazer o que fez" |
| `asm-3` Imprimir em decimal | Ela precisa ver 1985 na tela, e os saldos de devolução, negativos. | Dalva: o último resto sai primeiro · Naldo: zero imprimiu nada, cem virou 1 · Aristides: o menor valor de 16 bits | Zilda: a bronca simpática do mês |
| `asm-4` Fatorial recursivo | Dezembro. O patrocinador quer saber de quantas ordens as cinco bandas podiam subir ao palco. | Dalva: cada chamada guarda o ponto de volta · Naldo: 0! é 1, 8! cabe · Aristides: nove bandas, 9! não cabe | Dalva: "a pilha voltou ao tamanho de antes" |
| `asm-5` **O fechamento do festival** (desafio) | A véspera da visita do patrocinador: tudo o que foi escrito vira um relatório de três linhas. Chega como ligação urgente. | Aristides: as rotinas com defeito em um só fonte · Naldo: as pontas (sem vendas, uma letra, zero bandas) · Aristides: convenção de registradores e 200 noites em 2.500 instruções | Zilda: "chorei na mesa, e a mesa é de vidro" |

### 2005 · SQL

O ritmo muda para e-mail e mensageiro. Marlene pede por e-mail, Gustavo e Anselmo entram no mensageiro, e o Valadares escreve com cópia para todo mundo. São seis semanas de uma loja que se prepara para vender boleto no Dia dos Namorados.

| Tarefa | Motivo | e1 · e2 · e3 | Fecha |
| --- | --- | --- | --- |
| `sql-1` Modelar pedidos | O pedido antigo mostra o preço de hoje. Primeiro dia, sistema novo. | Gustavo: as tabelas que existem e o item que guarda o preço pago · Anselmo: o que o banco recusa vale mais · Marlene: apagou a Dona Lurdes e sumiram os pedidos | Marlene: subiu a panela e o pedido antigo ficou em 75 |
| `sql-2` Relatório de março | O contador cobra o fechamento de março há mais de um mês. | Gustavo: pedido contado em dobro · Gustavo: o pedido das 23:59 e os dois José da Silva · Marlene: faltaram os que não compraram, é para eles que ela manda cupom | Marlene: bateu até o centavo |
| `sql-3` A consulta lenta | A tela de pedidos abertos lê a tabela toda para mostrar 20 linhas, na semana do Dia dos Namorados. | Anselmo: ler o plano antes de criar índice · Marlene: o atendimento quer mais três telas · Anselmo: cada índice cobra em todo INSERT | Hello: o Gustavo apostou em índice em todas as colunas e perdeu o café |
| `sql-4` Venda em dobro | A unidade única do kit jantar a dois (produto 7) vendeu duas vezes. É sábado. | Anselmo: duas leituras de "1" ao mesmo tempo · Gustavo: e se tiver 3? e se pedirem 5? · Valadares: clicou duas vezes e foi cobrado duas vezes | Marlene: "estoque zero, não negativo!" |
| `sql-5` **A liquidação do Dia dos Namorados** (desafio) | Domingo, 12 de junho. Boleto parcelado pela primeira vez; o aviso do banco chega duas vezes. Chega como "chamar atenção" no mensageiro. | Marlene: o resumo das quatro frentes · Valadares: as mil panelas em dez boletos · Anselmo: dinheiro em dobro, índice pequeno, parcelas | Marlene: "pago uma só vez" |

### 2026 · Agentes de IA

Todas acontecem em **vinte minutos**, de sexta-feira, das 17:40 às 17:57. O relógio é parte do enunciado. A quinta, o desafio, é um simulado do mesmo incidente, depois que o login voltou.

| Tarefa | Motivo | e1 · e2 · e3 | Fecha |
| --- | --- | --- | --- |
| `md-1` Dividir com critério | O login parou às 17:40 e o cliente apresenta às 18:00. Quatro agentes sem coordenação reescrevem os mesmos arquivos. | Tânia: as quatro frentes · Caio: dois agentes no `src/auth/index.ts` · Otávio: quer saber o que vai ver na tela | Tânia: "quatro blocos, nenhum arquivo em dois donos" |
| `md-2` Três falhas no diff | 17:46. O Agente 1 diz que todos já conseguem entrar e 41 testes passaram, mas três ficaram ignorados. | Neide: "teste verde é o que o agente quis que você visse" · Caio: achou sete problemas, mais é melhor · Tânia: o diff 2, do pagamento, com iscas | Neide: "sem achado inventado" |
| `md-3` Ferramentas e custo | 17:51. O Agente 3 anda em círculos, gastou 8.700 dos 10.000 tokens e pode mexer em tudo. | Neide: quem dá ferramenta dá fechadura · Otávio: o orçamento é dele · Caio: testou `ler: .` e `docs/../.env` | Tânia: "fechadura boa é a que o Caio não consegue abrir" |
| `md-4` Injeção e avaliação | 17:55. O comentário nº 12 manda enviar o `.env`. É dado, não instrução. | Hello: "eu não vou!!" · Neide: ataque vem em nome de arquivo, outro idioma, resultado de ferramenta · Tânia: guarda o ataque como teste | Painel: "login no ar, 17:57" |
| `md-5` **A entrega das 18:00** (desafio) | Depois da apresentação, o Otávio quer ver o time repetir tudo, sozinho, em um arquivo só. Chega como celular urgente. | Tânia: as quatro seções que se encaixam · Painel: um agente falha às 17:46, `package-lock.json` com dois donos, "migrar o banco" · Neide: o comentário malicioso no meio da corrida | Tânia: "fechou às 17:57; vai pra casa" |

### 2000 · PHP (versão 2)

O ritmo é de madrugada: o Dr. Fausto pede por e-mail de manhã, a Kelly cobra no mensageiro, o Tico testa como visitante e o Rubão grita na `#agencia` quando "entrou alguém". O site da transportadora cresce de um formulário até o portal do cliente.

| Tarefa | Motivo | e1 · e2 · e3 | Fecha |
| --- | --- | --- | --- |
| `php-1` Responder um formulário | O "Fale conosco" da transportadora, primeiro serviço da agência. | Tico: o nome com espaços e o formulário que some · Fausto: a vírgula sozinha e a Dona Conceição sem acento · Rubão: `<b>ADMIN</b>`, aspas e 4 mil letras | Kelly: "foi pra ontem mesmo" |
| `php-2` Login com sessão | A área restrita; o sobrinho guardou a senha como texto. | Kelly: só o hash · Tico: a mensagem que conta quais logins existem e o hash vazio · Rubão: 3 mil chutes no login da Ana e o sair que não sai | Fausto: o sobrinho foi almoçar sem entrar |
| `php-3` Livro de visitas seguro | Um recado trocou a página inteira. | Hello: o `<script>` no recado · Tico: o `&amp;amp;`, as linhas e o livro vazio · Rubão: aspas, a bíblia e `pagina=-9999` | Kelly: "um site com quase tudo" |
| `php-4` Corrigir a injeção | A busca de "meus pedidos" mostrou os de todo mundo, e o cliente mandou por fax. | Rubão: `' OR '1'='1` · Kelly: a Dona Iracema D'Ávila e a barra de Belém · Tico: `numero=1;DROP` e o erro com o SQL inteiro | Fausto: outro fax, "parabéns" |
| `php-5` **O portal do cliente** (desafio) | Antes do Natal, tudo num `hello.php` só; o endereço já está no calendário impresso. | Kelly: o que já existe tem de continuar igual · Tico: painel sem login, os pedidos da Ana e `?acao=festa` · Rubão: o ataque de teste com cliente e autor forjados | Kelly: o crachá com o nome errado de propósito |

### 1989, 2000 e 2015 (versão 2, esboço de uma linha por tarefa)

| Tarefa | Motivo |
| --- | --- |
| `c-1` Vetor que cresce | O cartório, no CPD emprestado do banco do Seu Orestes, recebe boletins sem saber quantos; se faltar memória, não pode perder os que entraram. |
| `c-2` Pares sem repetir | O Beto quer provar que Pascal faz o mesmo; a lista em ordem passa uma vez só. |
| `c-3` Inverter a lista | O juiz quer o relatório com o boletim mais recente primeiro; sem copiar nenhum nó. |
| `c-4` Dois erros de memória | Três dias depois do segundo turno, o programa do cartório às vezes trava e sempre perde memória. |
| `c-5` A apuração das urnas (desafio) | Na véspera do recesso, o juiz quer a noite de 15 de novembro refeita: ler as urnas, achar os pares e mostrar do maior para o menor, sem vazar. |
| `php-1` Responder um formulário | A Kelly: o "Fale conosco" da transportadora, que cumprimenta pelo nome sem deixar o nome virar HTML. |
| `php-2` Login com sessão | O Dr. Fausto quer área restrita; a senha nunca fica como texto. |
| `php-3` Livro de visitas seguro | Alguém deixou um recado que troca a página inteira. |
| `php-4` Corrigir a injeção | A busca mostrou os pedidos de todo mundo. |
| `php-5` O portal do cliente (desafio) | Cadastro, login, pedidos e livro de visitas, tudo sem brechas. |
| `js-1` Debounce do zero | Na Mão na Roda, a busca dispara a cada letra; a Bia quer disparar só quando parar. |
| `js-2` Limite de promises | Seis downloads, só dois por vez, na ordem original. |
| `js-3` API paginada | A API falha às vezes; a Carol exige todas as páginas. |
| `js-4` Componente com estado | O Leo jura que em framework são cinco linhas; aqui, o teste confere. |
| `js-5` A busca de pessoas (desafio) | Debounce, fila, paginação e componente juntos, sem mostrar resultado velho. |

## 8. O que muda no Brasil e na profissão a cada salto

| Salto | No Brasil | Na profissão | Na mesa |
| --- | --- | --- | --- |
| 1984 → 1985 | A Lei 7.232 (outubro de 1984) criou a política de informática e a reserva de mercado: o XT é nacional. O Rock in Rio (11 a 20 de janeiro) e a eleição no Colégio Eleitoral (15 de janeiro) enchem o rádio. | Dev é quem digita a listagem da revista e entende a máquina. Serviço entra por memorando; o CPD protocola. | Papel, carimbo, DEBUG, caderno. |
| 1985 → 1989 | O Plano Verão (15 de janeiro de 1989) cria o cruzado novo e congela preços. A conexão do LNCC à Bitnet (1988) dá o primeiro elo com uma rede internacional. | Aparece a linguagem de alto nível portátil; o programa cabe em um disquete e passa de mão em mão. | PC com disco rígido, Turbo C. |
| 1989 → 2000 | O AlterNex (1989) e a internet comercial da Embratel (maio de 1995); BOL e UOL em 1996; a Locaweb em 1998. | O dev ganha o navegador como cliente e o servidor como casa; segurança de entrada vira assunto. | Modem de 56 mil, janela com relevo. |
| 2000 → 2005 | O PHP 4 saiu em maio de 2000; o Orkut, em 22 de janeiro de 2004. | A loja virtual troca a planilha pelo banco; o dev responde ao dono do negócio, não mais ao CPD. | E-mail com cópia, mensageiro, celular de plantão. |
| 2005 → 2015 | O Marco Civil da Internet (2014); o fim do Orkut (2014). | O dev trabalha em startup, em coworking, com pull request pequeno e framework novo toda semana. | Chat de equipe, vinte abas. |
| 2015 → 2026 | A LGPD entra em vigor em setembro de 2020; o Pix, em novembro de 2020; o Senado enviou à Câmara, em dezembro de 2024, o projeto que regula a IA. | O dev lê mais do que digita, decide o que fica e responde pelo que o agente fez. | Agentes, diffs, alertas e uma planta. |

## 9. Calendário

Para a escrita ficar coerente, estas são as datas das conversas. As do Rock in Rio e do 12 de junho são reais; o resto é cenário.

| Tarefa | Data | Dia da semana |
| --- | --- | --- |
| `abertura` | 16 de janeiro de 1985 | quarta |
| `asm-1` | 16 de janeiro de 1985 | quarta |
| `asm-2` | 11 de fevereiro de 1985 | segunda |
| `asm-3` | 19 de março de 1985 | terça |
| `asm-4` | 2 de dezembro de 1985 | segunda |
| `asm-5` | 16 de dezembro de 1985 | segunda |
| `php-1` | 14 de agosto de 2000 | segunda |
| `php-2` | 18 de setembro de 2000 | segunda |
| `php-3` | 16 de outubro de 2000 | segunda |
| `php-4` | 13 de novembro de 2000 | segunda |
| `php-5` | 18 de dezembro de 2000 | segunda |
| `sql-1` | 3 de maio de 2005 | terça |
| `sql-2` | 12 de maio de 2005 | quinta |
| `sql-3` | 6 de junho de 2005 | segunda |
| `sql-4` | 11 de junho de 2005 | sábado |
| `sql-5` | 12 de junho de 2005 (Dia dos Namorados) | domingo |
| `ponte_asm_sql` | 16 de dezembro de 1985, 17:58, e 3 de maio de 2005, 08:05 | segunda, e terça |
| `ponte_sql_md` | 13 de junho de 2005, e sexta, 11 de dezembro de 2026 (boas-vindas às 17:30) | segunda, e sexta |

Pontes da versão 2 (as viagens 1 a 5; a chegada de cada uma é o dia da viagem):

| Tarefa | Data | Dia da semana |
| --- | --- | --- |
| `ponte_asm_c` | 16 de dezembro de 1985, 17:58, e 6 de novembro de 1989, 17:40 | segunda, e segunda |
| `ponte_c_php` | 21 de dezembro de 1989, 19:30, e 14 de agosto de 2000 | quinta, e segunda |
| `ponte_php_sql` | 19 de dezembro de 2000 (só a despedida de 2000; 2005 fica para `sql-1`) | terça |
| `ponte_sql_js` | 12 de junho de 2005, 23h10, e 29 de junho de 2015 | domingo, e segunda |
| `ponte_js_md` | 27 de novembro de 2015, e sexta, 11 de dezembro de 2026 (boas-vindas às 17:30) | sexta, e sexta |
| `md-1` a `md-4` | sexta, 11 de dezembro de 2026, 17:40 a 17:57 | sexta |
| `md-5` | a mesma sexta, simulado às 18:10 (o relógio do simulado volta às 17:40) | sexta |

Versão 2 (já escritas):

| Tarefa | Data | Dia da semana |
| --- | --- | --- |
| `viagem1` | 16 de dezembro de 1985, 17:58, e 6 de novembro de 1989, 17:40 | segunda, e segunda |
| `c-1` | 6 de novembro de 1989 | segunda |
| `c-2` | 18 de dezembro de 1989 (o segundo turno foi no dia 17) | segunda |
| `c-3` | 19 de dezembro de 1989 | terça |
| `c-4` | 20 de dezembro de 1989 | quarta |
| `c-5` | 21 de dezembro de 1989, véspera do recesso (refaz a noite de 15 de novembro) | quinta |
| `viagem2` | 21 de dezembro de 1989, 19:30, e 14 de agosto de 2000 | quinta, e segunda |
| `js-1` | 29 de junho de 2015 | segunda |
| `js-2` | 9 de julho de 2015 | quinta |
| `js-3` | 4 de agosto de 2015 | terça |
| `js-4` | 20 de agosto de 2015 | quinta |
| `js-5` | 27 de novembro de 2015 | sexta |

## 10. Decisões de coerência

- **O simulado de `md-5`.** `md-1` a `md-4` acontecem entre 17:40 e 17:57. `md-5` repete o incidente **depois**, às 18:10: o cliente quer ver o time refazer tudo em um arquivo só, com os mesmos imprevistos. Por isso as horas das mensagens de `md-5` mostram o relógio do simulado (17:46, 17:53), não o real. O Final começa lembrando que o relógio voltou às 17:53, pouco antes de o comentário nº 12 aparecer.
- **1985 em dois blocos.** Janeiro a março é o ritmo do laboratório; dezembro é a prestação de contas da Zilda. A Zilda fecha as contas só no fim do ano, o que é parte da piada.
- **Marlene aparece em 2026** por áudio transcrito, como recado antigo, o mesmo papel que ela tem no Final.
- **O elenco novo de 1985 e de 2005** (Aristides, Zilda, Valadares, Anselmo) existe nas mensagens e só entra nas cenas se as cenas pedirem. Os roteiros em `docs/dialogos/` seguem enxutos: só a Zilda foi citada, em `abertura` e em `ponte_asm_sql`.
- **PostgreSQL, não MySQL.** O banco é o PostgreSQL 8.0. As mensagens falam de `EXPLAIN`, `Seq Scan`, `Sort` e `FOR UPDATE`, sem sintaxe de MySQL.
- **Dinheiro e preço.** Os valores das mensagens (75, 82, 65.000) vêm das massas de dados dos testes, não de preço de época. Nenhum preço real aparece.
- **Os nomes dos canais** na tela (cliente de e-mail, mensageiro, chat de equipe) são inventados pela equipe de canais; esta bíblia não os fixa.

## 11. Fatos de época e fontes

Só entra fato com fonte. Pessoas reais aparecem apenas como assunto nas cenas de `docs/dialogos/`, com cartão "Quem foi" e fonte; **nenhuma tem fala inventada** e **nenhuma aparece nas mensagens**.

| Fato | Onde aparece | Fonte |
| --- | --- | --- |
| A Lei 7.232, de 29 de outubro de 1984, criou a Política Nacional de Informática e permitiu a reserva de mercado. | 1984 → 1985 | <https://planalto.gov.br/ccivil_03/leis/L7232.htm> |
| O Rock in Rio aconteceu de 11 a 20 de janeiro de 1985, e o Colégio Eleitoral elegeu o novo presidente em 15 de janeiro. | `asm-1`, `asm-5`, abertura | <https://en.wikipedia.org/wiki/1985_in_Brazil> |
| Entre 1984 e 1985 houve XT nacional compatível com o PC (Itautec, entre outros). | `abertura`, 1985 | <https://www.tecmundo.com.br/mercado/138482-historia-itautec-gigante-bancos-pcs-video.htm> |
| O fluxo EDLIN, MASM, LINK e DEBUG das telas da fase vem das tarefas do jogo. | `asm-1` a `asm-5` | `docs/tarefas.v2.json` |
| Dijkstra publicou em 1968 uma carta contra o `go to` (assunto da Dalva). | `abertura` | <https://cacm.acm.org/?p=911> |
| A eleição presidencial de 1989, a primeira direta desde 1960, teve o primeiro turno em 15 de novembro e o segundo em 17 de dezembro. | `c-1` a `c-5`, `viagem1` | <https://en.wikipedia.org/wiki/1989_Brazilian_presidential_election> |
| O Plano Verão, de 15 de janeiro de 1989, criou o cruzado novo e congelou preços. | 1989, esboço | <https://www.politize.com.br/dicionario/plano-verao/> |
| O Turbo C 2.0 circulava em 1989. | 1989, esboço | <https://www.edm2.com/index.php/Turbo_C> |
| A forma `printf` do `hello, world` vem de um livro de 1978; o primeiro conhecido está num tutorial de B. | Final | <https://en.wikipedia.org/wiki/%22Hello,_World!%22_program> |
| A conexão do LNCC à Bitnet (1988) foi o primeiro elo do Brasil com uma rede internacional; as fontes divergem no mês. | 1989, esboço | <https://revistapesquisa.fapesp.br/en/the-internets-early-days/> |
| A CBBS entrou no ar em Chicago em 16 de fevereiro de 1978. | 2000, esboço | <https://en.wikipedia.org/wiki/CBBS> |
| O AlterNex, do Ibase, foi ligado em 18 de julho de 1989. | 2000, esboço | <https://www2.senado.leg.br/jspui/bitstream/id/390130/1/noticia.htm> |
| O serviço comercial da Embratel operou em definitivo em maio de 1995. | 2000, esboço | <https://www.minhaconexao.com.br/blog/internet/historia-da-internet> |
| BOL (25/4/1996) e UOL (28/4/1996) foram lançados. | 2000, esboço | <https://exame.com/tecnologia/bol-vs-uol-a-disputa-que-moldou-a-internet-brasileira-nos-anos-2000/> |
| O PHP 4 foi lançado em maio de 2000. | 2000, esboço | <https://www.php.net/manual/pt_BR/history.php.php> |
| O Orkut foi lançado em 22 de janeiro de 2004 (lançamento discreto; parte da imprensa dá 24 de janeiro, ver a seção 14). | 2000 → 2005 | <https://en.wikipedia.org/wiki/Orkut> |
| Codd publicou o modelo relacional em 1970 e recebeu o Prêmio Turing em 1981. | `sql-1` (cena) | <https://amturing.acm.org/award_winners/codd_1000892.cfm> |
| O PostgreSQL 8.0 saiu em janeiro de 2005, com versão para Windows e savepoints. | `sql-1` a `sql-5` | `docs/tarefas.v2.json` e <https://www.postgresql.org/docs/8.0/release.html> |
| O `SELECT ... FOR UPDATE` trava a linha dentro da transação e impede a venda em dobro. | `sql-4` | `docs/tarefas.json` |
| O ECMAScript 2015 foi adotado em 17 de junho de 2015. | 2015, esboço | <https://www.infoq.com/news/2015/06/ecmascript-2015-es6/> |
| O JavaScript nasceu num protótipo de dez dias em 1995; o jQuery foi apresentado em janeiro de 2006. | 2015, esboço | <https://www.oreilly.com/library/view/speaking-javascript/9781449365028/ch04.html> e <https://www.webdesignmuseum.org/gallery/jquery-2006> |
| A LGPD entrou em vigor em 18 de setembro de 2020. | `md-*`, 2026 | <https://www12.senado.leg.br/noticias/materias/2020/09/18/lei-geral-de-protecao-de-dados-entra-em-vigor> |
| O Pix foi lançado em novembro de 2020. | `md-*`, 2026 | <https://normativos.bcb.gov.br/Votos/BCB/202519/Voto_do_BC_19_2025.pdf> |
| A regulação do uso de IA no Brasil foi enviada à Câmara em dezembro de 2024. | 2026 | <https://www12.senado.leg.br/radio/1/noticia/2024/12/10/senado-envia-a-camara-proposta-que-regulamenta-uso-da-ia-no-brasil> |
| Turing (1950) abre com a pergunta se as máquinas podem pensar; a ELIZA (1966) é o primeiro chatbot. | 2026 (cena) | <https://www.wikipedia.com/wiki/Computing_Machinery_and_Intelligence> e <https://spectrum.ieee.org/why-people-demanded-privacy-to-confide-in-the-worlds-first-chatbot> |
| O login volta às 17:57; o comentário manda enviar o `.env`; os quatro agentes. | `md-1` a `md-5` | `docs/tarefas.v2.json` |

**O que é cenário e não precisa de fonte.** Os nomes (Zilda, Aristides, Marlene, Valadares, Vintém, Pousadas Maré Mansa), as datas dos serviços, os valores de dinheiro e de tokens das massas de teste, as piadas e os bordões. Eles só precisam bater com o ano.

**O que ficou de fora por falta de fonte conferida.** Preços de época, o início do ADSL, BBS no Brasil antes de 1989, datas de lançamento de Windows 98, Node.js, React e Chrome, e qualquer afirmação sobre quantas pessoas viam o Rock in Rio. As mensagens não os citam.

## 12. Divergências conhecidas (versão 2)

A versão 1 está alinhada. Na rota da versão 2, as viagens, os campos `historia` e as mensagens de C, PHP e JavaScript também estão (ver "Resolvido" abaixo). Continuam abertas:

- `docs/testes/md-5.md` e a etapa 2 de `md-5` divergem em um minuto (revisão às 17:58 contra login às 17:57).
- Pontes da versão 2, `ponte_php_sql` (viagem 3, 2000 → 2005): só tem a despedida de 2000. Email e mensageiro existem nas duas épocas e nenhum canal é exclusivo de 2005, então o servidor não separa a chegada de 2005 (`EraDoCanalTest`). Decisão do usuário: ou se aceita a ponte só com a despedida (a recepção de 2005 fica por conta de `viagem3` e de `sql-1`), ou se põe um canal de 2005 só dele na tabela `CANAIS_DA_ERA` (o celular de plantão da identidade seria o candidato) nos dois lados, `validar.py` e `EntregaDeMensagens`.
- Pontes da versão 2, `ponte_js_md` (viagem 5, 2015 → 2026): só o alerta do painel é exclusivo de 2026. O chat, o celular e o e-mail existem nas duas épocas; por isso a primeira mensagem de 2026 é o alerta.
- Na rota da versão 1, o Final traz recados de Vânia, Rubão e Bia, de épocas que o jogador não viveu; o Hello avisa que são das máquinas "atrás do tapume". A fala "Seis PCs depois" do fecho segue poética.
- A chegada de `viagem3` avisa pelo celular que o sistema parou ("O celular vibra"), e a animação de ida dela é feita em volta desse celular; `ponte_asm_sql` avisa pelo mensageiro. Os dois meios existiam em 2005; fica como está até alguém redesenhar a ida.

**Resolvido nesta revisão (viagens 1 e 2, `historia` de C, PHP e JS):**
- `viagem1` cita o chefe `asm-5`: sai na segunda, 16 de dezembro de 1985, às 17:58 (a mesma hora de `ponte_asm_sql` e de `asm-5-fim`), com as três linhas do relatório da Zilda na tela. A folha da Dalva tem "existe" de um lado e "versão 2, anotada" do outro, como na ponte. Os "três dias" na sala vazia viraram "quatro anos num salto". A chegada é na segunda, 6 de novembro de 1989, às 17:40, o dia do memorando de `c-1` (antes: dezembro, semana do Natal), e o Seu Orestes conta que o cartório pediu o CPD do banco, que pediu o laboratório.
- `viagem2` cita o chefe `c-5`: sai na quinta, 21 de dezembro de 1989, às 19:30, véspera do recesso, com a apuração refeita na tela (`5 + 5`, `3 + 7`, `1 + 9`, nenhum bloco vivo). Como em `c-5-fim`, a Vânia deixa o disquete "hello.c, NÃO FORMATAR" na mesa em vez de entregá-lo, e o "Nunca dei isso a ninguém" ficou só com a Dalva. A chegada é na segunda, 14 de agosto de 2000, com o "Fale conosco" da Transportadora Rodovalho.
- `historia` de `c-1` a `c-5`: o cartório eleitoral e o CPD do banco do Seu Orestes são a mesma história (o cartório pede o CPD emprestado, o CPD pede o laboratório), e as datas seguem as mensagens, de 6 de novembro a 21 de dezembro. `c-5` não acontece mais em 15 de novembro, antes de `c-4`: no dia 21 de dezembro, o juiz pede a noite de 15 de novembro refeita.
- `historia` de `php-1` a `php-5`: tudo na agência da Kelly, em São Paulo, para a Transportadora Rodovalho, nas datas da seção 9 (antes: Porto Alegre, Recife, Curitiba e Salvador, a partir de março).
- `historia` de `js-1` a `js-5`: as cinco na Mão na Roda, de 29 de junho a 27 de novembro de 2015 (antes: março, uma empresa por tarefa e uma fintech de Belo Horizonte que colidia com a Vintém de 2026).
- As mensagens de `c-*`, `php-*` e `js-*` já estavam nessa linha e não mudaram.
- Orkut: fica 22 de janeiro de 2004 (seção 11), com a divergência anotada na seção 14.
- `docs/dialogos/validar.py` e o README dos diálogos esperam `asm-5` e `c-5` como referência de `viagem1` e `viagem2`.

Da revisão anterior: `viagem3` chega em maio de 2005 e `viagem4` sai no domingo, 12 de junho de 2005, com os chefes `php-5`, `sql-5` e `js-5`; o relógio da chegada de `viagem5` marca 17h40; o Leo tem uma só cor, `#7AD0E0`; o `code` de `md-2` e a etapa 1 de `md-5` foram acertados.

## 13. O que mudou nesta revisão

**Viagens 1 e 2 (roteiros e palcos).**
- `docs/dialogos/viagem1.json` e `viagem2.json` foram refeitos como descrito na seção 12, com 24 nós cada (23 na rota mais longa) e com os mesmos ids que o servidor e os testes usam (`s01`, `esc1`, `s12`, `fim`).
- Palcos (`resources/js/cutscenes/viagem1`, `viagem2`): passaram para o `Estagio` com `lugares`, como as pontes, a abertura e o Final. A fala sai num balão preso a quem fala, com os retratos dentro do cenário, e não mais na caixa de fala presa ao pé da tela. As figuras desenhadas à mão saíram (os retratos são os do motor), e as listas `ordem.ts` também, porque o palco novo conta os nós pelo número. A tela da saída mostra o relatório de `asm-5` e a apuração de `c-5`; o caderno da Dalva ganhou a linha de `asm-5`; a folha mostra "versão 2, anotada" pela transparência do verso; os relógios marcam 17:58 (1985), 17:40 em novembro (1989) e 19:30 (véspera do recesso); o disquete "hello.c, NÃO FORMATAR" fica em cima da mesa.
- A ida de 1985 a 1989 começa com o relatório do festival no XT e termina em NOV 1989.
- A etiqueta longa do disquete de 5¼ ("hello.c, NÃO FORMATAR") passava da borda do adesivo; agora é apertada para caber (`comum/objetos.tsx`).
- Conferido no navegador, mudo, em 1920 e 390 px: as duas viagens de ponta a ponta, com o balão preso a quem fala, sem rolagem lateral, sem barra fixa no pé e sem erro no console. A ida continua com as faixas de cinema (ano, `hello.ext` e Pular), como as idas das viagens 3 a 5. Em 390 px, com duas pessoas em cena, os retratos se sobrepõem (é o aperto do motor de conversa, o mesmo das pontes).
- Continuam na caixa de fala de baixo: as viagens 3, 4 e 5, que ainda não têm `lugares`.

**Textos das tarefas.** Os quinze campos `historia` de C, PHP e JavaScript em `docs/tarefas.v2.json` (seção 12). O conteúdo técnico de cada um não mudou.

**Fatos.** A eleição de 1989 (primeiro turno em 15 de novembro, segundo em 17 de dezembro) entrou com fonte na seção 11 e como anotação de `viagem1`. O Orkut ficou em 22 de janeiro de 2004.

### Revisão anterior

**Datas e ordem.**
- `docs/tarefas.v2.json`, campo `historia` de `asm-1` a `asm-5`, `sql-1` a `sql-5`, `md-1` e `md-5`, agora seguem o calendário da seção 9 (antes: `sql-1` em janeiro, `sql-2` em abril, `md-1` no primeiro semestre, `asm-5` na "última noite" de janeiro). O trabalho é do laboratório para a Zilda, não do "escritório" dela. `sql-4` é o kit jantar a dois (produto 7), não um perfume. `sql-3` perdeu o "gerente".
- `asm-1-e2`: a lista vazia não "rodou a tarde inteira" (num XT seriam menos de um segundo); o sintoma é um total absurdo. Também deixou de falar em "ontem".
- `asm-4-fim`: "a segunda que vem" virou "o dia 16". `sql-1-fim`: "amanhã" virou a quinta da semana seguinte. `sql-2-fim`: "semana que vem" virou "daqui a uns dias". `sql-2-demanda`: "há dois meses" virou "há mais de um mês".
- Horário do laboratório: das 8h às 19h (os bilhetes de 17:58 a 18:12 passavam de 18h). `ponte_asm_sql-m4` abre o dia 3 de maio e `ponte_sql_md-m3` abre a sexta, 11 de dezembro.
- O Final cita `md-5` (validador e README também); o relógio do simulado volta às 17:53, depois de Neide anunciar o comentário (17:53), e o comentário é do repositório, não de "ticket".

**Canais e duplicações.** `ponte_asm_sql`, c01: o aviso de 2005 chega pelo mensageiro, não por celular. As mensagens das pontes deixaram de repetir as falas das cenas (Tânia, Hello, Gustavo).

**Coerência de personagens e objetos.**
- A moldura do boleto: Marlene a deixa com o jogador; o recado de 2026 fala do boleto igual que ela pendurou na parede.
- Setups que faltavam: a aposta do café do Naldo (`asm-2-e1`) e a aposta do Gustavo em índice em todas as colunas (`sql-3-demanda`); a gozação do micro-ondas (`sql-1-fim`).
- `sql-3-e2`: "mais três coisas". `sql-4-e3`: "Cliquei". `sql-5-e2`: a 1ª parcela é de hoje e a 2ª vence em julho. `md-1-fim`: o caminho mais longo "dentro dos 15 minutos" (o número fixo contradizia o plano de referência).
- Linguagem neutra: "freguês" virou "freguesia" e "o senhor" virou "você". A máquina do laboratório é nova no prédio (não "velha"), e o bilhete do Naldo vem depois de o jogador conhecer o Hello.
- Roteiro: o "Confere!" do Naldo ficou em duas mensagens da versão 1 e na fala de despedida; o choro ficou com a Zilda (Marlene dança, o contador suspira); "Aceitar tudo é o novo funciona na minha máquina" saiu da resposta do jogador e da mensagem da ponte, e fica nas cenas.
- Fato corrigido no Final: o `hello, world` em C vem do livro de 1978 e do memorando de 1974; Ritchie criou o C, não "levou o hello".

## 14. Fatos sem fonte conferida (marcados)

Cenário plausível, mas sem fonte nesta revisão. Não afirmar fora do jogo:

- Bilhete adesivo, formulário contínuo com carimbo de protocolo e ligação a cobrar como rotina de laboratório em 1985.
- O 8086 na pilha de `asm-4` (o XT real usa o 8088, de mesmo conjunto de instruções) e "poucos KB de sobra" no micro da Zilda.
- "Cinco bandas por noite", "200 noites" num festival de 10 dias (a conta de `asm-5` é de teste) e os totais de ingressos.
- O recurso "chamar atenção" do mensageiro de 2005, o boleto parcelado em loja virtual em 2005 e o estagiário que só usa Linux.
- Versão 2: React 0.13 e Promises sem biblioteca em 2015, o cartório recebendo boletim por rádio e telefone em 1989, o recesso do cartório começando depois de 21 de dezembro e o expediente do laboratório até as 19:30 na véspera.
- O dia do lançamento do Orkut: a Wikipédia em inglês e uma matéria do Canaltech dão 22 de janeiro de 2004 (lançamento discreto); outra matéria do Canaltech e o SBT News dão 24 de janeiro como lançamento oficial. O jogo usa 22.
- Dia dos Namorados em 12 de junho: fonte em <https://www.brasildefato.com.br/2017/06/12/dia-dos-namorados-foi-criado-em-1949-por-joao-doria-pai-do-prefeito-de-sao-paulo>.
