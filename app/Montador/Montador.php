<?php

namespace App\Montador;

/**
 * Liga o Programa: dá endereço às variáveis, calcula os EQU, monta os bytes dos dados
 * e resolve os operandos de cada instrução. Cada erro leva a linha do jogador.
 *
 * Duas passadas: a primeira só mede (tamanhos, rótulos, EQU), a segunda emite.
 */
final class Montador implements Simbolos
{
    public const MEMORIA = 65536;

    private const SEGMENTO_BASE = 0x0915;

    private const REG16 = ['AX', 'BX', 'CX', 'DX', 'SI', 'DI', 'BP', 'SP'];

    private const REG8 = ['AL', 'CL', 'DL', 'BL', 'AH', 'CH', 'DH', 'BH'];

    private const SEG = ['ES', 'CS', 'SS', 'DS'];

    /** @var array<string, array{t: string, linha: int, off?: int, tam?: int, idx?: int, valor?: int, tokens?: list<Token>, loc?: int}> */
    private array $tabela = [];

    /** @var array<string, Valor> */
    private array $equAvaliados = [];

    /** @var array<string, bool> */
    private array $equEmAvaliacao = [];

    private int $contador = 0;

    private function __construct(private readonly Programa $programa) {}

    public static function montar(Programa $programa): Imagem
    {
        return (new self($programa))->processar();
    }

    private function processar(): Imagem
    {
        /** @var array<int, int> $inicioDosDados índice do item => offset no segmento de dados */
        $inicioDosDados = [];
        $segmentos = [];
        $segmentoDeDados = null;
        $primeiroComCodigo = null;
        $offset = 0;
        $ip = 0;
        $entrada = null;
        $linhaDoEnd = 0;

        // Passada 1: tamanhos, rótulos e EQU.
        foreach ($this->programa->itens as $k => $item) {
            $this->contador = $offset;
            switch ($item->tipo) {
                case 'segmento':
                    $valor = self::SEGMENTO_BASE + count($segmentos);
                    $segmentos[(string) $item->nome] = $valor;
                    $this->definir((string) $item->nome, ['t' => 'seg', 'linha' => $item->linha, 'valor' => $valor]);
                    break;
                case 'rotulo':
                case 'proc':
                    $this->definir((string) $item->nome, ['t' => 'cod', 'linha' => $item->linha, 'idx' => $ip]);
                    break;
                case 'instrucao':
                    $primeiroComCodigo ??= $item->segmento;
                    $ip++;
                    break;
                case 'dados':
                    $segmentoDeDados ??= $item->segmento;
                    if ($item->segmento !== $segmentoDeDados) {
                        throw new ErroDeMontagem("Só um segmento pode ter dados (DB/DW). Os dados já estão em {$segmentoDeDados}.", $item->linha);
                    }
                    $unidade = $item->diretiva === 'DB' ? 1 : 2;
                    $inicioDosDados[$k] = $offset;
                    if ($item->nome !== null) {
                        $this->definir($item->nome, ['t' => 'dado', 'linha' => $item->linha, 'off' => $offset, 'tam' => $unidade]);
                    }
                    $offset += $this->medir($item->valores, $unidade, $item->linha);
                    if ($offset > self::MEMORIA) {
                        throw new ErroDeMontagem('Os dados passam de 64 KB, o tamanho da memória simulada.', $item->linha);
                    }
                    break;
                case 'equ':
                    $this->definir((string) $item->nome, [
                        't' => 'equ', 'linha' => $item->linha, 'tokens' => $item->tokens,
                        'loc' => $item->segmento !== null && $item->segmento === $segmentoDeDados ? $offset : 0,
                    ]);
                    break;
                case 'end':
                    $entrada = $item->nome;
                    $linhaDoEnd = $item->linha;
                    break;
            }
        }

        // Passada 2: bytes dos dados e instruções.
        $dados = [];
        $codigo = [];
        foreach ($this->programa->itens as $k => $item) {
            if ($item->tipo === 'dados') {
                $this->contador = $inicioDosDados[$k];
                $unidade = $item->diretiva === 'DB' ? 1 : 2;
                foreach ($item->valores as $v) {
                    array_push($dados, ...$this->emitir($v, $unidade, $item->linha));
                }
            } elseif ($item->tipo === 'instrucao') {
                $this->contador = 0;
                $codigo[] = $this->instrucao($item);
            }
        }

        $indiceDaEntrada = 0;
        if ($entrada !== null) {
            $s = $this->tabela[$entrada] ?? null;
            if ($s === null || $s['t'] !== 'cod') {
                throw new ErroDeMontagem("O END aponta para {$entrada}, que não é um rótulo de código.", $linhaDoEnd);
            }
            $indiceDaEntrada = $s['idx'] ?? 0;
        }

        $variaveis = [];
        $rotulos = [];
        foreach ($this->tabela as $nome => $s) {
            if ($s['t'] === 'dado') {
                $variaveis[$nome] = ['endereco' => $s['off'] ?? 0, 'tam' => $s['tam'] ?? 1, 'bytes' => 0];
            } elseif ($s['t'] === 'cod') {
                $rotulos[$nome] = $s['idx'] ?? 0;
            }
        }
        $variaveis = $this->medirVariaveis($variaveis, $offset);

        return new Imagem(
            $codigo,
            $dados,
            $variaveis,
            $rotulos,
            $indiceDaEntrada,
            $segmentos,
            $segmentoDeDados !== null ? $segmentos[$segmentoDeDados] : 0x0905,
            $primeiroComCodigo !== null ? $segmentos[$primeiroComCodigo] : self::SEGMENTO_BASE,
        );
    }

    /**
     * Quantos bytes cada variável ocupa: do seu endereço até o da próxima declaração.
     *
     * @param  array<string, array{endereco: int, tam: int, bytes: int}>  $variaveis
     * @return array<string, array{endereco: int, tam: int, bytes: int}>
     */
    private function medirVariaveis(array $variaveis, int $fim): array
    {
        $enderecos = array_values(array_unique(array_map(fn ($v) => $v['endereco'], $variaveis)));
        sort($enderecos);
        foreach ($variaveis as $nome => $v) {
            $proximo = $fim;
            foreach ($enderecos as $e) {
                if ($e > $v['endereco']) {
                    $proximo = $e;
                    break;
                }
            }
            $variaveis[$nome]['bytes'] = $proximo - $v['endereco'];
        }

        return $variaveis;
    }

    /** @param array{t: string, linha: int, off?: int, tam?: int, idx?: int, valor?: int, tokens?: list<Token>, loc?: int} $simbolo */
    private function definir(string $nome, array $simbolo): void
    {
        if (isset($this->tabela[$nome])) {
            throw new ErroDeMontagem("O nome {$nome} já foi definido na linha {$this->tabela[$nome]['linha']}.", $simbolo['linha']);
        }
        $this->tabela[$nome] = $simbolo;
    }

    // --- Simbolos ---

    public function contador(): int
    {
        return $this->contador;
    }

    public function valorDe(string $nome, int $linha): Valor
    {
        $s = $this->tabela[$nome] ?? null;
        if ($s === null) {
            throw new ErroDeMontagem("O nome {$nome} não foi definido (ou só aparece mais adiante).", $linha);
        }

        return match ($s['t']) {
            'dado' => new Valor($s['off'] ?? 0, 'mem', $s['tam'] ?? null),
            'seg' => new Valor($s['valor'] ?? 0, 'seg'),
            'equ' => $this->valorDoEqu($nome, $s['tokens'] ?? [], $s['loc'] ?? 0, $s['linha']),
            default => throw new ErroDeMontagem("{$nome} é um rótulo de código: só pode ser usado em saltos e CALL.", $linha),
        };
    }

    /** @param list<Token> $tokens */
    private function valorDoEqu(string $nome, array $tokens, int $loc, int $linha): Valor
    {
        if (isset($this->equAvaliados[$nome])) {
            return $this->equAvaliados[$nome];
        }
        if (isset($this->equEmAvaliacao[$nome])) {
            throw new ErroDeMontagem("O EQU {$nome} depende dele mesmo.", $linha);
        }
        $this->equEmAvaliacao[$nome] = true;
        $guardado = $this->contador;
        $this->contador = $loc;
        try {
            return $this->equAvaliados[$nome] = Avaliador::avaliar($tokens, $this, $linha);
        } finally {
            $this->contador = $guardado;
            unset($this->equEmAvaliacao[$nome]);
        }
    }

    // --- dados ---

    /** @param list<ValorDeDados> $valores */
    private function medir(array $valores, int $unidade, int $linha): int
    {
        $total = 0;
        foreach ($valores as $v) {
            $total += match ($v->tipo) {
                'texto' => $unidade === 1 ? strlen($v->texto) : $this->tamanhoDeTextoEmDw($v->texto, $linha),
                'lit' => count($v->numeros) * $unidade,
                'dup' => $this->contagem($v, $linha) * $this->medir($v->itens, $unidade, $linha),
                default => $unidade,
            };
            if ($total > self::MEMORIA) {
                throw new ErroDeMontagem('Os dados passam de 64 KB, o tamanho da memória simulada.', $linha);
            }
        }

        return $total;
    }

    private function tamanhoDeTextoEmDw(string $texto, int $linha): int
    {
        if ($texto === '' || strlen($texto) > 2) {
            throw new ErroDeMontagem('Com DW, um texto só pode ter 1 ou 2 letras. Use DB para textos maiores.', $linha);
        }

        return 2;
    }

    private function contagem(ValorDeDados $v, int $linha): int
    {
        $n = Avaliador::avaliar($v->tokens, $this, $linha);
        if ($n->tipo !== 'num' || $n->v < 0) {
            throw new ErroDeMontagem('O número de repetições do DUP precisa ser uma constante positiva.', $linha);
        }

        return $n->v;
    }

    /**
     * @return list<int> bytes
     */
    private function emitir(ValorDeDados $v, int $unidade, int $linha): array
    {
        switch ($v->tipo) {
            case 'indef':
                return array_fill(0, $unidade, 0);
            case 'texto':
                if ($unidade === 1) {
                    return array_map('ord', str_split($v->texto));
                }
                $texto = $v->texto;

                return $this->bytes(strlen($texto) === 1 ? ord($texto) : (ord($texto[0]) << 8) | ord($texto[1]), 2, $linha);
            case 'lit':
                $bytes = [];
                foreach ($v->numeros as $n) {
                    array_push($bytes, ...$this->bytes($n, $unidade, $linha));
                }

                return $bytes;
            case 'dup':
                $interno = [];
                foreach ($v->itens as $item) {
                    array_push($interno, ...$this->emitir($item, $unidade, $linha));
                }
                $bytes = [];
                for ($i = $this->contagem($v, $linha); $i > 0; $i--) {
                    array_push($bytes, ...$interno);
                }

                return $bytes;
            default:
                return $this->bytes(Avaliador::avaliar($v->tokens, $this, $linha)->v, $unidade, $linha);
        }
    }

    /** @return list<int> */
    private function bytes(int $n, int $unidade, int $linha): array
    {
        $this->faixa($n, $unidade, $linha);
        $n &= $unidade === 1 ? 0xFF : 0xFFFF;

        return $unidade === 1 ? [$n] : [$n & 0xFF, $n >> 8];
    }

    private function faixa(int $n, int $tam, int $linha): void
    {
        $min = $tam === 1 ? -128 : -32768;
        $max = $tam === 1 ? 255 : 65535;
        if ($n < $min || $n > $max) {
            throw new ErroDeMontagem("O valor {$n} não cabe em ".($tam === 1 ? 'um byte' : 'uma palavra de 16 bits').'.', $linha);
        }
    }

    // --- instruções ---

    private function instrucao(Item $item): Instrucao
    {
        $m = (string) $item->nome;
        $linha = $item->linha;
        $ops = $item->operandos;

        if (! Instrucoes::existe($m)) {
            throw new ErroDeMontagem("A instrução {$m} não é suportada por este montador. As aceitas são: ".implode(', ', Instrucoes::todas()).'.', $linha);
        }

        if (in_array($m, Instrucoes::ZERO, true)) {
            $this->exigir($m, $ops, 0, $linha);

            return new Instrucao($m, [], $linha, $item->texto);
        }

        if (in_array($m, Instrucoes::SALTOS, true)) {
            $this->exigir($m, $ops, 1, $linha);
            $t = $ops[0];
            if (isset($t[0]) && ($t[0]->ehId('SHORT') || $t[0]->ehId('NEAR'))) {
                $t = array_slice($t, 1);
            }
            if (count($t) !== 1 || $t[0]->tipo !== 'id') {
                throw new ErroDeMontagem("{$m} precisa do nome de um rótulo (saltos indiretos não são suportados).", $linha);
            }
            $nome = (string) $t[0]->valor;
            $s = $this->tabela[$nome] ?? null;
            if ($s === null) {
                throw new ErroDeMontagem("O rótulo {$nome} não foi definido.", $linha);
            }
            if ($s['t'] !== 'cod') {
                throw new ErroDeMontagem("{$nome} não é um rótulo de código.", $linha);
            }

            return new Instrucao($m, [new Operando('rot', $nome, valor: $s['idx'] ?? 0)], $linha, $item->texto);
        }

        if ($m === 'INT') {
            $this->exigir($m, $ops, 1, $linha);
            $o = $this->operando($ops[0], $linha);
            if ($o->tipo !== 'imm' || $o->valor !== 0x21) {
                throw new ErroDeMontagem('Só a INT 21H é suportada (imprimir e encerrar).', $linha);
            }

            return new Instrucao($m, [$o], $linha, $item->texto);
        }

        if (in_array($m, Instrucoes::UM, true)) {
            $this->exigir($m, $ops, 1, $linha);

            return $this->umOperando($m, $this->operando($ops[0], $linha), $item);
        }

        $this->exigir($m, $ops, 2, $linha);

        return $this->doisOperandos($m, $this->operando($ops[0], $linha), $this->operando($ops[1], $linha), $item);
    }

    /** @param list<list<Token>> $ops */
    private function exigir(string $m, array $ops, int $n, int $linha): void
    {
        if (count($ops) !== $n) {
            $texto = match ($n) {
                0 => 'não aceita operandos',
                1 => 'precisa de 1 operando',
                default => 'precisa de 2 operandos',
            };
            throw new ErroDeMontagem("{$m} {$texto}.", $linha);
        }
    }

    private function umOperando(string $m, Operando $o, Item $item): Instrucao
    {
        $linha = $item->linha;
        if ($o->tipo === 'imm') {
            throw new ErroDeMontagem("{$m} precisa de um registrador ou de uma posição de memória, não de uma constante.", $linha);
        }

        if ($m === 'PUSH' || $m === 'POP') {
            if ($o->tipo === 'reg' && $o->tam === 1) {
                throw new ErroDeMontagem("{$m} só funciona com 16 bits: use AX, BX, CX, DX, SI, DI, BP ou SP.", $linha);
            }
            if ($o->tipo === 'mem' && $o->tam === 1) {
                throw new ErroDeMontagem("{$m} só funciona com 16 bits.", $linha);
            }
            if ($m === 'POP' && $o->nome === 'CS') {
                throw new ErroDeMontagem('POP CS não é permitido.', $linha);
            }
            $o->tam = 2;

            return new Instrucao($m, [$o], $linha, $item->texto, 2);
        }

        if ($o->tipo === 'seg') {
            throw new ErroDeMontagem("{$m} não aceita registrador de segmento.", $linha);
        }
        if ($o->tam === null) {
            throw new ErroDeMontagem("Não sei o tamanho do acesso à memória em {$m}: escreva BYTE PTR ou WORD PTR.", $linha);
        }

        return new Instrucao($m, [$o], $linha, $item->texto, $o->tam);
    }

    private function doisOperandos(string $m, Operando $d, Operando $s, Item $item): Instrucao
    {
        $linha = $item->linha;

        if ($d->tipo === 'imm') {
            throw new ErroDeMontagem("O destino de {$m} não pode ser uma constante.", $linha);
        }
        if ($d->tipo === 'mem' && $s->tipo === 'mem') {
            throw new ErroDeMontagem("{$m} não aceita duas posições de memória ao mesmo tempo: passe por um registrador.", $linha);
        }
        if ($m === 'XCHG' && $s->tipo === 'imm') {
            throw new ErroDeMontagem('XCHG troca dois lugares, não aceita constante.', $linha);
        }

        if ($d->tipo === 'seg' || $s->tipo === 'seg') {
            if ($m !== 'MOV') {
                throw new ErroDeMontagem("{$m} não aceita registrador de segmento.", $linha);
            }
            if ($d->tipo === 'seg' && $d->nome === 'CS') {
                throw new ErroDeMontagem('O CS não pode ser alterado com MOV.', $linha);
            }
            if ($d->tipo === 'seg' && $s->tipo === 'imm') {
                throw new ErroDeMontagem("O registrador {$d->nome} não aceita constante: carregue em AX e depois use MOV {$d->nome}, AX.", $linha);
            }
            $outro = $d->tipo === 'seg' ? $s : $d;
            if (($outro->tipo === 'reg' && $outro->tam === 1) || ($outro->tipo === 'mem' && $outro->tam === 1) || $outro->tipo === 'seg') {
                throw new ErroDeMontagem('Registrador de segmento só se move de/para um registrador de 16 bits ou uma palavra de memória.', $linha);
            }
            $outro->tam = 2;

            return new Instrucao($m, [$d, $s], $linha, $item->texto, 2);
        }

        if ($d->tam !== null && $s->tam !== null && $d->tam !== $s->tam) {
            throw new ErroDeMontagem("Os operandos de {$m} têm tamanhos diferentes (um é byte e o outro é palavra de 16 bits).", $linha);
        }
        $tam = $d->tam ?? $s->tam;
        if ($tam === null) {
            throw new ErroDeMontagem("Não sei o tamanho do acesso à memória em {$m}: escreva BYTE PTR ou WORD PTR.", $linha);
        }
        $d->tam = $tam;
        $s->tam = $tam;
        if ($s->tipo === 'imm') {
            $this->faixa($s->valor, $tam, $linha);
        }

        return new Instrucao($m, [$d, $s], $linha, $item->texto, $tam);
    }

    // --- operandos ---

    /** @param list<Token> $t */
    private function operando(array $t, int $linha): Operando
    {
        $tam = null;
        if (count($t) >= 2 && $t[0]->tipo === 'id' && ($t[0]->valor === 'BYTE' || $t[0]->valor === 'WORD') && $t[1]->ehId('PTR')) {
            $tam = $t[0]->valor === 'BYTE' ? 1 : 2;
            $t = array_slice($t, 2);
        }
        if ($t === []) {
            throw new ErroDeMontagem('Falta o operando.', $linha);
        }

        if (count($t) === 1 && $t[0]->tipo === 'id') {
            $nome = (string) $t[0]->valor;
            if (in_array($nome, self::REG16, true)) {
                return new Operando('reg', $nome, 2);
            }
            if (in_array($nome, self::REG8, true)) {
                return new Operando('reg', $nome, 1);
            }
            if (in_array($nome, self::SEG, true)) {
                return new Operando('seg', $nome, 2);
            }
        }

        foreach ($t as $k => $token) {
            if ($token->ehOp('[')) {
                return $this->memoria(array_slice($t, 0, $k), array_slice($t, $k), $tam, $linha);
            }
        }

        $v = Avaliador::avaliar($t, $this, $linha);
        if ($v->tipo === 'mem') {
            return new Operando('mem', tam: $tam ?? $v->tam, valor: $v->v);
        }

        return new Operando('imm', valor: $v->v);
    }

    /**
     * Um termo de dentro dos colchetes: um registrador de endereço ou um deslocamento.
     *
     * @param  list<Token>  $termo
     * @param  list<string>  $regs
     */
    private function fecharTermo(array $termo, int $sinal, array &$regs, int &$desloc, ?int &$tamDaVariavel, int $linha): void
    {
        if ($termo === []) {
            throw new ErroDeMontagem('Falta um valor dentro dos colchetes.', $linha);
        }
        if (count($termo) === 1 && $termo[0]->tipo === 'id' && in_array($termo[0]->valor, ['BX', 'BP', 'SI', 'DI'], true)) {
            if ($sinal < 0) {
                throw new ErroDeMontagem('Não dá para subtrair um registrador de endereço.', $linha);
            }
            $regs[] = (string) $termo[0]->valor;

            return;
        }

        $v = Avaliador::avaliar($termo, $this, $linha);
        if ($v->tipo === 'seg') {
            throw new ErroDeMontagem('Um segmento não pode ser usado como deslocamento.', $linha);
        }
        $desloc += $sinal * $v->v;
        $tamDaVariavel ??= $v->tam;
    }

    /**
     * @param  list<Token>  $antes  o que vem antes do colchete (NUMS em NUMS[SI])
     * @param  list<Token>  $colchete  `[` ... `]`
     */
    private function memoria(array $antes, array $colchete, ?int $tam, int $linha): Operando
    {
        if (count($colchete) < 3 || ! end($colchete)->ehOp(']')) {
            throw new ErroDeMontagem('Os colchetes estão incompletos ou vazios, ou há algo depois deles.', $linha);
        }
        $dentro = array_slice($colchete, 1, -1);

        $desloc = 0;
        $tamDaVariavel = null;
        if ($antes !== []) {
            $v = Avaliador::avaliar($antes, $this, $linha);
            if ($v->tipo === 'seg') {
                throw new ErroDeMontagem('Um segmento não pode ser usado como deslocamento.', $linha);
            }
            $desloc += $v->v;
            $tamDaVariavel = $v->tam;
        }

        $regs = [];
        $termo = [];
        $sinal = 1;
        $nivel = 0;
        foreach ($dentro as $token) {
            if ($nivel === 0 && ($token->ehOp('+') || $token->ehOp('-'))) {
                if ($termo !== []) {
                    $this->fecharTermo($termo, $sinal, $regs, $desloc, $tamDaVariavel, $linha);
                    $termo = [];
                    $sinal = 1;
                }
                $sinal *= $token->ehOp('-') ? -1 : 1;

                continue;
            }
            if ($token->ehOp('(')) {
                $nivel++;
            } elseif ($token->ehOp(')')) {
                $nivel--;
            }
            $termo[] = $token;
        }
        $this->fecharTermo($termo, $sinal, $regs, $desloc, $tamDaVariavel, $linha);

        $bases = array_values(array_filter($regs, fn ($r) => $r === 'BX' || $r === 'BP'));
        $indices = array_values(array_filter($regs, fn ($r) => $r === 'SI' || $r === 'DI'));
        if (count($bases) > 1 || count($indices) > 1) {
            throw new ErroDeMontagem('Endereçamento inválido: use no máximo um registrador base (BX ou BP) e um índice (SI ou DI).', $linha);
        }

        return new Operando('mem', tam: $tam ?? $tamDaVariavel, valor: $desloc, base: $bases[0] ?? null, indice: $indices[0] ?? null);
    }
}
