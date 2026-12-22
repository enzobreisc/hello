<?php

namespace App\Montador;

use Closure;

/**
 * O processador simulado: 12 registradores de 16 bits, 6 flags e 64 KB de memória.
 *
 * Modelo simplificado: um único bloco de 64 KB. Os dados ficam a partir do endereço 0
 * e a pilha desce a partir do topo (SP = 0000 equivale a 10000h). Os segmentos existem
 * como valores nos registradores (MOV AX, DADOS), mas não deslocam os endereços.
 * O código não fica na memória: CALL empilha o índice da próxima instrução.
 */
final class Maquina
{
    public const LIMITE_PADRAO = 10_000;

    private const NOMES_DE_REGISTRADORES = ['AX', 'BX', 'CX', 'DX', 'SI', 'DI', 'BP', 'SP', 'DS', 'ES', 'SS', 'CS'];

    private const NOMES_DE_FLAGS = ['CF', 'PF', 'AF', 'ZF', 'SF', 'OF'];

    /** Endereço de retorno que significa "a rotina chamada por chamarRotina() terminou". */
    private const SENTINELA = 0xFFFF;

    private const SAIDA_MAXIMA = 65_536;

    /** 8 bits: nome => [registrador de 16 bits, deslocamento]. */
    private const METADES = [
        'AL' => ['AX', 0], 'AH' => ['AX', 8], 'BL' => ['BX', 0], 'BH' => ['BX', 8],
        'CL' => ['CX', 0], 'CH' => ['CX', 8], 'DL' => ['DX', 0], 'DH' => ['DX', 8],
    ];

    /** Chamado antes e depois de cada instrução (usado pelos testes escondidos). */
    public ?Closure $antes = null;

    public ?Closure $depois = null;

    /** @var array<string, int> */
    private array $regs;

    /** @var array<string, int> */
    private array $flags;

    private string $mem;

    private int $ip;

    private int $tamanhoDosDados;

    private ?string $parar = null;

    private string $saida = '';

    private string $saidaDoPasso = '';

    /** @var list<array{endereco: int, antes: int, depois: int}> */
    private array $escritas = [];

    /** @var list<array<string, int|string>> */
    private array $pilhaDoPasso = [];

    private int $profundidade = 0;

    /** @var list<string> */
    private array $chamadas = [];

    /** @param array<string, int> $registradores valores iniciais (o que não vier começa em 0) */
    public function __construct(
        public readonly Imagem $imagem,
        array $registradores = [],
        public readonly int $limite = self::LIMITE_PADRAO,
    ) {
        $this->regs = array_fill_keys(self::NOMES_DE_REGISTRADORES, 0);
        $this->regs['DS'] = $this->regs['ES'] = 0x0905;
        $this->regs['SS'] = $imagem->segmentoDeDados;
        $this->regs['CS'] = $imagem->segmentoDeCodigo;
        foreach ($registradores as $nome => $valor) {
            if (array_key_exists($nome, $this->regs)) {
                $this->regs[$nome] = $valor & 0xFFFF;
            }
        }
        $this->flags = array_fill_keys(self::NOMES_DE_FLAGS, 0);

        $this->tamanhoDosDados = count($imagem->dados);
        $this->mem = str_repeat("\0", Montador::MEMORIA);
        foreach ($imagem->dados as $endereco => $byte) {
            $this->mem[$endereco] = chr($byte);
        }
        $this->ip = $imagem->entrada;
    }

    // --- o que os testes podem usar ---

    public function reg(string $nome): int
    {
        return $this->regs[$nome] ?? $this->metade($nome);
    }

    public function definirRegistrador(string $nome, int $valor): void
    {
        if (isset(self::METADES[$nome])) {
            $this->escreverMetade($nome, $valor);
        } elseif (isset($this->regs[$nome])) {
            $this->regs[$nome] = $valor & 0xFFFF;
        }
    }

    public function byte(int $endereco): int
    {
        return ord($this->mem[$endereco & 0xFFFF]);
    }

    public function palavra(int $endereco): int
    {
        return $this->byte($endereco) | ($this->byte($endereco + 1) << 8);
    }

    /** Muda direto a memória (um teste trocando N entre duas rodadas). Não entra no traço. */
    public function poke(int $endereco, int $valor, int $tam = 2): void
    {
        $this->mem[$endereco & 0xFFFF] = chr($valor & 0xFF);
        if ($tam === 2) {
            $this->mem[($endereco + 1) & 0xFFFF] = chr(($valor >> 8) & 0xFF);
        }
    }

    public function ip(): int
    {
        return $this->ip;
    }

    /** Volta para a primeira instrução (a do END), mantendo registradores e memória. */
    public function reiniciar(): void
    {
        $this->ip = $this->imagem->entrada;
        $this->parar = null;
    }

    // --- rodar ---

    /** Roda desde a instrução do END até terminar, errar ou bater no limite. */
    public function executar(): Execucao
    {
        return $this->rodar(false);
    }

    /**
     * Roda uma rotina como se um CALL a tivesse chamado, até o RET dela.
     *
     * @param  array<string, int>  $registradores
     */
    public function chamarRotina(string $rotulo, array $registradores = []): Execucao
    {
        $alvo = $this->imagem->rotulos[strtoupper($rotulo)] ?? null;
        if ($alvo === null) {
            throw new ErroDeExecucao("Não encontrei a rotina {$rotulo}.");
        }
        foreach ($registradores as $nome => $valor) {
            $this->definirRegistrador($nome, $valor);
        }
        $this->ip = $alvo;
        $this->parar = null;
        $this->profundidade = 0;
        $this->pilhaDoPasso = [];
        $this->empilhar(self::SENTINELA, 0);

        return $this->rodar(true);
    }

    private function rodar(bool $comSentinela): Execucao
    {
        $this->saida = '';
        $this->chamadas = [];
        $this->parar = null;
        $contagem = 0;
        $erro = null;
        $status = 'concluido';
        $encerramento = null;
        if (! $comSentinela) {
            $this->profundidade = $this->profundidadeAtual();
        }
        $maximo = $this->profundidade;

        $traco = new Traco($this->imagem, $this->instantaneo(), $this->limite);
        $codigo = $this->imagem->codigo;
        $total = count($codigo);

        while (true) {
            if ($this->parar !== null) {
                $encerramento = $this->parar;
                break;
            }
            if ($this->ip >= $total) {
                $encerramento = 'fim_do_codigo';
                break;
            }
            if ($contagem >= $this->limite) {
                $status = 'interrompido';
                break;
            }

            $instrucao = $codigo[$this->ip];
            $ipAtual = $this->ip;
            $regsAntes = $this->regs;
            $flagsAntes = $this->flags;
            $this->escritas = [];
            $this->pilhaDoPasso = [];
            $this->saidaDoPasso = '';

            if ($this->antes !== null) {
                ($this->antes)($this, $instrucao);
            }

            try {
                $this->ip++;
                $this->passo($instrucao);
            } catch (ErroDoMontador $e) {
                $this->ip = $ipAtual;
                $status = 'erro';
                $erro = $e instanceof ErroDeExecucao && $e->linha === null ? new ErroDeExecucao($e->getMessage(), $instrucao->linha) : $e;
                break;
            }

            $contagem++;
            $maximo = max($maximo, $this->profundidade);
            $traco->adicionar($this->passoDoTraco($contagem, $ipAtual, $instrucao->linha, $regsAntes, $flagsAntes));

            if ($this->depois !== null) {
                ($this->depois)($this, $instrucao);
            }
        }

        $mensagem = $status === 'interrompido'
            ? 'O programa passou de '.number_format($this->limite, 0, ',', '.').' instruções e foi interrompido. Talvez exista um laço que nunca termina.'
            : null;
        if ($erro !== null) {
            $mensagem = $erro->textoParaJogador();
        }
        $saidaFinal = $this->saida;
        $traco->fechar(
            $status,
            $status === 'concluido' ? $encerramento : null,
            $mensagem,
            $erro === null ? null : ['linha' => $erro->linha, 'mensagem' => $erro->getMessage()],
            [
                'registradores' => $this->regs,
                'flags' => $this->flags,
                'saida' => self::paraTexto($saidaFinal),
                'instrucoes' => $contagem,
                'profundidade_da_pilha' => $maximo,
            ],
        );

        return new Execucao(
            $status,
            $status === 'concluido' ? $encerramento : null,
            $erro,
            $contagem,
            $saidaFinal,
            $this->regs,
            $this->flags,
            $this->mem,
            $maximo,
            $this->chamadas,
            $traco,
            $this->imagem,
        );
    }

    /** @return array<string, mixed> */
    private function instantaneo(): array
    {
        return [
            'registradores' => $this->regs,
            'flags' => $this->flags,
            'memoria' => ['inicio' => 0, 'bytes' => $this->imagem->dados],
            'saida' => '',
        ];
    }

    /**
     * @param  array<string, int>  $regsAntes
     * @param  array<string, int>  $flagsAntes
     * @return array<string, mixed>
     */
    private function passoDoTraco(int $n, int $ip, int $linha, array $regsAntes, array $flagsAntes): array
    {
        $passo = ['n' => $n, 'ip' => $ip, 'linha' => $linha];

        $r = [];
        foreach ($this->regs as $nome => $depois) {
            if ($depois !== $regsAntes[$nome]) {
                $r[$nome] = [$regsAntes[$nome], $depois];
            }
        }
        if ($r !== []) {
            $passo['registradores'] = $r;
        }

        $f = [];
        foreach ($this->flags as $nome => $depois) {
            if ($depois !== $flagsAntes[$nome]) {
                $f[$nome] = [$flagsAntes[$nome], $depois];
            }
        }
        if ($f !== []) {
            $passo['flags'] = $f;
        }
        if ($this->escritas !== []) {
            $passo['memoria'] = $this->escritas;
        }
        if ($this->pilhaDoPasso !== []) {
            $passo['pilha'] = $this->pilhaDoPasso;
        }
        if ($this->saidaDoPasso !== '') {
            $passo['saida'] = self::paraTexto($this->saidaDoPasso);
        }

        return $passo;
    }

    /** Bytes de saída do DOS (CP850, a página do Brasil) para texto UTF-8. */
    public static function paraTexto(string $bytes): string
    {
        if ($bytes === '' || preg_match('/^[\x00-\x7F]*$/', $bytes) === 1) {
            return $bytes;
        }

        return mb_convert_encoding($bytes, 'UTF-8', 'CP850');
    }

    // --- uma instrução ---

    private function passo(Instrucao $i): void
    {
        $m = $i->mnemonico;
        $o = $i->operandos;
        $tam = $i->tam ?? 2;

        switch ($m) {
            case 'NOP':
                return;
            case 'MOV':
                $this->gravar($o[0], $tam, $this->ler($o[1], $tam));

                return;
            case 'XCHG':
                $a = $this->ler($o[0], $tam);
                $b = $this->ler($o[1], $tam);
                $this->gravar($o[0], $tam, $b);
                $this->gravar($o[1], $tam, $a);

                return;
            case 'ADD':
            case 'CMP':
                $a = $this->ler($o[0], $tam);
                $b = $this->ler($o[1], $tam);
                $r = $m === 'ADD' ? $this->somar($a, $b, $tam) : $this->subtrair($a, $b, $tam);
                if ($m === 'ADD') {
                    $this->gravar($o[0], $tam, $r);
                }

                return;
            case 'XOR':
            case 'OR':
                $a = $this->ler($o[0], $tam);
                $b = $this->ler($o[1], $tam);
                $r = $m === 'XOR' ? $a ^ $b : $a | $b;
                $this->flags['CF'] = $this->flags['OF'] = $this->flags['AF'] = 0;
                $this->flagsSzp($r, $tam);
                $this->gravar($o[0], $tam, $r);

                return;
            case 'INC':
            case 'DEC':
                $a = $this->ler($o[0], $tam);
                $cf = $this->flags['CF'];
                $r = $m === 'INC' ? $this->somar($a, 1, $tam) : $this->subtrair($a, 1, $tam);
                $this->flags['CF'] = $cf;
                $this->gravar($o[0], $tam, $r);

                return;
            case 'MUL':
                $this->multiplicar($this->ler($o[0], $tam), $tam);

                return;
            case 'DIV':
                $this->dividir($this->ler($o[0], $tam), $tam);

                return;
            case 'PUSH':
                $this->empilhar($this->ler($o[0], 2), $i->linha);

                return;
            case 'POP':
                $this->gravar($o[0], 2, $this->desempilhar());

                return;
            case 'CALL':
                $this->empilhar($this->ip, $i->linha);
                $this->chamadas[] = (string) $o[0]->nome;
                $this->ip = $o[0]->valor;

                return;
            case 'RET':
                $this->retornar();

                return;
            case 'LOOP':
                $this->regs['CX'] = ($this->regs['CX'] - 1) & 0xFFFF;
                if ($this->regs['CX'] !== 0) {
                    $this->ip = $o[0]->valor;
                }

                return;
            case 'JCXZ':
                if ($this->regs['CX'] === 0) {
                    $this->ip = $o[0]->valor;
                }

                return;
            case 'INT':
                $this->interrupcao();

                return;
            default:
                if ($m === 'JMP' || $this->condicao($m)) {
                    $this->ip = $o[0]->valor;
                }
        }
    }

    private function condicao(string $m): bool
    {
        $f = $this->flags;

        return match ($m) {
            'JE', 'JZ' => $f['ZF'] === 1,
            'JNE', 'JNZ' => $f['ZF'] === 0,
            'JC', 'JB', 'JNAE' => $f['CF'] === 1,
            'JNC', 'JAE', 'JNB' => $f['CF'] === 0,
            'JBE', 'JNA' => $f['CF'] === 1 || $f['ZF'] === 1,
            'JA', 'JNBE' => $f['CF'] === 0 && $f['ZF'] === 0,
            'JL', 'JNGE' => $f['SF'] !== $f['OF'],
            'JGE', 'JNL' => $f['SF'] === $f['OF'],
            'JLE', 'JNG' => $f['ZF'] === 1 || $f['SF'] !== $f['OF'],
            'JG', 'JNLE' => $f['ZF'] === 0 && $f['SF'] === $f['OF'],
            'JS' => $f['SF'] === 1,
            'JNS' => $f['SF'] === 0,
            'JO' => $f['OF'] === 1,
            'JNO' => $f['OF'] === 0,
            'JP', 'JPE' => $f['PF'] === 1,
            'JNP', 'JPO' => $f['PF'] === 0,
            default => false,
        };
    }

    // --- aritmética e flags ---

    private function mascara(int $tam): int
    {
        return $tam === 1 ? 0xFF : 0xFFFF;
    }

    private function sinal(int $tam): int
    {
        return $tam === 1 ? 0x80 : 0x8000;
    }

    private function flagsSzp(int $r, int $tam): void
    {
        $r &= $this->mascara($tam);
        $this->flags['ZF'] = $r === 0 ? 1 : 0;
        $this->flags['SF'] = ($r & $this->sinal($tam)) !== 0 ? 1 : 0;
        $this->flags['PF'] = (substr_count(decbin($r & 0xFF), '1') % 2 === 0) ? 1 : 0;
    }

    private function somar(int $a, int $b, int $tam): int
    {
        $soma = $a + $b;
        $r = $soma & $this->mascara($tam);
        $this->flags['CF'] = $soma > $this->mascara($tam) ? 1 : 0;
        $this->flags['OF'] = ((($a ^ $r) & ($b ^ $r) & $this->sinal($tam)) !== 0) ? 1 : 0;
        $this->flags['AF'] = ((($a ^ $b ^ $r) & 0x10) !== 0) ? 1 : 0;
        $this->flagsSzp($r, $tam);

        return $r;
    }

    private function subtrair(int $a, int $b, int $tam): int
    {
        $r = ($a - $b) & $this->mascara($tam);
        $this->flags['CF'] = $a < $b ? 1 : 0;
        $this->flags['OF'] = ((($a ^ $b) & ($a ^ $r) & $this->sinal($tam)) !== 0) ? 1 : 0;
        $this->flags['AF'] = ((($a ^ $b ^ $r) & 0x10) !== 0) ? 1 : 0;
        $this->flagsSzp($r, $tam);

        return $r;
    }

    private function multiplicar(int $fonte, int $tam): void
    {
        if ($tam === 1) {
            $r = ($this->regs['AX'] & 0xFF) * $fonte;
            $this->regs['AX'] = $r & 0xFFFF;
            $this->flags['CF'] = $this->flags['OF'] = $r > 0xFF ? 1 : 0;

            return;
        }
        $r = $this->regs['AX'] * $fonte;
        $this->regs['AX'] = $r & 0xFFFF;
        $this->regs['DX'] = ($r >> 16) & 0xFFFF;
        $this->flags['CF'] = $this->flags['OF'] = $this->regs['DX'] !== 0 ? 1 : 0;
    }

    private function dividir(int $divisor, int $tam): void
    {
        if ($divisor === 0) {
            throw new ErroDeExecucao('Divisão por zero.');
        }
        if ($tam === 1) {
            $q = intdiv($this->regs['AX'], $divisor);
            if ($q > 0xFF) {
                throw new ErroDeExecucao('Estouro na divisão: o quociente não cabe em AL. Confira o valor de AX antes do DIV.');
            }
            $this->regs['AX'] = (($this->regs['AX'] % $divisor) << 8) | $q;

            return;
        }
        $dividendo = ($this->regs['DX'] << 16) | $this->regs['AX'];
        $q = intdiv($dividendo, $divisor);
        if ($q > 0xFFFF) {
            throw new ErroDeExecucao('Estouro na divisão: o quociente não cabe em AX. Lembre de zerar DX antes do DIV, pois o dividendo é DX:AX.');
        }
        $this->regs['AX'] = $q;
        $this->regs['DX'] = $dividendo % $divisor;
    }

    // --- pilha ---

    private function profundidadeAtual(): int
    {
        return $this->regs['SP'] === 0 ? 0 : 0x10000 - $this->regs['SP'];
    }

    private function empilhar(int $valor, int $linha): void
    {
        $efetivo = $this->regs['SP'] === 0 ? 0x10000 : $this->regs['SP'];
        $novo = $efetivo - 2;
        if ($novo < max($this->tamanhoDosDados, 2)) {
            throw new ErroDeExecucao('A pilha estourou: ela cresceu até bater nos dados (a memória simulada tem 64 KB). Procure uma recursão sem fim ou um PUSH sem POP.', $linha > 0 ? $linha : null);
        }
        $antes = $this->palavra($novo);
        $this->poke($novo, $valor);
        $this->regs['SP'] = $novo;
        $this->profundidade = max($this->profundidade, $this->profundidadeAtual());
        $this->pilhaDoPasso[] = ['op' => 'empilhar', 'endereco' => $novo, 'antes' => $antes, 'valor' => $valor & 0xFFFF];
    }

    private function desempilhar(): int
    {
        $sp = $this->regs['SP'];
        if ($sp === 0) {
            throw new ErroDeExecucao('A pilha está vazia: há um POP ou RET sem o PUSH ou CALL correspondente.');
        }
        $valor = $this->palavra($sp);
        $this->regs['SP'] = ($sp + 2) & 0xFFFF;
        $this->pilhaDoPasso[] = ['op' => 'desempilhar', 'endereco' => $sp, 'valor' => $valor];

        return $valor;
    }

    private function retornar(): void
    {
        $destino = $this->desempilhar();
        if ($destino === self::SENTINELA) {
            $this->parar = 'retorno_da_rotina';

            return;
        }
        if ($destino > count($this->imagem->codigo)) {
            throw new ErroDeExecucao('O RET voltou para um endereço que não é de código. A pilha foi alterada: confira os PUSH e POP dentro da rotina.');
        }
        $this->ip = $destino;
    }

    // --- INT 21H ---

    private function interrupcao(): void
    {
        $funcao = ($this->regs['AX'] >> 8) & 0xFF;
        switch ($funcao) {
            case 0x02:
                $this->imprimir(chr($this->regs['DX'] & 0xFF));

                return;
            case 0x09:
                $texto = '';
                $a = $this->regs['DX'];
                for ($n = 0; $n < 4096; $n++, $a = ($a + 1) & 0xFFFF) {
                    $c = $this->byte($a);
                    if ($c === 0x24) {
                        $this->imprimir($texto);

                        return;
                    }
                    $texto .= chr($c);
                }
                throw new ErroDeExecucao('A função 09H não achou o "$" que termina o texto em DS:DX.');
            case 0x4C:
                $this->parar = 'int21_4c';

                return;
            default:
                throw new ErroDeExecucao(sprintf('A função AH=%02XH da INT 21H não é suportada. Use 02H (imprimir uma letra), 09H (imprimir texto) ou 4CH (encerrar).', $funcao));
        }
    }

    private function imprimir(string $bytes): void
    {
        if (strlen($this->saida) + strlen($bytes) > self::SAIDA_MAXIMA) {
            throw new ErroDeExecucao('O programa imprimiu mais de 64 KB.');
        }
        $this->saida .= $bytes;
        $this->saidaDoPasso .= $bytes;
    }

    // --- operandos ---

    private function ler(Operando $o, int $tam): int
    {
        return match ($o->tipo) {
            'imm' => $o->valor & $this->mascara($tam),
            'reg' => $this->reg((string) $o->nome),
            'seg' => $this->regs[(string) $o->nome],
            default => $tam === 1 ? $this->byte($this->endereco($o)) : $this->palavra($this->endereco($o)),
        };
    }

    private function gravar(Operando $o, int $tam, int $valor): void
    {
        $valor &= $this->mascara($tam);
        switch ($o->tipo) {
            case 'reg':
                $this->definirRegistrador((string) $o->nome, $valor);

                return;
            case 'seg':
                $this->regs[(string) $o->nome] = $valor;

                return;
            default:
                $a = $this->endereco($o);
                $this->escreverByte($a, $valor & 0xFF);
                if ($tam === 2) {
                    $this->escreverByte($a + 1, $valor >> 8);
                }
        }
    }

    private function escreverByte(int $endereco, int $valor): void
    {
        $endereco &= 0xFFFF;
        $this->escritas[] = ['endereco' => $endereco, 'antes' => ord($this->mem[$endereco]), 'depois' => $valor];
        $this->mem[$endereco] = chr($valor);
    }

    private function endereco(Operando $o): int
    {
        return ($o->valor + ($o->base !== null ? $this->regs[$o->base] : 0) + ($o->indice !== null ? $this->regs[$o->indice] : 0)) & 0xFFFF;
    }

    private function metade(string $nome): int
    {
        [$maior, $desloc] = self::METADES[$nome] ?? ['AX', 0];

        return ($this->regs[$maior] >> $desloc) & 0xFF;
    }

    private function escreverMetade(string $nome, int $valor): void
    {
        [$maior, $desloc] = self::METADES[$nome];
        $this->regs[$maior] = ($this->regs[$maior] & ~(0xFF << $desloc) & 0xFFFF) | (($valor & 0xFF) << $desloc);
    }
}
