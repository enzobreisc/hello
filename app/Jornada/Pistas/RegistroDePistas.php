<?php

namespace App\Jornada\Pistas;

use App\Correcao\Tentativa;
use App\Dificuldade\Modo;
use App\Dificuldade\UsoDePista;
use App\Jornada\Tarefa;
use Illuminate\Support\Facades\Cache;

/**
 * Pistas liberadas por jogador e tarefa, em ordem (sutil, média, quase), uma linha por nível em `usos_pista`.
 *
 * Depende do modo da tarefa, decidido pelo servidor:
 *  - Fácil: todos os níveis, na hora que o jogador pedir, sem custo;
 *  - Normal: uma por vez; a de nível N só abre depois de N tentativas, e descontam 10, 25 e 50 pontos;
 *  - Difícil: não existe pista (o controlador recusa e o resumo vem vazio).
 *
 * O custo é gravado na hora de abrir (o modo pode mudar depois), e a soma entra no cálculo dos pontos.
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
        return min(3, UsoDePista::where('jogador_id', $jogadorId)->where('tarefa', $tarefa)->count());
    }

    public function tentativas(int $jogadorId, string $tarefa): int
    {
        return Tentativa::where('jogador_id', $jogadorId)->where('tarefa', $tarefa)->count();
    }

    /** Pontos gastos em pistas nesta tarefa. */
    public function gasto(int $jogadorId, string $tarefa): int
    {
        return (int) UsoDePista::where('jogador_id', $jogadorId)->where('tarefa', $tarefa)->sum('custo');
    }

    /** O custo de abrir o nível neste modo. */
    public static function custoDe(Modo $modo, int $nivel): int
    {
        return $modo === Modo::Normal ? (self::NIVEIS[$nivel]['custo'] ?? 0) : 0;
    }

    /**
     * Libera a próxima pista. Devolve o nível liberado, ou o motivo de não poder.
     *
     * @return array{nivel: int}|array{erro: 'sem_pistas'|'todas_liberadas'|'tente_antes'|'bloqueada', faltam?: int}
     */
    public function liberar(int $jogadorId, Tarefa $tarefa, Modo $modo = Modo::Normal, int $etapa = 1): array
    {
        if ($modo === Modo::Dificil) {
            return ['erro' => 'bloqueada'];
        }
        if ($this->textos($tarefa) === []) {
            return ['erro' => 'sem_pistas'];
        }

        // Trava curta: dois cliques ao mesmo tempo não liberam duas pistas.
        return Cache::lock("pistas-trava:{$jogadorId}:{$tarefa->id}", 5)->block(3, function () use ($jogadorId, $tarefa, $modo, $etapa) {
            $atual = $this->nivel($jogadorId, $tarefa->id);
            if ($atual >= 3) {
                return ['erro' => 'todas_liberadas'];
            }

            $proximo = $atual + 1;
            // Só o Normal pede tentativa antes: no Fácil a pessoa pode estar sem saber por onde começar.
            if ($modo === Modo::Normal) {
                $faltam = $proximo - $this->tentativas($jogadorId, $tarefa->id);
                if ($faltam > 0) {
                    return ['erro' => 'tente_antes', 'faltam' => $faltam];
                }
            }

            UsoDePista::create([
                'jogador_id' => $jogadorId,
                'tarefa' => $tarefa->id,
                'nivel' => $proximo,
                'etapa' => $etapa,
                'modo' => $modo,
                'custo' => self::custoDe($modo, $proximo),
            ]);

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
        $usos = UsoDePista::where('jogador_id', $jogadorId)->where('tarefa', $tarefa->id)->orderBy('nivel')->get();
        foreach ($usos as $uso) {
            $texto = $textos[$uso->nivel] ?? null;
            if ($texto !== null && isset(self::NIVEIS[$uso->nivel])) {
                $saida[] = ['nivel' => $uso->nivel, 'rotulo' => self::NIVEIS[$uso->nivel]['rotulo'], 'custo' => $uso->custo, 'texto' => $texto];
            }
        }

        return $saida;
    }

    /**
     * O que a tela precisa saber sobre as pistas, sem texto de pista não liberada. No Difícil não há pistas:
     * nem as que o jogador abriu em outro modo aparecem.
     *
     * @return array{liberadas: list<array{nivel: int, rotulo: string, custo: int, texto: string}>, total: int, proxima: array{nivel: int, rotulo: string, custo: int}|null, tentativas: int, gasto: int, livres: bool}
     */
    public function resumo(int $jogadorId, Tarefa $tarefa, Modo $modo = Modo::Normal): array
    {
        $tentativas = $this->tentativas($jogadorId, $tarefa->id);
        $gasto = $this->gasto($jogadorId, $tarefa->id);

        if ($modo === Modo::Dificil) {
            return ['liberadas' => [], 'total' => 0, 'proxima' => null, 'tentativas' => $tentativas, 'gasto' => $gasto, 'livres' => false];
        }

        $total = count($this->textos($tarefa));
        $nivel = $this->nivel($jogadorId, $tarefa->id);
        $proxima = $nivel < $total
            ? ['nivel' => $nivel + 1, 'rotulo' => self::NIVEIS[$nivel + 1]['rotulo'], 'custo' => self::custoDe($modo, $nivel + 1)]
            : null;

        return [
            'liberadas' => $this->liberadas($jogadorId, $tarefa),
            'total' => $total,
            'proxima' => $proxima,
            'tentativas' => $tentativas,
            'gasto' => $gasto,
            // Fácil: sem custo e sem exigir tentativa antes. A tela usa isto para não pedir confirmação nem contar tentativas.
            'livres' => $modo === Modo::Facil,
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
}
