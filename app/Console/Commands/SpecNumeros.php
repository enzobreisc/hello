<?php

namespace App\Console\Commands;

use App\Status\Spec\NumerosDoSpec;
use Illuminate\Console\Command;
use Illuminate\Contracts\Process\ProcessResult;
use Illuminate\Support\Facades\Process;
use Throwable;

/**
 * Conta os testes PHP e os do front, roda as três checagens (tsc, Pint e Larastan) e grava o resultado em
 * public/spec-numeros.json, que o rodapé de /spec lê. Nenhum número fica escrito no código.
 */
class SpecNumeros extends Command
{
    protected $signature = 'spec:numeros';

    protected $description = 'Conta testes e checagens e grava public/spec-numeros.json (o rodapé de /spec lê esse arquivo)';

    public function handle(NumerosDoSpec $numeros): int
    {
        $php = $this->contarTestesPhp();
        $front = $this->contarTestesFront();
        [$checagens, $falhas] = $this->rodarChecagens();

        $this->info("Testes PHP: {$php}");
        $this->info("Testes do front: {$front}");
        $this->info("Checagens sem erro: {$checagens} de 3".($falhas === [] ? '' : ' (falharam: '.implode(', ', $falhas).')'));

        $numeros->gravar(['testes_php' => $php, 'testes_front' => $front, 'checagens' => $checagens]);
        $this->info("Gravado em {$numeros->caminho()}");

        return self::SUCCESS;
    }

    private function contarTestesPhp(): int
    {
        $saida = $this->executar([PHP_BINARY, base_path('vendor/bin/pest'), '--list-tests']);

        // Cada teste (e cada caso de um dataset) é uma linha que começa com " - ".
        return preg_match_all('/^\s+- /m', $saida);
    }

    private function contarTestesFront(): int
    {
        $saida = $this->executar(['npx', 'vitest', 'list', '--json']);

        try {
            $lista = json_decode($saida, true, 512, JSON_THROW_ON_ERROR);
        } catch (Throwable) {
            return 0;
        }

        return is_array($lista) ? count($lista) : 0;
    }

    /** @return array{0: int, 1: list<string>} */
    private function rodarChecagens(): array
    {
        $checagens = [
            'tsc' => ['npx', 'tsc', '--noEmit'],
            'Pint' => [PHP_BINARY, base_path('vendor/bin/pint'), '--test'],
            'Larastan' => [PHP_BINARY, base_path('vendor/bin/phpstan'), 'analyse', '--memory-limit=1G', '--no-progress'],
        ];

        $ok = 0;
        $falhas = [];
        foreach ($checagens as $nome => $comando) {
            $resultado = $this->rodar($comando);
            if ($resultado !== null && $resultado->successful()) {
                $ok++;
            } else {
                $falhas[] = $nome;
            }
        }

        return [$ok, $falhas];
    }

    /** @param list<string> $comando */
    private function executar(array $comando): string
    {
        $resultado = $this->rodar($comando);

        return $resultado?->output() ?? '';
    }

    /** @param list<string> $comando */
    private function rodar(array $comando): ?ProcessResult
    {
        try {
            return Process::path(base_path())->timeout(900)->run($comando);
        } catch (Throwable $e) {
            $this->warn('Não rodou: '.implode(' ', $comando).' ('.$e->getMessage().')');

            return null;
        }
    }
}
