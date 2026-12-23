<?php

namespace App\Contas;

use App\Jornada\CatalogoDeTarefas;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * O ranking, lido de `progressos`. Só conta o que o servidor corrigiu: tarefas das fases que têm corretor
 * em `config('hello.corretores')` (a versão 1). Fases que rodam no navegador não entram.
 *
 * Quem aparece: jogadores com ao menos uma tarefa concluída sem ajuda e que não pediram para ficar de fora.
 * Pontos e tarefas: soma de `progressos.pontos` (que já traz o multiplicador do modo e o desconto das pistas)
 * e contagem das tarefas concluídas SEM ajuda. Tarefa com solução vista (`com_ajuda`) não conta nem pontos nem tarefa.
 *
 * Desempate, nesta ordem: mais pontos, mais tarefas, quem concluiu a última tarefa mais cedo (quem chegou
 * primeiro à pontuação) e, por fim, o jogador mais antigo (id), só para a ordem nunca mudar entre duas leituras.
 * Não há posições empatadas: a posição é a ordem da lista.
 */
class Ranking
{
    public const POR_PAGINA = 25;

    public function __construct(private readonly CatalogoDeTarefas $catalogo) {}

    /**
     * Ids das tarefas que contam para o ranking.
     *
     * @return list<string>
     */
    public function tarefasQueContam(): array
    {
        $ids = [];
        foreach (array_keys((array) config('hello.corretores')) as $numero) {
            $fase = $this->catalogo->fase((int) $numero);
            foreach ($fase === null ? [] : $fase->tarefas as $tarefa) {
                $ids[] = $tarefa->id;
            }
        }

        return $ids;
    }

    /**
     * Uma página do ranking.
     *
     * @return array{linhas: list<array{posicao: int, jogador: string, pontos: int, tarefas: int}>, pagina: int, paginas: int, total: int, por_pagina: int}
     */
    public function pagina(int $pagina): array
    {
        $total = (int) DB::query()->fromSub($this->agregado(), 'r')->count();
        $paginas = max(1, (int) ceil($total / self::POR_PAGINA));
        $pagina = min(max(1, $pagina), $paginas);
        $inicio = ($pagina - 1) * self::POR_PAGINA;

        $linhas = [];
        foreach ($this->ordenado($this->agregado())->offset($inicio)->limit(self::POR_PAGINA)->get() as $i => $r) {
            $linhas[] = [
                'posicao' => $inicio + $i + 1,
                'jogador' => (string) ($r->apelido ?? $r->codigo_publico),
                'pontos' => (int) $r->pontos,
                'tarefas' => (int) $r->tarefas,
            ];
        }

        return ['linhas' => $linhas, 'pagina' => $pagina, 'paginas' => $paginas, 'total' => $total, 'por_pagina' => self::POR_PAGINA];
    }

    /**
     * A posição e os números de um jogador, ou null se ele não está no ranking (fora por escolha, ou sem tarefa válida).
     *
     * @return array{posicao: int, pontos: int, tarefas: int}|null
     */
    public function situacaoDe(int $jogadorId): ?array
    {
        $eu = $this->agregado()->where('j.id', $jogadorId)->first();
        if ($eu === null) {
            return null;
        }

        $naFrente = DB::query()->fromSub($this->agregado(), 'r')->where(function ($q) use ($eu): void {
            $q->where('r.pontos', '>', $eu->pontos)
                ->orWhere(fn ($q) => $q->where('r.pontos', $eu->pontos)->where('r.tarefas', '>', $eu->tarefas))
                ->orWhere(fn ($q) => $q->where('r.pontos', $eu->pontos)->where('r.tarefas', $eu->tarefas)->where('r.ultima', '<', $eu->ultima))
                ->orWhere(fn ($q) => $q->where('r.pontos', $eu->pontos)->where('r.tarefas', $eu->tarefas)->where('r.ultima', $eu->ultima)->where('r.id', '<', $eu->id));
        })->count();

        return ['posicao' => $naFrente + 1, 'pontos' => (int) $eu->pontos, 'tarefas' => (int) $eu->tarefas];
    }

    /** Uma linha por jogador que está no ranking, com pontos, tarefas e o instante da última conclusão. */
    private function agregado(): Builder
    {
        return DB::table('progressos as p')
            ->join('jogadores as j', 'j.id', '=', 'p.jogador_id')
            ->whereIn('p.tarefa', $this->tarefasQueContam())
            ->whereNotNull('p.concluida_em')
            ->where('p.com_ajuda', false)
            ->where('j.fora_do_ranking', false)
            ->groupBy('j.id', 'j.apelido', 'j.codigo_publico')
            ->selectRaw('j.id as id, j.apelido as apelido, j.codigo_publico as codigo_publico, SUM(p.pontos) as pontos, COUNT(*) as tarefas, MAX(p.concluida_em) as ultima');
    }

    private function ordenado(Builder $agregado): Builder
    {
        return $agregado->orderByRaw('SUM(p.pontos) DESC')->orderByRaw('COUNT(*) DESC')->orderByRaw('MAX(p.concluida_em) ASC')->orderBy('j.id');
    }
}
