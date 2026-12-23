<?php

namespace App\BancoDescartavel;

use App\BancoDescartavel\Testes\TestesSql1;
use App\BancoDescartavel\Testes\TestesSql2;
use App\BancoDescartavel\Testes\TestesSql3;
use App\BancoDescartavel\Testes\TestesSql4;
use App\BancoDescartavel\Testes\TestesSql5;
use App\Correcao\CorretorComExemplo;
use App\Correcao\CorretorRestringivel;
use App\Correcao\ResultadoDeTeste;
use App\Correcao\Tentativa;
use App\Dificuldade\Restricoes;
use App\Jornada\Tarefa;
use RuntimeException;

/**
 * Corretor da fase 4 (SQL). Cada correção ganha um esquema e um role próprios no banco
 * descartável, um vigia de 5 s por comando, e apaga tudo no fim, mesmo em erro. O SQL do jogador
 * nunca toca o banco do jogo. Devolve, por teste, só o nome, se passou e a mensagem.
 */
final class CorretorSql implements CorretorComExemplo, CorretorRestringivel
{
    private ?Restricoes $restricoes = null;

    public function comRestricoes(Restricoes $restricoes): static
    {
        $copia = clone $this;
        $copia->restricoes = $restricoes;

        return $copia;
    }

    /** @var array<int, array<string, mixed>|null> o exemplo de cada tentativa, guardado pela correção que acabou de rodar */
    private static array $exemplos = [];

    /** @return list<ResultadoDeTeste> */
    public function corrigir(Tentativa $tentativa, Tarefa $tarefa): array
    {
        $testes = $this->testesDaTarefa($tarefa);
        $suite = self::suite($tarefa->id);
        if ($suite === null) {
            return array_map(fn (array $t) => new ResultadoDeTeste($t['nome'], false, 'Este teste ainda não foi escrito.'), $testes);
        }

        $limites = Limites::daConfig();
        if ($this->restricoes !== null) {
            $limites = $limites->restringir($this->restricoes);
        }
        $codigo = mb_scrub($tentativa->codigo, 'UTF-8');
        if (strlen($codigo) > $limites->tamanhoMaximo) {
            $msg = 'O SQL passou do tamanho máximo de '.number_format($limites->tamanhoMaximo, 0, ',', '.').' caracteres.';
            self::$exemplos[(int) $tentativa->id] = ['msg' => $msg];

            return array_map(fn (array $t) => new ResultadoDeTeste($t['nome'], false, $msg), $testes);
        }

        // Uma correção pode levar até o tempo total; sem isso, o limite do PHP no servidor web mataria a requisição
        // no meio e o `finally` abaixo não rodaria.
        @set_time_limit(intdiv($limites->tempoTotalMs, 1000) + 30);

        $esquema = Esquema::criar(Servidor::daConfig(), $limites);
        try {
            $esquema->vigiar();
            // Última barreira: nada do que sai (mensagens, plano, tabela) leva o nome do esquema ou do papel.
            $internos = [$esquema->nome, $esquema->papel];
            $resultados = array_map(
                fn (ResultadoDeTeste $r) => $r->mensagem === null ? $r : new ResultadoDeTeste($r->nome, $r->passou, FiltroDeErros::semNomesInternos($r->mensagem, $internos)),
                $suite->corrigir(new Ambiente($esquema), $codigo, $testes),
            );
            self::$exemplos[(int) $tentativa->id] = self::limpar($suite->exemplo, $internos);
        } finally {
            $esquema->apagar();
        }

        return $resultados;
    }

    /**
     * O exemplo visível (a tabela do jogador, o plano do EXPLAIN e a mensagem), guardado pela
     * correção que acabou de rodar. Só vem de dados que o jogador já conhece.
     *
     * @return array<string, mixed>|null
     */
    public function exemplo(Tentativa $tentativa, Tarefa $tarefa): ?array
    {
        // Reenvio (mesma chave) de uma tentativa já corrigida: não corrige de novo, só deixa a tela como está.
        $chave = (int) $tentativa->id;
        $exemplo = self::$exemplos[$chave] ?? null;
        unset(self::$exemplos[$chave]);

        return $exemplo;
    }

    /**
     * @param  list<string>  $internos
     * @return ($valor is array ? array<mixed> : mixed)
     */
    private static function limpar(mixed $valor, array $internos): mixed
    {
        if (is_string($valor)) {
            return FiltroDeErros::semNomesInternos($valor, $internos);
        }
        if (is_array($valor)) {
            return array_map(fn (mixed $v) => self::limpar($v, $internos), $valor);
        }

        return $valor;
    }

    private static function suite(string $id): ?SuiteSql
    {
        return match ($id) {
            'sql-1' => new TestesSql1,
            'sql-2' => new TestesSql2,
            'sql-3' => new TestesSql3,
            'sql-4' => new TestesSql4,
            'sql-5' => new TestesSql5,
            default => null,
        };
    }

    /** @return list<array{id: string, nome: string}> */
    private function testesDaTarefa(Tarefa $tarefa): array
    {
        $testes = [];
        foreach ($tarefa->etapas as $etapa) {
            foreach ($etapa['testes'] ?? [] as $teste) {
                if (is_array($teste) && isset($teste['id'], $teste['nome'])) {
                    $testes[] = ['id' => (string) $teste['id'], 'nome' => (string) $teste['nome']];
                }
            }
        }
        if ($testes === []) {
            throw new RuntimeException('A tarefa não tem testes.');
        }

        return $testes;
    }
}
