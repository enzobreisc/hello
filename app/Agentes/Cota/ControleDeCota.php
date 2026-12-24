<?php

namespace App\Agentes\Cota;

use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Cota diária de pedidos ao modelo: global (por modelo), por jogador e por IP.
 *
 * Uma partida só começa ao vivo se couberem todos os passos dela (`hello.agentes.passos`),
 * e a cota é reservada antes de chamar o provedor: a linha de `usos_ia` nasce com o pior caso
 * e é corrigida quando a partida termina. A conferência e a reserva acontecem sob um lock por modelo (Cache::lock),
 * então duas partidas ao mesmo tempo não leem o mesmo saldo e não furam o teto.
 * O dia vira à meia-noite UTC, que é quando o Groq zera a cota dele.
 */
class ControleDeCota
{
    public function autorizar(string $modelo, ?int $jogadorId, ?string $ip, string $origem = RegistroDeUso::AO_VIVO, ?int $passos = null): Autorizacao
    {
        $passos ??= (int) config('hello.agentes.passos', 6);
        $cotas = (array) config('hello.agentes.cotas', []);

        // Conferir e reservar são um passo só: o lock impede que duas partidas leiam o mesmo saldo ao mesmo tempo.
        try {
            return Cache::lock("cota-ia:{$modelo}", 10)->block((int) config('hello.agentes.espera_do_lock', 5), fn () => $this->conferirEReservar($modelo, $jogadorId, $ip, $origem, $passos, $cotas));
        } catch (LockTimeoutException) {
            return Autorizacao::negada('O agente ao vivo está ocupado agora. Tente de novo em instantes.');
        }
    }

    /** @param array<string, mixed> $cotas */
    private function conferirEReservar(string $modelo, ?int $jogadorId, ?string $ip, string $origem, int $passos, array $cotas): Autorizacao
    {
        return DB::transaction(function () use ($modelo, $jogadorId, $ip, $origem, $passos, $cotas): Autorizacao {
            // Todo pedido ao modelo (partida, avaliação e juiz) conta na cota global do Groq.
            $global = (int) ($cotas['global'] ?? 100);
            if ($this->usadoHoje($modelo) + $passos > $global) {
                return Autorizacao::negada('A cota diária do agente ao vivo acabou para todo mundo.');
            }

            if ($origem === RegistroDeUso::JUIZ) {
                // O juiz tem balde próprio: teto diário fixo, e não consome a cota por jogador nem por IP das partidas.
                if ($this->usadoHojeDaOrigem($modelo, RegistroDeUso::JUIZ) + $passos > (int) ($cotas['juiz'] ?? 20)) {
                    return Autorizacao::negada('O avaliador por IA chegou ao teto de hoje.');
                }
            } else {
                if ($jogadorId !== null && $this->usadoHoje($modelo, 'jogador_id', $jogadorId, semJuiz: true) + $passos > (int) ($cotas['jogador'] ?? 24)) {
                    return Autorizacao::negada('Você já usou sua cota diária do agente ao vivo.');
                }

                if ($ip !== null && $this->usadoHoje($modelo, 'ip', $ip, semJuiz: true) + $passos > (int) ($cotas['ip'] ?? 36)) {
                    return Autorizacao::negada('Esta rede já usou a cota diária do agente ao vivo.');
                }
            }

            $reserva = RegistroDeUso::create([
                'jogador_id' => $jogadorId,
                'ip' => $ip,
                'origem' => $origem,
                'modelo' => $modelo,
                'passos' => $passos,
                'custo' => 0,
            ]);

            return Autorizacao::liberada($reserva);
        });
    }

    /** Fecha a reserva com o que a partida gastou de verdade (libera o que sobrou). */
    public function concluir(RegistroDeUso $reserva, int $passos, int $tokensEntrada, int $tokensSaida, ?int $tentativaId = null): void
    {
        $reserva->update([
            'passos' => min($passos, (int) config('hello.agentes.passos', 6)),
            'tokens_entrada' => $tokensEntrada,
            'tokens_saida' => $tokensSaida,
            'tentativa_id' => $tentativaId,
        ]);
    }

    /** Registra uma partida reproduzida de gravação: aparece no histórico, mas não gasta cota. */
    public function registrarGravada(string $modelo, ?int $jogadorId, ?string $ip, int $passos, ?int $tentativaId = null): void
    {
        RegistroDeUso::create([
            'tentativa_id' => $tentativaId,
            'jogador_id' => $jogadorId,
            'ip' => $ip,
            'origem' => RegistroDeUso::GRAVADA,
            'modelo' => $modelo,
            'passos' => $passos,
            'custo' => 0,
        ]);
    }

    /**
     * O que sobra hoje, em pedidos ao provedor (um passo é um pedido), para o jogador e para todo mundo.
     *
     * @return array{usados: int, limite: int, global_usados: int, global_limite: int}
     */
    public function resumo(string $modelo, ?int $jogadorId): array
    {
        $cotas = (array) config('hello.agentes.cotas', []);

        return [
            'usados' => $jogadorId === null ? 0 : $this->usadoHoje($modelo, 'jogador_id', $jogadorId, semJuiz: true),
            'limite' => (int) ($cotas['jogador'] ?? 24),
            'global_usados' => $this->usadoHoje($modelo),
            'global_limite' => (int) ($cotas['global'] ?? 100),
        ];
    }

    /**
     * Pedidos ao provedor gastos hoje (gravadas não contam). `semJuiz` tira o juiz da conta, como nas cotas
     * por jogador e por IP das partidas; a cota global sempre conta tudo.
     */
    public function usadoHoje(string $modelo, ?string $coluna = null, int|string|null $valor = null, bool $semJuiz = false): int
    {
        $consulta = $this->consultaDoDia($modelo);

        if ($semJuiz) {
            $consulta->where('origem', '!=', RegistroDeUso::JUIZ);
        }

        if ($coluna !== null) {
            $consulta->where($coluna, $valor);
        }

        return (int) $consulta->sum('passos');
    }

    /** Pedidos gastos hoje por uma origem só (ex.: o juiz). */
    public function usadoHojeDaOrigem(string $modelo, string $origem): int
    {
        return (int) $this->consultaDoDia($modelo)->where('origem', $origem)->sum('passos');
    }

    /** @return Builder<RegistroDeUso> */
    private function consultaDoDia(string $modelo): Builder
    {
        return RegistroDeUso::query()
            ->where('modelo', $modelo)
            ->where('origem', '!=', RegistroDeUso::GRAVADA)
            ->where('criado_em', '>=', $this->inicioDoDia());
    }

    private function inicioDoDia(): Carbon
    {
        return Carbon::now('UTC')->startOfDay()->setTimezone((string) config('app.timezone', 'UTC'));
    }
}
