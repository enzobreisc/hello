<?php

namespace App\Dificuldade;

/**
 * As restrições do Difícil lidas de `dificil.restricoes` do arquivo da tarefa. Só o servidor as vê.
 *
 * Regra de ouro: restrição só APERTA. Valor 0 (ou ausente) é "use o padrão da fase", e um valor maior
 * que o padrão é ignorado: nenhum limite de segurança fica mais frouxo por causa de um arquivo de conteúdo.
 */
final readonly class Restricoes
{
    public function __construct(
        public int $maxTentativasPorEtapa = 0,
        public int $asmMaxInstrucoes = 0,
        public int $sqlTempoMs = 0,
        public int $sqlLinhasMaximas = 0,
        public int $mdPassos = 0,
        public int $mdCotaPedidos = 0,
        public int $sqlComandosMaximos = 0,
        public int $sqlTamanhoMaximo = 0,
    ) {}

    public static function vazias(): self
    {
        return new self;
    }

    /** @param array<string, mixed> $bruto */
    public static function deArray(array $bruto): self
    {
        $asm = (array) ($bruto['asm'] ?? []);
        $sql = (array) ($bruto['sql'] ?? []);
        $md = (array) ($bruto['md'] ?? []);

        return new self(
            maxTentativasPorEtapa: self::natural($bruto['max_tentativas_por_etapa'] ?? 0),
            asmMaxInstrucoes: self::natural($asm['max_instrucoes_executadas'] ?? 0),
            sqlTempoMs: self::natural($sql['tempo_ms'] ?? 0),
            sqlLinhasMaximas: self::natural($sql['linhas_maximas'] ?? 0),
            mdPassos: self::natural($md['passos'] ?? 0),
            mdCotaPedidos: self::natural($md['cota_pedidos'] ?? 0),
            sqlComandosMaximos: self::natural($sql['comandos_maximos'] ?? 0),
            sqlTamanhoMaximo: self::natural($sql['tamanho_maximo'] ?? 0),
        );
    }

    /** O menor entre o padrão e o valor pedido; 0 ou negativo não muda nada. */
    public static function apertar(int $padrao, int $pedido): int
    {
        return $pedido > 0 ? min($padrao, $pedido) : $padrao;
    }

    public function instrucoes(int $padrao): int
    {
        return self::apertar($padrao, $this->asmMaxInstrucoes);
    }

    public function sqlTempoMs(int $padrao): int
    {
        return self::apertar($padrao, $this->sqlTempoMs);
    }

    public function sqlLinhas(int $padrao): int
    {
        return self::apertar($padrao, $this->sqlLinhasMaximas);
    }

    public function sqlComandos(int $padrao): int
    {
        return self::apertar($padrao, $this->sqlComandosMaximos);
    }

    public function sqlTamanho(int $padrao): int
    {
        return self::apertar($padrao, $this->sqlTamanhoMaximo);
    }

    /** Passos do agente por partida: vale o menor entre o teto da plataforma, `passos` e `cota_pedidos` (um passo = um pedido). */
    public function passosDoAgente(int $padrao): int
    {
        return self::apertar(self::apertar($padrao, $this->mdPassos), $this->mdCotaPedidos);
    }

    private static function natural(mixed $v): int
    {
        return is_numeric($v) ? max(0, (int) $v) : 0;
    }
}
