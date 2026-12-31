<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Contas anteriores à pergunta "Você já programou?" têm `modo_escolhido_em` vazio e reviam a pergunta uma vez.
        // Quem já tem modo diferente do padrão ou algum avanço (tentativa, tarefa, cena) já passou por /modo:
        // marca a resposta na conta. Conta sem nada continua sem marca e vê a pergunta na primeira vez.
        // Idempotente: só toca em linha ainda vazia e nunca desfaz uma resposta.
        DB::table('jogadores')
            ->whereNull('modo_escolhido_em')
            ->where(function ($q) {
                $q->where('modo', '!=', 'normal')
                    ->orWhereExists(fn ($s) => $s->select(DB::raw(1))->from('tentativas')->whereColumn('tentativas.jogador_id', 'jogadores.id'))
                    ->orWhereExists(fn ($s) => $s->select(DB::raw(1))->from('progressos')->whereColumn('progressos.jogador_id', 'jogadores.id'))
                    ->orWhereExists(fn ($s) => $s->select(DB::raw(1))->from('roteiro_progressos')->whereColumn('roteiro_progressos.jogador_id', 'jogadores.id'));
            })
            ->update(['modo_escolhido_em' => now()]);
    }

    public function down(): void
    {
        // Sem volta: não há como separar a marca do backfill da resposta dada pelo jogador.
    }
};
