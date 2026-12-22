# hello.\*: contas

22 de dezembro de 2026

O jogo começa sem cadastro (visitante) e, quando a pessoa quiser, o mesmo registro de `jogadores` vira conta. Nada de e-mail é enviado.

## O que existe

| Rota | O que faz |
| --- | --- |
| `GET /conta/criar`, `POST /conta` | Criar conta. O visitante atual recebe nome, e-mail e senha no mesmo registro (tentativas e progresso ficam). Sem visitante, nasce uma conta nova |
| `GET /entrar`, `POST /entrar` | Entrar com e-mail e senha |
| `GET /entrar/escolher`, `POST /entrar/escolher` | Só aparece depois de a senha ser conferida, quando o visitante tem progresso e a conta já existe |
| `POST /sair` | Conta: sai e tudo fica no servidor. Visitante: só sai com `apagar=1`, e aí o jogador e o progresso são apagados |

Código em `app/Contas` (`Cadastro`, `Entrada`, `TrocaDeProgresso`, `ResumoDoProgresso`, `Email`) e telas em `resources/js/paginas/conta` e `resources/js/componentes` (menu, `ConfirmarSaida`).

## Entrar vindo de um visitante com progresso

Nunca há mescla em silêncio. Com a senha certa, a pessoa vê os dois resumos (tarefas, tentativas, cenas) e escolhe:

- **Manter a conta:** o visitante é apagado.
- **Manter o do visitante:** o registro do visitante assume nome, e-mail e senha (o hash é copiado) da conta, e a conta antiga é apagada com o que tinha. Nada é copiado de tabela em tabela, então tabelas novas com `jogador_id` e as pistas (guardadas por id no cache) seguem certas. Efeito: o id da conta muda e outros navegadores já logados precisam entrar de novo.

A escolha pendente fica na sessão (conta e visitante, nunca vindos do pedido), vale 10 minutos e só se o mesmo visitante continuar logado. Visitante sem progresso entra direto, e o registro vazio é apagado.

## Segurança

| Risco | Proteção | Teste |
| --- | --- | --- |
| Força bruta | 5 erros por e-mail+IP e 30 por IP em 15 minutos, depois disso até a senha certa é recusada. Um acerto zera o contador do par. Rotas com limite por minuto (20 para entrar, 10 para criar) | `ContasSegurancaTest` › força bruta |
| Enumeração no login | Mesma mensagem, mesmo status e mesmo redirecionamento para e-mail desconhecido e senha errada. O bloqueio vale também para e-mails que não existem. Sem conta, gasta-se um `Hash::check` com hash falso (tempo parecido). A tela de escolha só abre depois da senha | › enumeração de contas |
| Fixação de sessão | Id da sessão novo ao criar conta, ao conferir a senha, ao decidir a escolha, ao entrar e ao sair | › fixação de sessão |
| CSRF | Middleware do Laravel nas rotas de conta. O teste liga a verificação de verdade (o Laravel a pula em testes) e confere o 419 | › CSRF |
| Contas duplicadas | E-mail em minúsculas e sem espaços antes de validar e de buscar (o índice único do PostgreSQL diferencia maiúsculas). O índice único segura duas criações simultâneas | `ContasTest` |
| Senha | Hash bcrypt (cast `hashed`), de 8 a 72 caracteres (o bcrypt ignora o que passa de 72), nunca volta nas props nem nas respostas. Ao virar conta, o cookie "lembrar" do visitante é trocado |  |
| Apagar sem querer | `POST /sair` de visitante sem `apagar` é recusado no servidor, não só no botão | `ContasTest` › sair |

## Limitações conhecidas

- **Criar conta revela se o e-mail já existe.** Sem verificação por e-mail não há como esconder isso e ainda dizer à pessoa o motivo. A mensagem é neutra ("Não foi possível criar a conta com este e-mail. Se você já tem conta, entre."), e a rota tem limite por minuto, mas quem tentar muitos e-mails devagar descobre quais existem.
- **Não há verificação de e-mail.** O endereço não é confirmado: serve só para entrar.
- **Redefinição de senha: pendente.** Exige envio de e-mail (serviço de envio gratuito, tabela `password_reset_tokens`, tela e limite). Hoje quem esquece a senha perde o acesso, e as telas dizem isso. Também pendentes: trocar senha e e-mail, excluir a conta, ranking e a pontuação das pistas por conta.
- O limite de erros usa o cache do Laravel (`CACHE_STORE`). Atrás do proxy do Render o IP só será o do jogador com `trustProxies` configurado (infraestrutura, fora desta etapa), senão todos dividem o mesmo IP.
- Sair como visitante apaga o jogador, mas não as linhas de `usos_ia` (sem chave estrangeira), que continuam contando para a cota de IA.
- As telas das fases (tela cheia) não têm o menu de conta; a pessoa chega a ele pelo início.
