<?php

use App\Montador\CorretorAssembly;

return [

    /*
    | Arquivo com as fases e tarefas. Um único caminho: o padrão é
    | docs/tarefas.v2.json (30 tarefas, 3 etapas e testes escondidos); para voltar
    | ao arquivo antigo, basta mudar esta variável.
    */
    'tarefas_arquivo' => (function (): string {
        $caminho = (string) env('HELLO_TAREFAS_ARQUIVO', 'docs/tarefas.v2.json');

        return str_starts_with($caminho, '/') ? $caminho : base_path($caminho);
    })(),

    /*
    | Corretor de cada fase (número da fase => classe que implementa
    | App\Correcao\Corretor). Fase sem corretor devolve "erro" na tentativa.
    */
    'corretores' => [
        1 => CorretorAssembly::class,
    ],

    /* Quantidade de viagens entre épocas (a viagem N leva da fase N à N+1). */
    'viagens' => 5,
];
