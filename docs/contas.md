# hello.\*: contas

22 de dezembro de 2026

O jogo começa sem cadastro (visitante) e, quando a pessoa quiser, o mesmo registro de `jogadores` vira conta. O único e-mail que o jogo envia é o link de "Esqueci a senha".

## O que existe

| Rota | O que faz |
| --- | --- |
| `GET /conta/criar`, `POST /conta` | Criar conta. O visitante atual recebe nome, e-mail e senha no mesmo registro (tentativas e progresso ficam). Sem visitante, nasce uma conta nova |
| `GET /entrar`, `POST /entrar` | Entrar com e-mail e senha |
| `GET /entrar/escolher`, `POST /entrar/escolher` | Só aparece depois de a senha ser conferida, quando o visitante tem progresso e a conta já existe |
| `GET /senha/esqueci`, `POST /senha/esqueci` | Pede o link de troca de senha. A resposta é sempre a mesma, exista ou não a conta |
| `GET /senha/nova/{token}`, `POST /senha/nova` | Escolhe a senha nova com o link do e-mail |
| `POST /sair` | Conta: sai e tudo fica no servidor. Visitante: só sai com `apagar=1`, e aí o jogador e o progresso são apagados |

Código em `app/Contas` (`Cadastro`, `Entrada`, `TrocaDeProgresso`, `ResumoDoProgresso`, `Email`) e telas em `resources/js/paginas/conta` e `resources/js/componentes` (menu, `ConfirmarSaida`).

## Entrar vindo de um visitante com progresso

Nunca há mescla em silêncio. Com a senha certa, a pessoa vê os dois resumos (tarefas, tentativas, cenas) e escolhe:

- **Manter a conta:** o visitante é apagado.
- **Manter o do visitante:** o registro do visitante assume nome, e-mail e senha (o hash é copiado) da conta, e a conta antiga é apagada com o que tinha. Nada é copiado de tabela em tabela, então tabelas novas com `jogador_id` e as pistas (guardadas por id no cache) seguem certas. Efeito: o id da conta muda e outros navegadores já logados precisam entrar de novo.

A escolha pendente fica na sessão (conta e visitante, nunca vindos do pedido), vale 10 minutos e só se o mesmo visitante continuar logado. Visitante sem progresso entra direto, e o registro vazio é apagado.

## Esqueci a senha

1. A pessoa digita o e-mail em `/senha/esqueci`. A tela responde sempre "Se houver uma conta com este e-mail, mandamos um link…", com o mesmo status e o mesmo redirecionamento. O trabalho (procurar a conta, gravar o token, mandar o e-mail) roda depois de a resposta ser montada (`defer`). Com PHP-FPM, que fecha a conexão antes, o tempo também não denuncia se a conta existe; com o `artisan serve` do desenvolvimento a conexão só fecha no fim, e o tempo pode variar. Ainda não há `Dockerfile`: quando houver, usar PHP-FPM (ou equivalente que feche a conexão cedo).
2. Se a conta existe, nasce um token de 64 caracteres aleatórios. O banco guarda só o SHA-256 dele em `recuperacoes_de_senha` (com essa entropia um hash rápido basta e deixa buscar pelo índice). Um pedido novo apaga os anteriores: só o último link vale.
3. O link `/senha/nova/{token}` vale **30 minutos** e serve **uma vez**. Trocar a senha apaga o token, troca o `remember_token` e apaga as sessões abertas da conta em qualquer navegador; a pessoa entra de novo com a senha nova. Erro de digitação na senha nova não gasta o link.
4. Limites: 5 pedidos por IP a cada 15 minutos (depois, 429, que não depende de a conta existir) e 3 e-mails por endereço por hora (depois, a mesma resposta, mas nada é enviado). As rotas também têm 10 por minuto.

Código em `app/Contas/RecuperacaoDeSenha.php`, `EmailDeRecuperacao.php` e `Http/SenhaController.php`; telas `conta/EsqueciASenha` e `conta/NovaSenha`; e-mail em texto simples em `resources/views/emails/recuperacao.blade.php`.

### Envio de e-mail

- **Desenvolvimento e testes:** `MAIL_MAILER=log`. O e-mail vai para `storage/logs/laravel.log`, com o link. Nada sai da máquina.
- **Produção, custo zero: API HTTP, não SMTP.** O plano gratuito do Render bloqueia SMTP de saída nas portas 25, 465 e 587 desde setembro de 2025 ([aviso do Render](https://render.com/changelog/free-web-services-will-no-longer-allow-outbound-traffic-to-smtp-ports), [conexões de saída](https://render.com/docs/outbound-connections)). A conexão não falha na hora: fica esperando até estourar o tempo. Por isso o jogo já vem com o transporte `resend` do Laravel (pacote `resend/resend-php`), que manda pela API HTTP na porta 443. O plano gratuito do Resend é **sugerido, não testado**: nenhum e-mail de verdade foi enviado nesta etapa. Confira no site dele, antes de criar a conta, que o plano grátis continua sem cartão. No painel do Render:

  ```
  MAIL_MAILER=resend
  RESEND_API_KEY=<chave da API do Resend>
  MAIL_FROM_ADDRESS=<remetente de um domínio verificado no Resend>
  MAIL_FROM_NAME="hello.*"
  ```

  O remetente precisa ser de um domínio verificado. Sem domínio próprio, o Resend só entrega para o e-mail do dono da conta, o que serve para testar e não serve para os jogadores. A chave é segredo: só no painel do Render, nunca no repositório.
- Se o jogo sair do Render, qualquer SMTP grátis serve só mudando as variáveis (`MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`).
- O e-mail sai na própria requisição (o plano gratuito não tem worker), depois da resposta. Se o serviço estiver fora do ar, o erro vai para o log e a pessoa pode pedir de novo.

## Segurança

| Risco | Proteção | Teste |
| --- | --- | --- |
| Força bruta | 5 erros por e-mail+IP e 30 por IP em 15 minutos, depois disso até a senha certa é recusada. Um acerto zera o contador do par. Rotas com limite por minuto (20 para entrar, 10 para criar) | `ContasSegurancaTest` › força bruta |
| Enumeração no login | Mesma mensagem, mesmo status e mesmo redirecionamento para e-mail desconhecido e senha errada. O bloqueio vale também para e-mails que não existem. Sem conta, gasta-se um `Hash::check` com hash falso (tempo parecido). A tela de escolha só abre depois da senha | › enumeração de contas |
| Fixação de sessão | Id da sessão novo ao criar conta, ao conferir a senha, ao decidir a escolha, ao entrar e ao sair | › fixação de sessão |
| CSRF | Middleware do Laravel nas rotas de conta. O teste liga a verificação de verdade (o Laravel a pula em testes) e confere o 419 | › CSRF |
| Contas duplicadas | E-mail em minúsculas e sem espaços antes de validar e de buscar (o índice único do PostgreSQL diferencia maiúsculas). O índice único segura duas criações simultâneas | `ContasTest` |
| Senha | Hash bcrypt (cast `hashed`), de 8 a 72 caracteres (o bcrypt ignora o que passa de 72), nunca volta nas props nem nas respostas. Ao virar conta, o cookie "lembrar" do visitante é trocado |  |
| Recuperar senha | Resposta idêntica com e sem conta; token de uso único guardado só como SHA-256; validade de 30 minutos; pedido novo invalida o anterior; senha nova derruba sessões e "lembrar"; 5 pedidos por IP em 15 min e 3 e-mails por endereço por hora | `RecuperarSenhaTest` |
| Apagar sem querer | `POST /sair` de visitante sem `apagar` é recusado no servidor, não só no botão | `ContasTest` › sair |

## Limitações conhecidas

- **Criar conta revela se o e-mail já existe.** Sem verificação por e-mail não há como esconder isso e ainda dizer à pessoa o motivo. A mensagem é neutra ("Não foi possível criar a conta com este e-mail. Se você já tem conta, entre."), e a rota tem limite por minuto, mas quem tentar muitos e-mails devagar descobre quais existem.
- **Não há verificação de e-mail.** O endereço não é confirmado: serve só para entrar.
- **Recuperar senha existe (veja acima).** Ainda pendentes: trocar senha e e-mail estando logado e excluir a conta.
- O link de troca vai na URL (`/senha/nova/{token}`). A página não carrega nada de fora e a `Referrer-Policy` do site não manda o caminho para outros domínios, mas o link fica no histórico do navegador até ser usado ou vencer.
- O limite de erros usa o cache do Laravel (`CACHE_STORE`). Atrás do proxy do Render o IP só será o do jogador com `trustProxies` configurado (infraestrutura, fora desta etapa), senão todos dividem o mesmo IP.
- Sair como visitante apaga o jogador, mas não as linhas de `usos_ia` (sem chave estrangeira), que continuam contando para a cota de IA.
- As telas das fases (tela cheia) não têm o menu de conta; a pessoa chega a ele pelo início.
