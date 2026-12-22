# Contas

Visitante e conta no mesmo registro de `jogadores`. O visitante é um `Jogador` sem e-mail e
sem senha; ao criar conta, o mesmo registro os recebe (`Cadastro`). `Entrada` confere a senha com
limite de tentativas, e `TrocaDeProgresso` resolve visitante com progresso entrando em conta que já
existe. Veja `docs/contas.md`.
