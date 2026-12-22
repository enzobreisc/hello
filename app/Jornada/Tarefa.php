<?php

namespace App\Jornada;

/**
 * Uma tarefa de uma fase, lida de docs/tarefas*.json.
 *
 * Campos que o loader não conhece (`solucao`, `testes_arquivo`, `pistas`, testes escondidos)
 * ficam em $extras e nunca vão para o navegador: ver paraNavegador(). O `fim` também fica
 * no servidor, e só a etapa já concluída sai de fimDaEtapa().
 */
final readonly class Tarefa
{
    /**
     * @param  array<string, mixed>  $fim  só do servidor: ver fimDaEtapa()
     * @param  list<array<string, mixed>>  $etapas  só do servidor; o navegador recebe etapasParaNavegador()
     * @param  array<string, mixed>  $extras  `solucao`, `pistas`, `testes_arquivo` e o que for novo no arquivo
     */
    public function __construct(
        public string $id,
        public int $fase,
        public int $versao,
        public string $nome,
        public string $desc,
        public string $code,
        public int $hl,
        public string $dt,
        public string $db,
        public string $de,
        public array $fim,
        public string $historia = '',
        public string $enunciado = '',
        public array $etapas = [],
        public array $extras = [],
    ) {}

    /**
     * Só o que o jogador pode ver. Lista fixa de propósito: campo novo no
     * arquivo não vaza para o navegador sem alguém decidir isso.
     *
     * @return array<string, mixed>
     */
    public function paraNavegador(): array
    {
        return [
            'id' => $this->id,
            'fase' => $this->fase,
            'versao' => $this->versao,
            'nome' => $this->nome,
            'desc' => $this->desc,
            'historia' => $this->historia,
            'enunciado' => $this->enunciado,
            'code' => $this->code,
            'hl' => $this->hl,
            'dt' => $this->dt,
            'db' => $this->db,
            'de' => $this->de,
            'etapas' => $this->etapasParaNavegador(),
        ];
    }

    /**
     * Das etapas, só o que o jogador pode ver: o nome de cada teste, sem o terminal esperado,
     * que é o `fim` daquela etapa.
     *
     * @return list<array<string, mixed>>
     */
    public function etapasParaNavegador(): array
    {
        $saida = [];
        foreach ($this->etapas as $etapa) {
            $testes = [];
            foreach ((array) ($etapa['testes'] ?? []) as $t) {
                if (is_array($t)) {
                    $testes[] = ['id' => (string) ($t['id'] ?? ''), 'nome' => (string) ($t['nome'] ?? '')];
                }
            }
            $saida[] = [
                'n' => (int) ($etapa['n'] ?? 0),
                'tipo' => (string) ($etapa['tipo'] ?? ''),
                'titulo' => (string) ($etapa['titulo'] ?? ''),
                'objetivo' => (string) ($etapa['objetivo'] ?? ''),
                'testes' => $testes,
            ];
        }

        return $saida;
    }

    /**
     * Quantas etapas, em ordem, tiveram todos os testes aprovados.
     *
     * @param  list<bool>  $passou  um valor por teste, na ordem das etapas
     */
    public function etapasConcluidas(array $passou): int
    {
        $concluidas = 0;
        $inicio = 0;
        foreach ($this->etapas as $etapa) {
            $quantidade = count((array) ($etapa['testes'] ?? []));
            $fatia = array_slice($passou, $inicio, $quantidade);
            if ($quantidade === 0 || count($fatia) < $quantidade || in_array(false, $fatia, true)) {
                break;
            }
            $concluidas++;
            $inicio += $quantidade;
        }

        return $concluidas;
    }

    /**
     * O que a tela mostra ao concluir uma etapa (terminal, texto). Só se entrega depois de a
     * etapa passar nos testes: antes disso `fim` revelaria a resposta.
     *
     * @return array{n: int, code: string, desc: string}|null
     */
    public function fimDaEtapa(int $n): ?array
    {
        foreach ((array) ($this->fim['etapas'] ?? []) as $f) {
            if (is_array($f) && (int) ($f['n'] ?? 0) === $n) {
                return ['n' => $n, 'code' => (string) ($f['code'] ?? ''), 'desc' => (string) ($f['desc'] ?? '')];
            }
        }

        return null;
    }
}
