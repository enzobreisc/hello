<?php

namespace App\Jornada;

use App\Contas\Jogador;
use Illuminate\Support\Facades\DB;

/**
 * Nova jornada: apaga o avanço de UM jogador (o logado, visitante ou conta) para ele começar de 1985 de novo.
 *
 * Apaga o que mostra o avanço: progressos (pontos e ranking), roteiros, pistas, soluções vistas, o Passeio (o que abriu e o que concluiu), o estado das
 * mensagens da mesa e o que é do escritório (marcos e conquistas, só cosméticos). Não apaga as tentativas enviadas: a tabela usos_ia cai em cascata delas, e a cota de IA
 * não pode renascer com o reset. Conta, nome, modo, senha e cotas ficam como estão.
 */
final class NovaJornada
{
    /** @var list<string> */
    public const TABELAS = ['progressos', 'roteiro_progressos', 'usos_pista', 'solucoes_vistas', 'passeios_vistos', 'passeio_progresso', 'estado_de_mensagens', 'marcos_escritorio', 'conquistas'];

    public static function zerar(Jogador $jogador): void
    {
        DB::transaction(function () use ($jogador): void {
            foreach (self::TABELAS as $tabela) {
                DB::table($tabela)->where('jogador_id', $jogador->getKey())->delete();
            }
        });
    }
}
