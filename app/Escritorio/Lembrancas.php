<?php

namespace App\Escritorio;

use App\Contas\Jogador;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;

/**
 * As lembranças das cinco primeiras épocas (a folha da Dalva, o disquete da Vânia, o crachá da Kelly, o boleto da
 * Marlene, o adesivo da Bia). Não há tabela: a lembrança existe quando a fase está fechada, isto é, quando as tarefas
 * dela estão concluídas em `progressos`. O Passeio não conta: lembrança vem de jogar. Nunca dá ponto.
 */
final class Lembrancas
{
    /** @var array<int, array{codigo: string, titulo: string}> */
    public const DA_FASE = [
        1 => ['codigo' => 'folha-dalva', 'titulo' => 'A folha do caderno da Dalva'],
        2 => ['codigo' => 'disquete-vania', 'titulo' => 'O disquete "hello.c, NÃO FORMATAR"'],
        3 => ['codigo' => 'cracha-kelly', 'titulo' => 'O crachá com o nome errado de propósito'],
        4 => ['codigo' => 'boleto-marlene', 'titulo' => 'O boleto quitado, emoldurado'],
        5 => ['codigo' => 'adesivo-bia', 'titulo' => 'O adesivo "Isso é um PR pequeno"'],
    ];

    public function __construct(private readonly CatalogoDeTarefas $catalogo) {}

    /** @return list<array{fase: int, codigo: string, titulo: string}> */
    public function de(Jogador $jogador): array
    {
        $feitas = Progresso::where('jogador_id', $jogador->id)->whereNotNull('concluida_em')->pluck('tarefa')->all();
        $lembrancas = [];

        foreach (self::DA_FASE as $numero => $lembranca) {
            $ids = array_map(fn ($t) => $t->id, $this->catalogo->fase($numero)->tarefas ?? []);
            if ($ids !== [] && array_diff($ids, $feitas) === []) {
                $lembrancas[] = ['fase' => $numero, ...$lembranca];
            }
        }

        return $lembrancas;
    }
}
