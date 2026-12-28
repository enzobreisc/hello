<?php

namespace App\Montador;

use App\Correcao\CodigoIncompleto;
use App\Correcao\CorretorComExemplo;
use App\Correcao\CorretorRestringivel;
use App\Correcao\ResultadoDeTeste;
use App\Correcao\Tentativa;
use App\Dificuldade\Restricoes;
use App\Jornada\Tarefa;
use Throwable;

/**
 * Corretor da fase 1 (Assembly). Roda o código do jogador no interpretador contra os testes
 * escondidos de cada etapa e devolve, por teste, só o nome e se passou. O jogador é hostil:
 * o código dele só chega ao Lexer e à Maquina, que não têm acesso a arquivos, shell nem eval.
 */
final class CorretorAssembly implements CorretorComExemplo, CorretorRestringivel
{
    /**
     * Os testes que rodam o exemplo do enunciado (os mesmos dados que o jogador vê no código inicial): só neles a
     * mensagem diz "obtido x esperado". Nos demais testes, que usam dados escondidos, só o que falhou.
     */
    private const EXEMPLOS_DO_ENUNCIADO = ['asm-1-e1-t1', 'asm-2-e1-t1', 'asm-3-e1-t1', 'asm-4-e1-t1', 'asm-5-e1-t1'];

    private ?Restricoes $restricoes = null;

    public function comRestricoes(Restricoes $restricoes): static
    {
        $copia = clone $this;
        $copia->restricoes = $restricoes;

        return $copia;
    }

    /** O limite de instruções: o do Difícil só pode ser menor que o da fase. */
    private function limite(): int
    {
        return $this->restricoes?->instrucoes(Maquina::LIMITE_PADRAO) ?? Maquina::LIMITE_PADRAO;
    }

    /** @return list<ResultadoDeTeste> */
    public function corrigir(Tentativa $tentativa, Tarefa $tarefa): array
    {
        $testes = $this->testesDaTarefa($tarefa);
        $this->exigirSemLacunas($tentativa->codigo);

        try {
            $programa = Parser::analisar(self::limpar($tentativa->codigo));
            Montador::montar($programa);
        } catch (ErroDoMontador $e) {
            return array_map(
                fn (array $t) => new ResultadoDeTeste($t['nome'], false, 'O programa não foi montado. '.$e->textoParaJogador()),
                $testes,
            );
        }

        $bancada = new Bancada($programa, $this->limite());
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
                $mensagem = $f->getMessage();
                if ($f->exemplo !== null && in_array($teste['id'], self::EXEMPLOS_DO_ENUNCIADO, true)) {
                    $mensagem .= ' No exemplo do enunciado: '.$f->exemplo.'.';
                }
                $resultados[] = new ResultadoDeTeste($teste['nome'], false, $mensagem);
            } catch (ErroDoMontador) {
                // Mensagens do montador podem citar os dados que o teste trocou: aqui só uma frase genérica.
                $resultados[] = new ResultadoDeTeste($teste['nome'], false, 'O programa não pôde ser testado com os dados deste teste.');
            } catch (Throwable $e) {
                report($e);
                $resultados[] = new ResultadoDeTeste($teste['nome'], false, 'O teste não pôde ser executado.');
            }
        }

        return $resultados;
    }

    /**
     * Lacuna `____` ainda no código: uma mensagem só, na primeira linha dela, e nenhum teste roda.
     * Só conta o que é código (comentário e texto entre aspas ficam de fora, pois o Lexer já os separa).
     */
    private function exigirSemLacunas(string $codigo): void
    {
        try {
            $linhas = Lexer::analisar(self::limpar($codigo));
        } catch (ErroDoMontador) {
            return; // o erro de verdade aparece na montagem, com a linha dele
        }

        $comLacuna = [];
        foreach ($linhas as $linha) {
            foreach ($linha->tokens as $token) {
                if ($token->tipo === 'id' && preg_match('/^_{3,}$/', (string) $token->valor) === 1) {
                    $comLacuna[] = $linha->numero;
                    break;
                }
            }
        }

        if ($comLacuna !== []) {
            throw CodigoIncompleto::nasLinhas($comLacuna);
        }
    }

    /** @return array<string, mixed> o traço do código do jogador nos dados dele, registradores em 0 */
    public function exemplo(Tentativa $tentativa, Tarefa $tarefa): array
    {
        try {
            $imagem = Montador::montar(Parser::analisar(self::limpar($tentativa->codigo)));

            return (new Maquina($imagem, [], $this->limite()))->executar()->traco->paraArray();
        } catch (ErroDoMontador $e) {
            return Traco::deErroDeMontagem($e);
        } catch (Throwable $e) {
            report($e);

            return Traco::deErroDeMontagem(new ErroDeMontagem('Não foi possível rodar o programa.'));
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
