<?php

namespace App\Jornada;

/**
 * Uma tarefa de uma fase, lida de docs/tarefas*.json.
 *
 * Campos que o loader não conhece (`solucao`, `testes_arquivo`, `pistas`, testes escondidos)
 * ficam em $extras e nunca vão para o navegador: ver paraNavegador(). O `fim` e o terminal
 * de cada etapa também ficam só no servidor.
 */
final readonly class Tarefa
{
    /**
     * @param  array<string, mixed>  $fim  só do servidor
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
            'chefe' => (bool) ($this->extras['chefe'] ?? false),
            'tela' => $this->telaInicial(),
        ];
    }

    /**
     * O estado de partida da tela da fase (o "antes" das capturas): tabela de resultado e mensagem
     * em SQL; relógio, tokens, terminal e agentes em IA. Lista fixa, como o resto: nada do `fim`
     * (o "depois" encenado) entra aqui. Null quando a fase não tem nada além do código (Assembly).
     *
     * @return array<string, mixed>|null
     */
    public function telaInicial(): ?array
    {
        $tela = [];
        foreach (['res', 'msg', 'hora', 'tok', 'acao', 'mid', 'tit', 'ags'] as $campo) {
            if (array_key_exists($campo, $this->extras)) {
                $tela[$campo] = $this->extras[$campo];
            }
        }

        return $tela === [] ? null : $tela;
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
}
