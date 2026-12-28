<?php

namespace App\Jornada;

use App\Contas\Jogador;
use App\Correcao\Tentativa;
use App\Jornada\Dialogos\ProgressoDoRoteiro;

/**
 * Para onde "Continuar a jornada" leva: a primeira fase ativa que ainda tem tarefa por fazer. Antes dela, a cena que
 * abre a época (a abertura ou a ponte), se o jogador ainda não a viu e não começou a fase. Quem viu a abertura mas
 * ainda não mexeu em nenhuma tarefa volta para a escolha do modo: fechar a aba ali não pode pular a escolha.
 */
class OndeContinuar
{
    public function __construct(
        private readonly CatalogoDeTarefas $catalogo,
        private readonly RotaDaJornada $rota,
    ) {}

    /** @return array{comecou: bool, destino: string} */
    public function de(Jogador $jogador): array
    {
        $feitas = Progresso::where('jogador_id', $jogador->id)->whereNotNull('concluida_em')->pluck('tarefa')->all();
        $cenas = ProgressoDoRoteiro::where('jogador_id', $jogador->id)->whereNotNull('concluido_em')->pluck('roteiro')->all();

        $anterior = null;
        $destino = '/final';
        foreach ($this->rota->ativas() as $n) {
            $ids = array_map(fn (Tarefa $t) => $t->id, $this->catalogo->fase($n)->tarefas ?? []);
            $falta = array_diff($ids, $feitas);
            if ($falta !== []) {
                $comecouAFase = count($falta) < count($ids);
                $cena = $anterior === null ? 'abertura' : $this->rota->roteiroDaViagem($anterior);
                $destino = ! $comecouAFase && $cena !== null && ! in_array($cena, $cenas, true)
                    ? ($anterior === null ? '/abertura' : "/viagem/{$anterior}")
                    : "/fase/{$n}";
                if ($destino === "/fase/{$n}" && $anterior === null && ! $this->mexeuEmAlgumaTarefa($jogador)) {
                    $destino = '/modo';
                }
                break;
            }
            $anterior = $n;
        }

        // "Já começou" = tem avanço guardado. As tentativas enviadas sobrevivem à "Nova jornada" (a cota de IA não renasce),
        // então não entram aqui: depois de zerar, a home volta a dizer "Começar a jornada".
        $comecou = $feitas !== [] || $cenas !== [] || Progresso::where('jogador_id', $jogador->id)->exists();

        return ['comecou' => $comecou, 'destino' => $destino];
    }

    private function mexeuEmAlgumaTarefa(Jogador $jogador): bool
    {
        return Progresso::where('jogador_id', $jogador->id)->exists()
            || Tentativa::where('jogador_id', $jogador->id)->exists();
    }
}
