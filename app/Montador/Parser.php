<?php

namespace App\Montador;

/** Entende as linhas: rótulos, instruções e as diretivas SEGMENT, PROC, DB, DW, EQU, ASSUME e END. */
final class Parser
{
    public const NOMES_RESERVADOS = [
        'AX', 'BX', 'CX', 'DX', 'SI', 'DI', 'BP', 'SP', 'AL', 'AH', 'BL', 'BH', 'CL', 'CH', 'DL', 'DH',
        'CS', 'DS', 'ES', 'SS', 'DB', 'DW', 'EQU', 'SEGMENT', 'ENDS', 'PROC', 'ENDP', 'ASSUME', 'END',
        'OFFSET', 'PTR', 'BYTE', 'WORD', 'DUP', 'SHORT', 'NEAR', 'FAR', 'MOD',
    ];

    private const DIRETIVAS_COM_NOME = ['DB', 'DW', 'EQU', 'SEGMENT', 'ENDS', 'PROC', 'ENDP'];

    public static function analisar(string $fonte): Programa
    {
        $itens = [];
        $segmento = null;
        $procs = [];
        $terminou = false;

        foreach (Lexer::analisar($fonte) as $linha) {
            if ($terminou) {
                break;
            }

            $t = $linha->tokens;
            $n = count($t);
            $numero = $linha->numero;
            $i = 0;

            while ($i + 1 < $n && $t[$i]->tipo === 'id' && $t[$i + 1]->ehOp(':')) {
                self::nomeLivre((string) $t[$i]->valor, $numero);
                $itens[] = new Item('rotulo', $numero, (string) $t[$i]->valor, $segmento);
                $i += 2;
            }
            if ($i >= $n) {
                continue;
            }

            $primeiro = $t[$i];
            if ($primeiro->tipo !== 'id') {
                throw new ErroDeMontagem('Esperava uma instrução ou uma diretiva no começo da linha.', $numero);
            }
            $v = (string) $primeiro->valor;
            $segundo = $t[$i + 1] ?? null;
            $resto = array_slice($t, $i + 2);

            if ($segundo !== null && $segundo->tipo === 'id' && in_array($segundo->valor, self::DIRETIVAS_COM_NOME, true)) {
                self::nomeLivre($v, $numero);
                $dir = (string) $segundo->valor;

                switch ($dir) {
                    case 'SEGMENT':
                        if ($segmento !== null) {
                            throw new ErroDeMontagem("Feche o segmento {$segmento} com ENDS antes de abrir {$v}.", $numero);
                        }
                        $segmento = $v;
                        $itens[] = new Item('segmento', $numero, $v, $v);
                        break;
                    case 'ENDS':
                        if ($segmento !== $v) {
                            throw new ErroDeMontagem("ENDS {$v} não combina com o segmento aberto.", $numero);
                        }
                        $itens[] = new Item('fim_segmento', $numero, $v, $v);
                        $segmento = null;
                        break;
                    case 'PROC':
                        self::exigirSegmento($segmento, $numero);
                        if ($procs !== []) {
                            throw new ErroDeMontagem("Feche a rotina {$procs[0]} com ENDP antes de abrir {$v}.", $numero);
                        }
                        $procs[] = $v;
                        $itens[] = new Item('proc', $numero, $v, $segmento);
                        break;
                    case 'ENDP':
                        if ($procs !== [$v]) {
                            throw new ErroDeMontagem("ENDP {$v} não combina com a rotina aberta.", $numero);
                        }
                        $procs = [];
                        $itens[] = new Item('fim_proc', $numero, $v, $segmento);
                        break;
                    case 'EQU':
                        if ($resto === []) {
                            throw new ErroDeMontagem("EQU {$v} precisa de um valor.", $numero);
                        }
                        $itens[] = new Item('equ', $numero, $v, $segmento, tokens: $resto);
                        break;
                    default: // DB, DW
                        self::exigirSegmento($segmento, $numero);
                        $itens[] = new Item('dados', $numero, $v, $segmento, $dir, valores: self::valores($resto, $numero));
                }

                continue;
            }

            if ($v === 'DB' || $v === 'DW') {
                self::exigirSegmento($segmento, $numero);
                $itens[] = new Item('dados', $numero, null, $segmento, $v, valores: self::valores(array_slice($t, $i + 1), $numero));

                continue;
            }
            if (in_array($v, ['SEGMENT', 'ENDS', 'PROC', 'ENDP', 'EQU'], true)) {
                throw new ErroDeMontagem("Falta o nome antes de {$v}.", $numero);
            }
            if ($v === 'ASSUME') {
                $itens[] = new Item('assume', $numero, null, $segmento);

                continue;
            }
            if ($v === 'END') {
                if ($segmento !== null) {
                    throw new ErroDeMontagem("Falta ENDS para fechar o segmento {$segmento} antes do END.", $numero);
                }
                if ($procs !== []) {
                    throw new ErroDeMontagem("Falta ENDP para fechar a rotina {$procs[0]}.", $numero);
                }
                $entrada = null;
                if (isset($t[$i + 1])) {
                    if ($t[$i + 1]->tipo !== 'id' || isset($t[$i + 2])) {
                        throw new ErroDeMontagem('Depois de END só pode vir o rótulo onde o programa começa.', $numero);
                    }
                    $entrada = (string) $t[$i + 1]->valor;
                }
                $itens[] = new Item('end', $numero, $entrada, null);
                $terminou = true;

                continue;
            }

            self::exigirSegmento($segmento, $numero);
            $itens[] = new Item(
                'instrucao',
                $numero,
                $v,
                $segmento,
                texto: trim(substr($linha->texto, $primeiro->pos)),
                operandos: self::dividir(array_slice($t, $i + 1), $numero),
            );
        }

        if (! $terminou) {
            throw new ErroDeMontagem('Falta a diretiva END no fim do programa (por exemplo, END INICIO).');
        }

        return new Programa($itens);
    }

    private static function exigirSegmento(?string $segmento, int $linha): void
    {
        if ($segmento === null) {
            throw new ErroDeMontagem('Isto precisa ficar dentro de um SEGMENT ... ENDS.', $linha);
        }
    }

    private static function nomeLivre(string $nome, int $linha): void
    {
        if (in_array($nome, self::NOMES_RESERVADOS, true) || Instrucoes::existe($nome)) {
            throw new ErroDeMontagem("O nome {$nome} é reservado e não pode ser usado como rótulo ou variável.", $linha);
        }
    }

    /**
     * Divide por vírgulas fora de parênteses e colchetes.
     *
     * @param  list<Token>  $tokens
     * @return list<list<Token>>
     */
    private static function dividir(array $tokens, int $linha): array
    {
        if ($tokens === []) {
            return [];
        }

        $grupos = [];
        $atual = [];
        $nivel = 0;
        foreach ($tokens as $token) {
            if ($token->ehOp('(') || $token->ehOp('[')) {
                $nivel++;
            } elseif ($token->ehOp(')') || $token->ehOp(']')) {
                $nivel--;
                if ($nivel < 0) {
                    throw new ErroDeMontagem('Parêntese ou colchete fechado sem ter sido aberto.', $linha);
                }
            }

            if ($nivel === 0 && $token->ehOp(',')) {
                if ($atual === []) {
                    throw new ErroDeMontagem('Há uma vírgula sem valor antes dela.', $linha);
                }
                $grupos[] = $atual;
                $atual = [];

                continue;
            }
            $atual[] = $token;
        }
        if ($nivel !== 0) {
            throw new ErroDeMontagem('Parêntese ou colchete aberto e não fechado.', $linha);
        }
        if ($atual === []) {
            throw new ErroDeMontagem('A linha termina em vírgula, faltando um valor.', $linha);
        }
        $grupos[] = $atual;

        return $grupos;
    }

    /**
     * @param  list<Token>  $tokens
     * @return list<ValorDeDados>
     */
    private static function valores(array $tokens, int $linha): array
    {
        if ($tokens === []) {
            throw new ErroDeMontagem('Faltam os valores depois de DB/DW.', $linha);
        }

        $valores = [];
        foreach (self::dividir($tokens, $linha) as $grupo) {
            $valores[] = self::valor($grupo, $linha);
        }

        return $valores;
    }

    /** @param list<Token> $grupo */
    private static function valor(array $grupo, int $linha): ValorDeDados
    {
        if (count($grupo) === 1 && $grupo[0]->ehOp('?')) {
            return new ValorDeDados('indef');
        }
        if (count($grupo) === 1 && $grupo[0]->tipo === 'str') {
            return new ValorDeDados('texto', texto: (string) $grupo[0]->valor);
        }

        foreach ($grupo as $k => $token) {
            if ($token->ehId('DUP')) {
                $contagem = array_slice($grupo, 0, $k);
                $dentro = array_slice($grupo, $k + 1);
                if ($contagem === [] || count($dentro) < 3 || ! $dentro[0]->ehOp('(') || ! end($dentro)->ehOp(')')) {
                    throw new ErroDeMontagem('Use DUP assim: 10 DUP (0).', $linha);
                }

                return new ValorDeDados('dup', tokens: $contagem, itens: self::valores(array_slice($dentro, 1, -1), $linha));
            }
        }

        return new ValorDeDados('expr', tokens: $grupo);
    }
}
