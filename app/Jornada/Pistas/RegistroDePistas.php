<?php

namespace App\Jornada\Pistas;

use App\Correcao\Tentativa;
use App\Jornada\Tarefa;
use Illuminate\Support\Facades\Cache;

/**
 * Pistas liberadas por jogador e tarefa: uma por vez, em ordem (sutil, média, quase).
 *
 * Regra do jogo: a pista de nível N só abre depois de N tentativas enviadas na tarefa
 * (a ideia é tentar antes de pedir ajuda, e nunca despejar as três de uma vez), e cada
 * uma desconta pontos da tarefa: 10, 25 e 50. O desconto fica registrado aqui e será
 * somado no ranking quando ele existir; hoje só o registro é gravado.
 *
 * O registro mora no cache persistente (tabela `cache` em produção), que cabe nos
 * caminhos desta etapa. Uma tabela própria (`usos_pista`) pode ficar atrás desta mesma
 * classe sem mudar quem a chama.
 */
class RegistroDePistas
{
    /** @var array<int, array{chave: string, rotulo: string, custo: int}> */
    public const NIVEIS = [
        1 => ['chave' => 'sutil', 'rotulo' => 'Dica sutil', 'custo' => 10],
        2 => ['chave' => 'media', 'rotulo' => 'Dica média', 'custo' => 25],
        3 => ['chave' => 'quase', 'rotulo' => 'Quase a resposta', 'custo' => 50],
    ];

    /** Quantas pistas o jogador já liberou nesta tarefa (0 a 3). */
    public function nivel(int $jogadorId, string $tarefa): int
    {
        return min(3, max(0, (int) Cache::get($this->chave($jogadorId, $tarefa), 0)));
    }

    public function tentativas(int $jogadorId, string $tarefa): int
    {
        return Tentativa::where('jogador_id', $jogadorId)->where('tarefa', $tarefa)->count();
    }

    /** Pontos gastos em pistas nesta tarefa. */
    public function gasto(int $jogadorId, string $tarefa): int
    {
        $gasto = 0;
        for ($n = 1; $n <= $this->nivel($jogadorId, $tarefa); $n++) {
            $gasto += self::NIVEIS[$n]['custo'];
        }

        return $gasto;
    }

    /**
     * Libera a próxima pista. Devolve o nível liberado, ou o motivo de não poder.
     *
     * @return array{nivel: int}|array{erro: 'sem_pistas'|'todas_liberadas'|'tente_antes', faltam?: int}
     */
    public function liberar(int $jogadorId, Tarefa $tarefa): array
    {
        if ($this->textos($tarefa) === []) {
            return ['erro' => 'sem_pistas'];
        }

        // Trava curta: dois cliques ao mesmo tempo não liberam duas pistas.
        return Cache::lock("pistas-trava:{$jogadorId}:{$tarefa->id}", 5)->block(3, function () use ($jogadorId, $tarefa) {
            $atual = $this->nivel($jogadorId, $tarefa->id);
            if ($atual >= 3) {
                return ['erro' => 'todas_liberadas'];
            }

            $proximo = $atual + 1;
            $faltam = $proximo - $this->tentativas($jogadorId, $tarefa->id);
            if ($faltam > 0) {
                return ['erro' => 'tente_antes', 'faltam' => $faltam];
            }

            Cache::forever($this->chave($jogadorId, $tarefa->id), $proximo);

            return ['nivel' => $proximo];
        });
    }

    /**
     * Os textos já liberados, na ordem. Só sai daqui o que o jogador desbloqueou.
     *
     * @return list<array{nivel: int, rotulo: string, custo: int, texto: string}>
     */
    public function liberadas(int $jogadorId, Tarefa $tarefa): array
    {
        $textos = $this->textos($tarefa);
        $saida = [];
        for ($n = 1; $n <= $this->nivel($jogadorId, $tarefa->id); $n++) {
            $texto = $textos[$n] ?? null;
            if ($texto !== null) {
                $saida[] = ['nivel' => $n, 'rotulo' => self::NIVEIS[$n]['rotulo'], 'custo' => self::NIVEIS[$n]['custo'], 'texto' => $texto];
            }
        }

        return $saida;
    }

    /**
     * O que a tela precisa saber sobre as pistas, sem texto de pista não liberada.
     *
     * @return array{liberadas: list<array{nivel: int, rotulo: string, custo: int, texto: string}>, total: int, proxima: array{nivel: int, rotulo: string, custo: int}|null, tentativas: int, gasto: int}
     */
    public function resumo(int $jogadorId, Tarefa $tarefa): array
    {
        $total = count($this->textos($tarefa));
        $nivel = $this->nivel($jogadorId, $tarefa->id);
        $proxima = $nivel < $total
            ? ['nivel' => $nivel + 1, 'rotulo' => self::NIVEIS[$nivel + 1]['rotulo'], 'custo' => self::NIVEIS[$nivel + 1]['custo']]
            : null;

        return [
            'liberadas' => $this->liberadas($jogadorId, $tarefa),
            'total' => $total,
            'proxima' => $proxima,
            'tentativas' => $this->tentativas($jogadorId, $tarefa->id),
            'gasto' => $this->gasto($jogadorId, $tarefa->id),
        ];
    }

    /** @return array<int, string> nível => texto */
    private function textos(Tarefa $tarefa): array
    {
        $pistas = (array) ($tarefa->extras['pistas'] ?? []);
        $saida = [];
        foreach (self::NIVEIS as $n => $nivel) {
            $texto = $pistas[$nivel['chave']] ?? null;
            if (is_string($texto) && $texto !== '') {
                $saida[$n] = $texto;
            }
        }

        return $saida;
    }

    private function chave(int $jogadorId, string $tarefa): string
    {
        return "pistas:{$jogadorId}:{$tarefa}";
    }
}
