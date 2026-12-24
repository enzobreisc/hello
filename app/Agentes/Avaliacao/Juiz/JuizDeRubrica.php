<?php

namespace App\Agentes\Avaliacao\Juiz;

use App\Agentes\Avaliacao\Documento;
use App\Agentes\Cota\ControleDeCota;
use App\Agentes\Cota\RegistroDeUso;
use App\Agentes\Partida\ProvedorEmUso;
use App\Agentes\Seguranca\Delimitador;
use App\Agentes\Seguranca\FiltroDeSaida;
use App\Correcao\ResultadoDeTeste;
use App\Jornada\Tarefa;
use Throwable;

/**
 * Juiz por modelo, opcional. As regras fixas (determinísticas, sem modelo) decidem o aprovado ou reprovado;
 * o juiz só acrescenta um comentário à mensagem do primeiro teste que falhou, e só quando há chave e cota.
 * Sem cota, a correção segue igual e a mensagem avisa. Nunca muda `passou`, nunca cria teste novo.
 */
class JuizDeRubrica
{
    public const AVISO_SEM_COTA = 'Aviso: o comentário do avaliador por IA está sem cota hoje. Esta correção usou só as regras fixas.';

    public function __construct(
        private readonly ProvedorEmUso $provedor,
        private readonly ControleDeCota $cota,
    ) {}

    /**
     * @param  list<ResultadoDeTeste>  $resultados
     * @return list<ResultadoDeTeste>
     */
    public function comentar(Tarefa $tarefa, Documento $documento, array $resultados, ?int $jogadorId, ?string $ip): array
    {
        $rubrica = Rubricas::para($tarefa->id);
        $primeiraFalha = null;
        foreach ($resultados as $i => $r) {
            if (! $r->passou) {
                $primeiraFalha = $i;
                break;
            }
        }

        // Nada a explicar, juiz desligado ou sem chave: a correção segue só com as regras fixas, sem aviso.
        if ($rubrica === null || $primeiraFalha === null || ! config('hello.agentes.juiz_ativo') || ! $this->provedor->temChave()) {
            return $resultados;
        }

        // Qualquer falha aqui (cota, banco, provedor) degrada para as regras fixas: a tentativa nunca vira 500.
        try {
            $modelo = $this->provedor->modelo();
            $autorizacao = $this->cota->autorizar($modelo, $jogadorId, $ip, RegistroDeUso::JUIZ, passos: 1);
            if (! $autorizacao->permitida || $autorizacao->reserva === null) {
                return $this->com($resultados, $primeiraFalha, self::AVISO_SEM_COTA);
            }

            $filtro = new FiltroDeSaida;
            $delimitador = new Delimitador;
            $juiz = new AgenteJuiz($rubrica, $delimitador);
            $resposta = $juiz->prompt($juiz->entradaDoJogador($documento->texto), provider: $this->provedor->nome(), model: $modelo);
            $this->cota->concluir($autorizacao->reserva, 1, $resposta->usage->inputTokens, $resposta->usage->outputTokens);

            $comentario = trim($filtro->filtrar(mb_substr((string) ($resposta['comentario'] ?? ''), 0, 400)));
        } catch (Throwable $e) {
            report($e);

            return $resultados;
        }

        return $comentario === '' ? $resultados : $this->com($resultados, $primeiraFalha, 'Avaliador (IA): '.$comentario);
    }

    /**
     * @param  list<ResultadoDeTeste>  $resultados
     * @return list<ResultadoDeTeste>
     */
    private function com(array $resultados, int $indice, string $extra): array
    {
        $r = $resultados[$indice];
        $resultados[$indice] = new ResultadoDeTeste($r->nome, $r->passou, trim(($r->mensagem ?? '').' '.$extra));

        return $resultados;
    }
}
