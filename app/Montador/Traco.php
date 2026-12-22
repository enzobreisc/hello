<?php

namespace App\Montador;

/**
 * O que mudou a cada passo da execução. O navegador reproduz isto sem falar com o servidor,
 * para frente e para trás (cada mudança traz o valor de antes e o de depois).
 *
 * O formato está em docs/montador.md.
 */
final class Traco
{
    public const VERSAO = 1;

    /** @var list<array<string, mixed>> */
    public array $passos = [];

    /** @var array<string, mixed> */
    private array $final = [];

    private string $status = 'concluido';

    private ?string $encerramento = null;

    private ?string $mensagem = null;

    /** @var array{linha: int|null, mensagem: string}|null */
    private ?array $erro = null;

    /** @param array<string, mixed> $inicial */
    public function __construct(
        private readonly Imagem $imagem,
        private readonly array $inicial,
        private readonly int $limite,
    ) {}

    /** @param array<string, mixed> $passo */
    public function adicionar(array $passo): void
    {
        $this->passos[] = $passo;
    }

    /**
     * @param  array<string, mixed>  $final
     * @param  array{linha: int|null, mensagem: string}|null  $erro
     */
    public function fechar(string $status, ?string $encerramento, ?string $mensagem, ?array $erro, array $final): void
    {
        $this->status = $status;
        $this->encerramento = $encerramento;
        $this->mensagem = $mensagem;
        $this->erro = $erro;
        $this->final = $final;
    }

    /** @return array<string, mixed> */
    public function paraArray(): array
    {
        $instrucoes = [];
        foreach ($this->imagem->codigo as $ip => $i) {
            $instrucoes[] = ['ip' => $ip, 'linha' => $i->linha, 'texto' => $i->texto];
        }

        $dados = [];
        foreach ($this->imagem->variaveis as $nome => $v) {
            $dados[$nome] = $v;
        }

        return [
            'versao' => self::VERSAO,
            'status' => $this->status,
            'encerramento' => $this->encerramento,
            'mensagem' => $this->mensagem,
            'erro' => $this->erro,
            'limites' => ['instrucoes' => $this->limite, 'memoria' => Montador::MEMORIA],
            'instrucoes' => $instrucoes,
            'simbolos' => ['dados' => (object) $dados, 'rotulos' => (object) $this->imagem->rotulos],
            'inicial' => $this->inicial,
            'passos' => $this->passos,
            'final' => $this->final,
        ];
    }

    /**
     * O traço de um programa que nem chegou a montar: sem passos, só o erro.
     *
     * @return array<string, mixed>
     */
    public static function deErroDeMontagem(ErroDoMontador $e, int $limite = 10_000): array
    {
        return [
            'versao' => self::VERSAO,
            'status' => 'erro_de_montagem',
            'encerramento' => null,
            'mensagem' => $e->textoParaJogador(),
            'erro' => ['linha' => $e->linha, 'mensagem' => $e->getMessage()],
            'limites' => ['instrucoes' => $limite, 'memoria' => Montador::MEMORIA],
            'instrucoes' => [],
            'simbolos' => ['dados' => (object) [], 'rotulos' => (object) []],
            'inicial' => null,
            'passos' => [],
            'final' => null,
        ];
    }
}
