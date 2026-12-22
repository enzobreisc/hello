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
];
