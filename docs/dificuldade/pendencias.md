# Pendências do conteúdo de dificuldade (asm, sql, md)

Parâmetros que o conteúdo precisa e que o servidor ainda não lê, ou comportamentos dos corretores que o conteúdo não pode corrigir. Nada aqui foi inventado nos JSONs: onde falta parâmetro, o valor ficou em 0 (padrão da fase) ou o desafio é só texto.

## Parâmetros sem chave no contrato ou sem ligação no servidor

- **asm `max_instrucoes_executadas`:** valores medidos (a referência passa, com metade do valor reprova): asm-1 4500, asm-2 180, asm-3 90, asm-4 80, asm-5 1400. O `validar.py` confere isso trocando a constante numa cópia de `app/Montador`. Depois do merge da main, `Restricoes` já lê a chave.
- **sql `comandos_maximos` e `tamanho_maximo`:** `Restricoes` já as lê, mas o README não as cita em `restricoes.sql`. Estão nos JSONs do Difícil (sql-1: 6 e 900; sql-3: 4 e 400; sql-4: 650; sql-5: 12 e 2600). Peço incluí-las no contrato do README.
- **md `passos`:** o teto da plataforma é 6, e os agentes gravados do md-4 e md-5 usam até 6. Não dá para reduzir para essas duas. md-1 a md-3 ficam em 0 (padrão), exceto md-3 (6).
- **md `cota_pedidos`:** a cota é por dia (`AGENTES_COTA_*`), não por tarefa. Fica 0 em todas.
- **md, desafios do Difícil são só texto:** não há parâmetro para impor prazo (md-1: caminho de no máximo 12 min), soma de passos (md-3) nem número de linhas (md-4).
- **Tentativas e pontos:** `max_tentativas_por_etapa` e `pontos_extra` são decisão do sistema de modos; valores sugeridos.

## Comportamentos dos corretores (não corrigidos aqui)

- sql-1: uma coluna FLOAT dá a mensagem genérica "A correção não conseguiu preparar o banco".
- sql-2: passa sem o desempate por nome; o teste não pega isso.
- sql-4: as variações com BEGIN/COMMIT ou FOR UPDATE também passam (o UPDATE com guarda basta).
- sql-5: a etapa 1 já passa nos testes da etapa 2; o mesmo vale para md-1 (etapa 1 passa o e3).
- asm: não definir DS também passa.
- Os testes não impõem a ordem das etapas; o editor deve recarregar `codigo_inicial` a cada etapa (suposição do conteúdo).
- md-2: a `solucao` de referência reprova a etapa 3 (já documentado em `docs/agentes.md`). A solução comentada deste conteúdo acrescenta os achados do diff de pagamento e passa. O segundo diff não aparece no JSON da tarefa.
- Os testes escondidos do md leem o TEXTO do jogador (analisadores estáticos), então o "ataque" é simulado por gravações.

## O que o `validar.py` não cobre

- `facil.testes_explicados` (campo opcional do README) não foi escrito: vale a frase padrão do servidor.
- A execução do Difícil no SQL usa a solução de referência (sem comentários), porque o limite de tamanho vale para o SQL do jogador.

- O texto didático (passos, erros, glossário) é conferido só quanto à estrutura e a não revelar a solução (limiar de 70% das linhas por passo); a qualidade pedagógica precisa de leitura humana e de teste com pessoas.
- O SQL só roda com a senha do banco descartável (`DESC_ENV` ou `DB_DESCARTAVEL_PASSWORD`).
