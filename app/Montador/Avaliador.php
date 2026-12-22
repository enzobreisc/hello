<?php

namespace App\Montador;

/** Calcula expressões de montagem: + - * / ( ) OFFSET $ nomes, números e 'c'. Sem eval: é um descendente recursivo. */
final class Avaliador
{
    private const PROFUNDIDADE_MAXIMA = 60;

    private int $i = 0;

    private int $profundidade = 0;

    /** @param list<Token> $tokens */
    private function __construct(private readonly array $tokens, private readonly Simbolos $simbolos, private readonly int $linha) {}

    /** @param list<Token> $tokens */
    public static function avaliar(array $tokens, Simbolos $simbolos, int $linha): Valor
    {
        $a = new self($tokens, $simbolos, $linha);
        $valor = $a->soma();
        if (isset($tokens[$a->i])) {
            throw new ErroDeMontagem('Não entendi esta parte da expressão: '.self::mostrar($tokens[$a->i]).'.', $linha);
        }

        return $valor;
    }

    private function soma(): Valor
    {
        $a = $this->produto();
        while (isset($this->tokens[$this->i]) && ($this->tokens[$this->i]->ehOp('+') || $this->tokens[$this->i]->ehOp('-'))) {
            $menos = $this->tokens[$this->i]->ehOp('-');
            $this->i++;
            $b = $this->produto();
            $a = $menos ? $this->subtrair($a, $b) : $this->somar($a, $b);
        }

        return $a;
    }

    private function produto(): Valor
    {
        $a = $this->unario();
        while (isset($this->tokens[$this->i])) {
            $t = $this->tokens[$this->i];
            if ($t->ehOp('*') || $t->ehOp('/') || $t->ehId('MOD')) {
                $this->i++;
                $b = $this->unario();
                if ($a->tipo !== 'num' || $b->tipo !== 'num') {
                    throw new ErroDeMontagem('Só dá para multiplicar ou dividir constantes, não endereços.', $this->linha);
                }
                if ($t->ehOp('*')) {
                    if ($a->v !== 0 && abs($b->v) > intdiv(0xFFFFFFFF, abs($a->v))) {
                        throw new ErroDeMontagem('A constante ficou grande demais.', $this->linha);
                    }
                    $a = new Valor($this->limitar($a->v * $b->v));
                } else {
                    if ($b->v === 0) {
                        throw new ErroDeMontagem('Divisão por zero na expressão.', $this->linha);
                    }
                    $a = new Valor($t->ehOp('/') ? intdiv($a->v, $b->v) : $a->v % $b->v);
                }

                continue;
            }
            break;
        }

        return $a;
    }

    private function unario(): Valor
    {
        $t = $this->tokens[$this->i] ?? null;
        if ($t === null) {
            throw new ErroDeMontagem('A expressão está incompleta.', $this->linha);
        }
        if ($t->ehOp('-') || $t->ehOp('+')) {
            $this->i++;
            $v = $this->unario();
            if ($v->tipo !== 'num') {
                throw new ErroDeMontagem('O sinal só vale para constantes.', $this->linha);
            }

            return $t->ehOp('-') ? new Valor(-$v->v) : $v;
        }
        if ($t->ehId('OFFSET')) {
            $this->i++;
            $v = $this->unario();
            if ($v->tipo !== 'mem') {
                throw new ErroDeMontagem('OFFSET precisa de uma variável.', $this->linha);
            }

            return new Valor($v->v);
        }

        return $this->primario();
    }

    private function primario(): Valor
    {
        $t = $this->tokens[$this->i];
        $this->i++;

        if ($t->tipo === 'num') {
            return new Valor((int) $t->valor);
        }
        if ($t->tipo === 'str') {
            $s = (string) $t->valor;
            if ($s === '' || strlen($s) > 2) {
                throw new ErroDeMontagem('Um texto dentro de uma expressão precisa ter 1 ou 2 letras.', $this->linha);
            }

            return new Valor(strlen($s) === 1 ? ord($s) : (ord($s[0]) << 8) | ord($s[1]));
        }
        if ($t->ehOp('$')) {
            return new Valor($this->simbolos->contador(), 'mem');
        }
        if ($t->ehOp('(')) {
            if (++$this->profundidade > self::PROFUNDIDADE_MAXIMA) {
                throw new ErroDeMontagem('Parênteses demais na expressão.', $this->linha);
            }
            $v = $this->soma();
            $this->profundidade--;
            if (! isset($this->tokens[$this->i]) || ! $this->tokens[$this->i]->ehOp(')')) {
                throw new ErroDeMontagem('Falta fechar o parêntese.', $this->linha);
            }
            $this->i++;

            return $v;
        }
        if ($t->tipo === 'id') {
            $nome = (string) $t->valor;
            if (in_array($nome, ['AX', 'BX', 'CX', 'DX', 'SI', 'DI', 'BP', 'SP', 'AL', 'AH', 'BL', 'BH', 'CL', 'CH', 'DL', 'DH', 'CS', 'DS', 'ES', 'SS'], true)) {
                throw new ErroDeMontagem("O registrador {$nome} não pode entrar em uma constante.", $this->linha);
            }

            return $this->simbolos->valorDe($nome, $this->linha);
        }

        throw new ErroDeMontagem('Não entendi esta parte da expressão: '.self::mostrar($t).'.', $this->linha);
    }

    private function somar(Valor $a, Valor $b): Valor
    {
        if ($a->tipo === 'mem' && $b->tipo === 'mem') {
            throw new ErroDeMontagem('Não dá para somar dois endereços.', $this->linha);
        }
        if ($a->tipo === 'seg' || $b->tipo === 'seg') {
            throw new ErroDeMontagem('Não dá para fazer conta com um segmento.', $this->linha);
        }
        $tipo = $a->tipo === 'mem' || $b->tipo === 'mem' ? 'mem' : 'num';

        return new Valor($this->limitar($a->v + $b->v), $tipo, $a->tam ?? $b->tam);
    }

    private function subtrair(Valor $a, Valor $b): Valor
    {
        if ($a->tipo === 'seg' || $b->tipo === 'seg') {
            throw new ErroDeMontagem('Não dá para fazer conta com um segmento.', $this->linha);
        }
        if ($a->tipo === 'num' && $b->tipo === 'mem') {
            throw new ErroDeMontagem('Não dá para subtrair um endereço de uma constante.', $this->linha);
        }
        if ($a->tipo === 'mem' && $b->tipo === 'mem') {
            return new Valor($a->v - $b->v);
        }

        return new Valor($this->limitar($a->v - $b->v), $a->tipo, $a->tam);
    }

    private function limitar(int $v): int
    {
        if (abs($v) > 0xFFFFFFFF) {
            throw new ErroDeMontagem('A constante ficou grande demais.', $this->linha);
        }

        return $v;
    }

    private static function mostrar(Token $t): string
    {
        return "'".(is_int($t->valor) ? (string) $t->valor : $t->valor)."'";
    }
}
