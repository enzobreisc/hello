<?php

namespace App\Jornada;

use JsonException;

/**
 * Carrega fases e tarefas de um arquivo JSON (config hello.tarefas_arquivo).
 *
 * É tolerante: aceita a raiz como lista de fases ou como {"fases": [...]},
 * campos opcionais ausentes viram valores vazios e campos desconhecidos vão
 * para `extras`. Só o `id` da tarefa e o número da fase são obrigatórios.
 */
class CatalogoDeTarefas
{
    /** @var array<int, Fase>|null */
    private ?array $fases = null;

    public function __construct(private readonly string $caminho) {}

    /** @return array<int, Fase> indexadas pelo número da fase */
    public function fases(): array
    {
        return $this->fases ??= $this->carregar();
    }

    public function fase(int $numero): ?Fase
    {
        return $this->fases()[$numero] ?? null;
    }

    public function tarefa(string $id): ?Tarefa
    {
        foreach ($this->fases() as $fase) {
            foreach ($fase->tarefas as $tarefa) {
                if ($tarefa->id === $id) {
                    return $tarefa;
                }
            }
        }

        return null;
    }

    /** @return array<int, Fase> */
    private function carregar(): array
    {
        if (! is_file($this->caminho) || ! is_readable($this->caminho)) {
            throw new ArquivoDeTarefasInvalido("Arquivo de tarefas não encontrado: {$this->caminho}");
        }

        try {
            $dados = json_decode((string) file_get_contents($this->caminho), true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException $e) {
            throw new ArquivoDeTarefasInvalido("JSON inválido em {$this->caminho}: {$e->getMessage()}", 0, $e);
        }

        if (! is_array($dados)) {
            throw new ArquivoDeTarefasInvalido("Formato inesperado em {$this->caminho}.");
        }

        $lista = array_is_list($dados) ? $dados : ($dados['fases'] ?? null);
        if (! is_array($lista)) {
            throw new ArquivoDeTarefasInvalido("Nenhuma lista de fases em {$this->caminho}.");
        }

        $fases = [];
        foreach ($lista as $bruta) {
            if (! is_array($bruta)) {
                continue;
            }
            $fase = $this->montarFase($bruta);
            $fases[$fase->numero] = $fase;
        }
        ksort($fases);

        return $fases;
    }

    /** @param array<string, mixed> $b */
    private function montarFase(array $b): Fase
    {
        $numero = $b['fase'] ?? $b['numero'] ?? null;
        if (! is_numeric($numero)) {
            throw new ArquivoDeTarefasInvalido('Fase sem número em '.$this->caminho);
        }

        $versao = (int) ($b['versao'] ?? 1);
        $tarefas = [];
        foreach ((array) ($b['tarefas'] ?? []) as $t) {
            if (is_array($t)) {
                $tarefas[] = $this->montarTarefa($t, (int) $numero, $versao);
            }
        }

        return new Fase(
            numero: (int) $numero,
            ano: (int) ($b['ano'] ?? 0),
            linguagem: (string) ($b['linguagem'] ?? ''),
            arquivo: (string) ($b['arquivo'] ?? ''),
            versao: $versao,
            tarefas: $tarefas,
            extras: array_diff_key($b, array_flip(['fase', 'numero', 'ano', 'linguagem', 'arquivo', 'versao', 'tarefas'])),
        );
    }

    /** @param array<string, mixed> $t */
    private function montarTarefa(array $t, int $fase, int $versaoDaFase): Tarefa
    {
        if (! isset($t['id']) || ! is_string($t['id']) || $t['id'] === '') {
            throw new ArquivoDeTarefasInvalido("Tarefa sem id na fase {$fase} em {$this->caminho}");
        }

        $conhecidos = ['id', 'versao', 'nome', 'desc', 'historia', 'enunciado', 'etapas', 'code', 'hl', 'dt', 'db', 'de', 'fim'];

        return new Tarefa(
            id: $t['id'],
            fase: $fase,
            versao: (int) ($t['versao'] ?? $versaoDaFase),
            nome: (string) ($t['nome'] ?? ''),
            desc: (string) ($t['desc'] ?? ''),
            code: (string) ($t['code'] ?? ''),
            hl: (int) ($t['hl'] ?? -1),
            dt: (string) ($t['dt'] ?? ''),
            db: (string) ($t['db'] ?? ''),
            de: (string) ($t['de'] ?? ''),
            fim: is_array($t['fim'] ?? null) ? $t['fim'] : [],
            historia: (string) ($t['historia'] ?? ''),
            enunciado: (string) ($t['enunciado'] ?? ''),
            etapas: array_values(array_filter((array) ($t['etapas'] ?? []), 'is_array')),
            extras: array_diff_key($t, array_flip($conhecidos)),
        );
    }
}
