<?php

namespace App\Montador;

use Closure;

/**
 * A bancada onde um teste escondido roda o programa do jogador:
 * troca os dados, suja os registradores e entrega a execução para o teste conferir.
 */
final class Bancada
{
    /** Valor com que os testes escondidos sujam os registradores (no terminal do jogador eles começam em 0). */
    public const SUJO = 0xA5A5;

    public function __construct(private readonly Programa $programa, private readonly int $limite = Maquina::LIMITE_PADRAO) {}

    /**
     * @param  array<string, list<int>|string>  $dados  variáveis DB/DW a trocar (as que faltarem no programa são erro)
     * @param  array<string, int>  $registradores
     * @param  list<string>  $opcionais  variáveis em $dados que podem não existir no programa
     */
    public function maquina(array $dados = [], array $registradores = [], array $opcionais = []): Maquina
    {
        $programa = $this->programa;
        foreach ($dados as $nome => $valores) {
            if (in_array($nome, $opcionais, true) && ! $programa->temVariavel($nome)) {
                continue;
            }
            $programa = $programa->comDados($nome, $valores);
        }

        $sujos = array_fill_keys(['AX', 'BX', 'CX', 'DX', 'SI', 'DI', 'BP'], self::SUJO);

        try {
            $imagem = Montador::montar($programa);
        } catch (ErroDeMontagem) {
            // A mensagem do montador poderia citar o valor que o teste colocou (ex.: "40000 não cabe em um byte").
            throw new TesteFalhou('O programa não monta com os dados deste teste. Confira se as variáveis usam DB ou DW como no enunciado.');
        }

        return new Maquina($imagem, $registradores + $sujos, $this->limite);
    }

    /**
     * Roda o programa inteiro. Reprova se ele errar ou passar do limite de instruções.
     *
     * @param  array<string, list<int>|string>  $dados
     * @param  array<string, int>  $registradores
     * @param  list<string>  $opcionais
     */
    public function executar(array $dados = [], array $registradores = [], array $opcionais = [], ?Closure $antes = null, ?Closure $depois = null): Execucao
    {
        $m = $this->maquina($dados, $registradores, $opcionais);
        $m->antes = $antes;
        $m->depois = $depois;

        return self::exigirConclusao($m->executar());
    }

    /**
     * Roda só uma rotina (PROC), como se um CALL a tivesse chamado.
     *
     * @param  array<string, int>  $registradores
     */
    public static function rotina(Maquina $m, string $nome, array $registradores = []): Execucao
    {
        if (! isset($m->imagem->rotulos[strtoupper($nome)])) {
            throw new TesteFalhou("Não encontrei a rotina {$nome}: declare-a com PROC.");
        }

        return self::exigirConclusao($m->chamarRotina($nome, $registradores));
    }

    public static function exigirConclusao(Execucao $e): Execucao
    {
        if ($e->status === 'interrompido') {
            throw new TesteFalhou('O programa passou do limite de '.number_format(Maquina::LIMITE_PADRAO, 0, ',', '.').' instruções e foi interrompido.');
        }
        if ($e->status === 'erro' && $e->erro !== null) {
            throw new TesteFalhou('O programa parou com erro. '.$e->erro->textoParaJogador());
        }

        return $e;
    }

    /** Endereço de uma variável do programa montado. */
    public static function endereco(Maquina $m, string $variavel): int
    {
        return $m->imagem->variaveis[strtoupper($variavel)]['endereco']
            ?? throw new TesteFalhou("O programa precisa declarar a variável {$variavel}.");
    }
}
