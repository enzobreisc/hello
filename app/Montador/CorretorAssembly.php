<?php

namespace App\Montador;

use App\Correcao\CorretorComExemplo;
use App\Correcao\ResultadoDeTeste;
use App\Correcao\Tentativa;
use App\Jornada\Tarefa;

/**
 * Corretor da fase 1 (Assembly). Roda o código do jogador no interpretador contra os testes
 * escondidos de cada etapa e devolve, por teste, só o nome e se passou. O jogador é hostil:
 * o código dele só chega ao Lexer e à Maquina, que não têm acesso a arquivos, shell nem eval.
 */
final class CorretorAssembly implements CorretorComExemplo
{
    /** @return list<ResultadoDeTeste> */
    public function corrigir(Tentativa $tentativa, Tarefa $tarefa): array
    {
        $testes = $this->testesDaTarefa($tarefa);

        try {
            $programa = Parser::analisar(self::limpar($tentativa->codigo));
            Montador::montar($programa);
        } catch (ErroDoMontador $e) {
            return array_map(
                fn (array $t) => new ResultadoDeTeste($t['nome'], false, 'O programa não foi montado. '.$e->textoParaJogador()),
                $testes,
            );
        }

        $bancada = new Bancada($programa);
        $resultados = [];
        foreach ($testes as $teste) {
            $caso = CatalogoDeTestes::caso($teste['id']);
            if ($caso === null) {
                $resultados[] = new ResultadoDeTeste($teste['nome'], false, 'Este teste ainda não foi escrito.');

                continue;
            }

            try {
                $caso($bancada);
                $resultados[] = new ResultadoDeTeste($teste['nome'], true);
            } catch (TesteFalhou $f) {
                $resultados[] = new ResultadoDeTeste($teste['nome'], false, $f->getMessage());
            } catch (ErroDoMontador $e) {
                $resultados[] = new ResultadoDeTeste($teste['nome'], false, $e->textoParaJogador());
            }
        }

        return $resultados;
    }

    /** @return array<string, mixed> o traço do código do jogador nos dados dele, registradores em 0 */
    public function exemplo(Tentativa $tentativa, Tarefa $tarefa): array
    {
        try {
            $imagem = Montador::montar(Parser::analisar(self::limpar($tentativa->codigo)));

            return (new Maquina($imagem))->executar()->traco->paraArray();
        } catch (ErroDoMontador $e) {
            return Traco::deErroDeMontagem($e);
        }
    }

    /**
     * @return list<array{id: string, nome: string}>
     */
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

        return $testes;
    }

    /** Código vindo da rede: garante UTF-8 válido, para o traço poder virar JSON. */
    private static function limpar(string $codigo): string
    {
        return mb_scrub($codigo, 'UTF-8');
    }
}
