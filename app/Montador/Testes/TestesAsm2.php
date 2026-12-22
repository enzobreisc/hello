<?php

namespace App\Montador\Testes;

use App\Montador\Afirma;
use App\Montador\Bancada;
use App\Montador\Maquina;
use App\Montador\TesteFalhou;
use Closure;

/** Inverter um texto (asm-2). Os nomes e as ideias vêm de docs/testes/asm-2.md. */
final class TestesAsm2
{
    /** @return array<string, Closure(Bancada): void> */
    public static function casos(): array
    {
        return [
            'asm-2-e1-t1' => function (Bancada $b): void {
                $e = $b->executar(['TEXTO' => 'olleh']);
                Afirma::texto($e, 'TEXTO', 'hello');
            },
            'asm-2-e1-t2' => function (Bancada $b): void {
                $e = $b->executar(['TEXTO' => 'olleh', 'TEXTO2' => 'odnum'], opcionais: ['TEXTO2']);
                Afirma::escritasSoEm($e, ['TEXTO', 'TEXTO2']);
            },
            'asm-2-e1-t3' => function (Bancada $b): void {
                $encontrou = false;
                $b->executar(
                    ['TEXTO' => 'olleh'],
                    depois: function (Maquina $m) use (&$encontrou): void {
                        $encontrou = $encontrou || ($m->reg('SI') === 2 && $m->reg('DI') === 2);
                    },
                );
                if (! $encontrou) {
                    throw new TesteFalhou('Os ponteiros SI e DI não se encontraram no byte do meio, como esperado.');
                }
            },
            'asm-2-e2-t1' => function (Bancada $b): void {
                Afirma::texto($b->executar(['TEXTO' => 'abcd']), 'TEXTO', 'dcba');
            },
            'asm-2-e2-t2' => function (Bancada $b): void {
                Afirma::texto($b->executar(['TEXTO' => 'abc']), 'TEXTO', 'cba');
            },
            'asm-2-e2-t3' => function (Bancada $b): void {
                $e = $b->executar(['TEXTO' => 'x']);
                Afirma::texto($e, 'TEXTO', 'x');
                Afirma::semEscritasEm($e, 'TEXTO');
            },
            'asm-2-e2-t4' => function (Bancada $b): void {
                $m = $b->maquina(['TEXTO' => '']);
                $e = Bancada::rotina($m, 'INVERTE', ['SI' => 0, 'CX' => 0]);
                Afirma::semEscritas($e);
                Afirma::instrucoesAte($e, 6);
                $tamanho = count($m->imagem->dados);
                if (substr($e->memoria, 0, $tamanho) !== implode('', array_map('chr', $m->imagem->dados))) {
                    throw new TesteFalhou('A memória mudou, mas o texto vazio não deveria ser tocado.');
                }
            },
            'asm-2-e3-t1' => function (Bancada $b): void {
                $m = $b->maquina(['TEXTO' => 'olleh']);
                $e = Bancada::rotina($m, 'INVERTE', ['SI' => 0, 'CX' => 5, 'DI' => 0x1234, 'BX' => 0x5678]);
                Afirma::registradores($e, ['SI' => 0, 'CX' => 5, 'DI' => 0x1234, 'BX' => 0x5678]);
            },
            'asm-2-e3-t2' => function (Bancada $b): void {
                $m = $b->maquina(['TEXTO' => 'olleh']);
                $regs = ['SI' => Bancada::endereco($m, 'TEXTO'), 'CX' => 5];
                Bancada::rotina($m, 'INVERTE', $regs);
                $e = Bancada::rotina($m, 'INVERTE', $regs);
                Afirma::texto($e, 'TEXTO', 'olleh');
            },
            'asm-2-e3-t3' => function (Bancada $b): void {
                $e = $b->executar(['TEXTO' => 'olleh', 'TEXTO2' => 'odnum']);
                Afirma::saida($e, "hello\r\nmundo\r\n");
            },
        ];
    }
}
