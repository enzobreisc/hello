<?php

namespace App\Escritorio;

use App\Contas\Jogador;
use App\Jornada\CatalogoDeTarefas;

/**
 * A prop da página /conquistas: o catálogo inteiro de selos (Conquistas::REGRAS) e de lembranças (Lembrancas::DA_FASE),
 * cada um com `ganha`. Lista fixa de campos: a regra de cada selo (marcos, tarefas, pistas) fica no servidor e nunca
 * vai ao navegador, porque é spoiler e porque quem decide é o servidor. Só lê: a leitura nunca grava.
 */
final class PainelDeConquistas
{
    public function __construct(private readonly Lembrancas $lembrancas, private readonly CatalogoDeTarefas $catalogo) {}

    /**
     * @return array{selos: list<array{codigo: string, titulo: string, fase: int, ano: int|null, ganha: bool}>, lembrancas: list<array{codigo: string, titulo: string, fase: int, ano: int|null, ganha: bool}>}
     */
    public function para(?Jogador $jogador): array
    {
        $ganhos = $jogador === null ? [] : Conquista::where('jogador_id', $jogador->id)->pluck('codigo')->all();
        $lembradas = $jogador === null ? [] : array_column($this->lembrancas->de($jogador), 'codigo');

        $selos = [];
        foreach (Conquistas::REGRAS as $codigo => $regra) {
            $selos[] = ['codigo' => $codigo, 'titulo' => $regra['titulo'], 'fase' => $regra['fase'], 'ano' => $this->ano($regra['fase']), 'ganha' => in_array($codigo, $ganhos, true)];
        }

        $lembrancas = [];
        foreach (Lembrancas::DA_FASE as $fase => $l) {
            $lembrancas[] = ['codigo' => $l['codigo'], 'titulo' => $l['titulo'], 'fase' => $fase, 'ano' => $this->ano($fase), 'ganha' => in_array($l['codigo'], $lembradas, true)];
        }

        return ['selos' => $selos, 'lembrancas' => $lembrancas];
    }

    private function ano(int $fase): ?int
    {
        return $this->catalogo->fase($fase)?->ano;
    }
}
