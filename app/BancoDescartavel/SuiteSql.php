<?php

namespace App\BancoDescartavel;

use App\Correcao\ResultadoDeTeste;
use PDOException;
use Throwable;

/**
 * Os testes escondidos de uma tarefa de SQL. `preparar` monta os dados e roda o código do jogador;
 * depois cada teste (por id) roda sozinho. A mensagem que sai nunca traz a entrada, o esperado nem
 * o DETAIL do servidor: só o que faltou, ou o SQLSTATE.
 */
abstract class SuiteSql
{
    /** @var array<string, mixed>|null O que a tela mostra depois de executar (res, plano, msg). */
    public ?array $exemplo = null;

    /** Monta os dados e roda o SQL do jogador. Devolve o motivo de falha geral, ou null se deu certo. */
    abstract protected function preparar(Ambiente $a, string $codigo): ?string;

    /** @return array<string, callable(Ambiente): void> */
    abstract protected function testes(): array;

    /**
     * @param  list<array{id: string, nome: string}>  $lista  na ordem das etapas
     * @return list<ResultadoDeTeste>
     */
    public function corrigir(Ambiente $a, string $codigo, array $lista): array
    {
        try {
            $falha = $this->preparar($a, $codigo);
        } catch (ErroDoBanco $e) {
            $falha = self::motivo($e);
        } catch (Throwable $e) {
            report($e);
            $falha = 'A correção não conseguiu preparar o banco. Tente de novo.';
        }
        if ($falha !== null) {
            return array_map(fn (array $t) => new ResultadoDeTeste($t['nome'], false, $falha), $lista);
        }

        $testes = $this->testes();
        $resultados = [];
        foreach ($lista as $t) {
            $teste = $testes[$t['id']] ?? null;
            if ($teste === null) {
                $resultados[] = new ResultadoDeTeste($t['nome'], false, 'Este teste ainda não foi escrito.');

                continue;
            }
            try {
                $teste($a);
                $resultados[] = new ResultadoDeTeste($t['nome'], true);
            } catch (TesteFalhou $f) {
                $resultados[] = new ResultadoDeTeste($t['nome'], false, $f->getMessage());
            } catch (PDOException $e) {
                $resultados[] = new ResultadoDeTeste($t['nome'], false, $this->mensagemDeErro($e));
            } catch (Throwable $e) {
                report($e);
                $resultados[] = new ResultadoDeTeste($t['nome'], false, 'O teste não pôde ser executado.');
            }
        }

        return $resultados;
    }

    /** Roda o SQL do jogador; devolve o resultado ou lança o motivo para o jogador. */
    /** @param array<string, int> $parametros */
    protected function rodar(Ambiente $a, string $sql, bool $soLeitura = false, array $parametros = []): ResultadoDoScript
    {
        $r = $a->executor->executar($sql, $soLeitura, $parametros);
        if (! $r->ok()) {
            throw new ErroDoBanco($r->erro ?? 'O SQL falhou.', $r->sqlstate);
        }

        return $r;
    }

    /** Tira os dados de pedidos para a próxima massa entrar (a tabela pagamentos é opcional). */
    protected function esvaziar(Ambiente $a, bool $comPagamentos = false): void
    {
        if ($comPagamentos) {
            $a->executar('DELETE FROM pagamentos');
        }
        $a->executar('DELETE FROM itens');
        $a->executar('DELETE FROM pedidos');
        $a->executar('DELETE FROM clientes');
    }

    protected function exigir(bool $condicao, string $mensagem): void
    {
        if (! $condicao) {
            throw new TesteFalhou($mensagem);
        }
    }

    /** @param list<scalar|null> $params */
    protected function exigirErro(Ambiente $a, string $sql, string $esperado, string $quando, array $params = []): void
    {
        $estado = $a->sqlstate($sql, $params);
        $this->exigir($estado !== null, "O banco aceitou {$quando}, e devia recusar.");
        $this->exigir(
            $estado === $esperado,
            "O banco recusou {$quando}, mas com outro erro: ".FiltroDeErros::nomeDoErro($estado).'. O esperado era '.FiltroDeErros::nomeDoErro($esperado).'.',
        );
    }

    /**
     * Como `rodar`, mas o erro do servidor sai só com o SQLSTATE. Para quando a massa escondida já está no banco
     * (sql-3 e sql-4): um RAISE do jogador com valores poderia trazer dados dela para a tela. Erro que a própria
     * correção produz (tamanho, comandos demais) não tem texto do servidor e sai como veio.
     */
    protected function rodarSemTexto(Ambiente $a, string $sql): ResultadoDoScript
    {
        $r = $a->executor->executar($sql);
        if (! $r->ok()) {
            throw $r->sqlstate === null && $r->erro !== null
                ? new ErroDoBanco($r->erro)
                : new ErroDoBanco('', $r->sqlstate);
        }

        return $r;
    }

    /** O jogador errou o SQL: a mensagem é do servidor dele (já sem DETAIL), então dá para mostrar. Sem texto, só o SQLSTATE. */
    public static function motivo(ErroDoBanco $e): string
    {
        $estado = $e->sqlstate !== null ? " ({$e->sqlstate})" : '';

        return $e->getMessage() === '' ? "Seu SQL falhou{$estado}." : "Seu SQL falhou{$estado}: {$e->getMessage()}";
    }

    private function mensagemDeErro(PDOException $e): string
    {
        $estado = (string) ($e->errorInfo[0] ?? '');
        if (str_starts_with($estado, '42')) {
            $oque = FiltroDeErros::categoria($estado) ?? 'o SQL do teste não bate com o seu modelo';

            return ucfirst($oque)." (SQLSTATE {$estado}). Confira, no enunciado e nas pistas, os nomes de tabelas e colunas que o modelo deve ter.";
        }
        if ($estado === '57014' || str_starts_with($estado, '08') || $estado === '57P01') {
            return 'O banco demorou demais (ou a conexão caiu) neste teste.';
        }
        if (str_starts_with($estado, '23')) {
            return 'O banco recusou um dado que este teste considera válido: '.FiltroDeErros::nomeDoErro($estado).'. Confira as restrições que você criou (CHECK, NOT NULL, chaves).';
        }

        return 'O teste não pôde ser executado'.($estado !== '' ? " (SQLSTATE {$estado})" : '').'.';
    }

    /** @return array{cols: list<array{t: string}>, lin: list<array{cs: list<array{t: string}>}>} */
    protected static function tabela(ResultadoDeComando $c): array
    {
        return $c->paraTabela();
    }

    protected static function msTexto(int $ms): string
    {
        return number_format($ms / 1000, 2, ',', '.');
    }
}
