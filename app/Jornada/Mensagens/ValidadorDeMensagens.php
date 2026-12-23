<?php

namespace App\Jornada\Mensagens;

/**
 * Confere um arquivo de mensagens contra o contrato `MensagemDeTarefa` e devolve só os campos conhecidos
 * (lista fixa: campo novo no arquivo não chega ao navegador sem alguém decidir isso).
 */
final class ValidadorDeMensagens
{
    public const TIPOS = ['demanda', 'cobranca', 'resposta', 'elogio', 'urgencia', 'conversa'];

    public const URGENCIAS = ['baixa', 'normal', 'alta'];

    public const ANEXOS = ['codigo', 'log', 'tabela', 'imagem', 'arquivo'];

    /**
     * @param  mixed  $lista  o JSON decodificado
     * @return list<array<string, mixed>>
     */
    public function validar(mixed $lista, string $arquivo): array
    {
        if (! is_array($lista) || ! array_is_list($lista) || $lista === []) {
            throw new MensagensInvalidas("{$arquivo}: esperava uma lista de mensagens.");
        }

        $ids = [];
        $respostas = [];
        $saida = [];
        foreach ($lista as $i => $m) {
            $saida[] = $this->mensagem($m, $arquivo, $i, $ids, $respostas);
        }

        // `respondeA` aponta para uma resposta que o jogador pode escolher em outra mensagem do mesmo arquivo.
        foreach ($saida as $m) {
            if (isset($m['respondeA']) && ! isset($respostas[$m['respondeA']])) {
                throw new MensagensInvalidas("{$arquivo}: {$m['id']} responde a '{$m['respondeA']}', que não existe.");
            }
        }

        return $saida;
    }

    /**
     * @param  array<string, true>  $ids
     * @param  array<string, string>  $respostas  id da resposta => id da mensagem dela
     * @return array<string, mixed>
     */
    private function mensagem(mixed $m, string $arquivo, int $i, array &$ids, array &$respostas): array
    {
        $onde = "{$arquivo}[{$i}]";
        if (! is_array($m)) {
            throw new MensagensInvalidas("{$onde}: a mensagem precisa ser um objeto.");
        }

        $id = $this->texto($m, 'id', $onde);
        if (! preg_match('/^[a-z0-9_-]{1,80}$/i', $id) || isset($ids[$id])) {
            throw new MensagensInvalidas("{$onde}: id '{$id}' inválido ou repetido.");
        }
        $ids[$id] = true;
        $onde = "{$arquivo}:{$id}";

        $tarefa = $this->texto($m, 'tarefa', $onde);
        $etapa = $m['etapa'] ?? null;
        if ($etapa !== null && ! in_array($etapa, [1, 2, 3], true)) {
            throw new MensagensInvalidas("{$onde}: etapa deve ser 1, 2, 3 ou null.");
        }
        $tipo = $this->texto($m, 'tipo', $onde);
        if (! in_array($tipo, self::TIPOS, true)) {
            throw new MensagensInvalidas("{$onde}: tipo '{$tipo}' desconhecido.");
        }

        $saida = [
            'id' => $id,
            'tarefa' => $tarefa,
            'etapa' => $etapa,
            'tipo' => $tipo,
            'canal' => $this->texto($m, 'canal', $onde),
            'de' => $this->remetente($m['de'] ?? null, $onde),
            'corpo' => $this->texto($m, 'corpo', $onde),
            'hora' => $this->texto($m, 'hora', $onde),
        ];

        foreach (['assunto', 'pedido', 'respondeA'] as $opcional) {
            if (isset($m[$opcional])) {
                $saida[$opcional] = $this->texto($m, $opcional, $onde);
            }
        }
        if (isset($m['urgencia'])) {
            if (! in_array($m['urgencia'], self::URGENCIAS, true)) {
                throw new MensagensInvalidas("{$onde}: urgência inválida.");
            }
            $saida['urgencia'] = $m['urgencia'];
        }
        if (isset($m['anexos'])) {
            if (! is_array($m['anexos']) || ! array_is_list($m['anexos'])) {
                throw new MensagensInvalidas("{$onde}: anexos precisa ser uma lista.");
            }
            $saida['anexos'] = array_map(fn ($a) => $this->anexo($a, $onde), $m['anexos']);
        }
        if (isset($m['respostas'])) {
            if (! is_array($m['respostas']) || ! array_is_list($m['respostas'])) {
                throw new MensagensInvalidas("{$onde}: respostas precisa ser uma lista.");
            }
            $saida['respostas'] = array_map(function ($r) use ($onde, $id, &$respostas) {
                if (! is_array($r)) {
                    throw new MensagensInvalidas("{$onde}: resposta inválida.");
                }
                $rid = $this->texto($r, 'id', "{$onde}: resposta");
                if (! preg_match('/^[a-z0-9_-]{1,100}$/i', $rid) || isset($respostas[$rid])) {
                    throw new MensagensInvalidas("{$onde}: id de resposta '{$rid}' inválido ou repetido.");
                }
                $respostas[$rid] = $id;

                return ['id' => $rid, 'texto' => $this->texto($r, 'texto', "{$onde}: resposta {$rid}"), 'tom' => $this->texto($r, 'tom', "{$onde}: resposta {$rid}")];
            }, $m['respostas']);
        }

        return $saida;
    }

    /** @return array<string, string> */
    private function remetente(mixed $de, string $onde): array
    {
        if (! is_array($de)) {
            throw new MensagensInvalidas("{$onde}: 'de' precisa ser um objeto.");
        }
        $id = $this->texto($de, 'id', "{$onde}: de");
        $nome = $this->texto($de, 'nome', "{$onde}: de");
        if ($id === 'voce') {
            return ['id' => 'voce', 'nome' => $nome];
        }
        $cor = $this->texto($de, 'cor', "{$onde}: de");
        if (! preg_match('/^#[0-9a-f]{6}$/i', $cor)) {
            throw new MensagensInvalidas("{$onde}: cor '{$cor}' não é #RRGGBB.");
        }

        return ['id' => $id, 'nome' => $nome, 'papel' => $this->texto($de, 'papel', "{$onde}: de"), 'cor' => $cor];
    }

    /** @return array<string, mixed> */
    private function anexo(mixed $a, string $onde): array
    {
        if (! is_array($a) || ! in_array($a['tipo'] ?? null, self::ANEXOS, true)) {
            throw new MensagensInvalidas("{$onde}: anexo de tipo desconhecido.");
        }
        $tipo = $a['tipo'];
        $o = "{$onde}: anexo {$tipo}";
        $saida = ['tipo' => $tipo, 'titulo' => $this->texto($a, 'titulo', $o)];

        switch ($tipo) {
            case 'codigo':
                $saida += ['linguagem' => $this->texto($a, 'linguagem', $o), 'conteudo' => $this->texto($a, 'conteudo', $o)];
                break;
            case 'log':
                $saida += ['conteudo' => $this->texto($a, 'conteudo', $o)];
                break;
            case 'tabela':
                $colunas = $a['colunas'] ?? null;
                $linhas = $a['linhas'] ?? null;
                if (! is_array($colunas) || ! is_array($linhas) || array_filter($colunas, fn ($c) => ! is_string($c)) !== []) {
                    throw new MensagensInvalidas("{$o}: colunas e linhas inválidas.");
                }
                foreach ($linhas as $linha) {
                    if (! is_array($linha) || array_filter($linha, fn ($c) => ! is_string($c)) !== []) {
                        throw new MensagensInvalidas("{$o}: linha inválida.");
                    }
                }
                $saida += ['colunas' => array_values($colunas), 'linhas' => array_map('array_values', array_values($linhas))];
                break;
            case 'imagem':
                // O desenho (`svg`) é de quem faz o canal; o arquivo só descreve.
                $saida += ['descricao' => $this->texto($a, 'descricao', $o)];
                break;
            case 'arquivo':
                $saida += ['tamanho' => $this->texto($a, 'tamanho', $o)];
                break;
        }

        return $saida;
    }

    /** @param  array<mixed>  $dados */
    private function texto(array $dados, string $campo, string $onde): string
    {
        $v = $dados[$campo] ?? null;
        if (! is_string($v) || $v === '') {
            throw new MensagensInvalidas("{$onde}: '{$campo}' precisa ser um texto não vazio.");
        }

        return $v;
    }
}
