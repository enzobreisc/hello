<?php

return [

    /*
    | Arquivo com as fases e tarefas. Um único caminho: para trocar de
    | docs/tarefas.json para docs/tarefas.v2.json, basta mudar esta variável.
    */
    'tarefas_arquivo' => (function (): string {
        $caminho = (string) env('HELLO_TAREFAS_ARQUIVO', 'docs/tarefas.json');

        return str_starts_with($caminho, '/') ? $caminho : base_path($caminho);
    })(),

    /*
    | Corretor de cada fase (número da fase => classe que implementa
    | App\Correcao\Corretor). Fase sem corretor devolve "erro" na tentativa.
    | A etapa 2 registra o Assembly aqui.
    */
    'corretores' => [
        // 1 => App\Montador\CorretorAssembly::class,
    ],

    /* Quantidade de viagens entre épocas (a viagem N leva da fase N à N+1). */
    'viagens' => 5,

    /*
    | Fases que existem no jogo, em ordem. Versão 1: Assembly (1), SQL (4) e
    | Agentes de IA (6). Versão 2: HELLO_FASES_ATIVAS=1,2,3,4,5,6.
    */
    'fases_ativas' => array_map('intval', array_filter(explode(',', (string) env('HELLO_FASES_ATIVAS', '1,4,6')))),

    /*
    | Quando duas fases ativas não são vizinhas, a viagem entre elas é uma ponte
    | (docs/dialogos/<id>.json). Chave "de-para" com os números das fases.
    */
    'pontes' => [
        '1-4' => 'ponte_asm_sql',
        '4-6' => 'ponte_sql_md',
    ],
];
