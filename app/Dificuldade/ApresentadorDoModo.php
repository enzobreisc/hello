<?php

namespace App\Dificuldade;

use App\Correcao\CategoriaDoErro;
use App\Jornada\Tarefa;

/**
 * O que o navegador recebe depois que o servidor decidiu o modo. Tudo aqui só MOLDA a resposta
 * (o banco guarda tudo): lista fixa de campos, nada de remover campo de um objeto completo.
 *
 *  - Fácil: nome do teste, o que ele confere e, se casar com `erros_comuns`, o erro explicado.
 *  - Normal: nome, passou e a mensagem do corretor, como sempre foi.
 *  - Difícil: "Teste N", passou/não passou e só a CATEGORIA do erro (CategoriaDoErro). Sem nome dos escondidos e sem a mensagem.
 */
class ApresentadorDoModo
{
    /**
     * As etapas da tarefa. No Difícil os testes ficam sem nome (só a contagem e um rótulo genérico).
     *
     * @return list<array<string, mixed>>
     */
    public function etapas(Tarefa $tarefa, Modo $modo): array
    {
        $etapas = $tarefa->etapasParaNavegador();
        if ($modo !== Modo::Dificil) {
            return $etapas;
        }

        return array_map(function (array $e) {
            $testes = [];
            foreach (array_values((array) $e['testes']) as $i => $_) {
                $testes[] = ['id' => 'e'.$e['n'].'-t'.($i + 1), 'nome' => 'Teste '.($i + 1)];
            }

            return [...$e, 'testes' => $testes];
        }, $etapas);
    }

    /**
     * @param  list<array{nome: string, passou: bool, mensagem: string|null}>  $resultados  na ordem dos testes
     * @return list<array<string, mixed>>
     */
    public function resultados(Tarefa $tarefa, Modo $modo, ?ConteudoDaTarefa $conteudo, array $resultados): array
    {
        $saida = [];
        $mapa = $this->mapaDeTestes($tarefa);
        foreach ($resultados as $i => $r) {
            if ($modo === Modo::Dificil) {
                $saida[] = ['nome' => 'Teste '.($mapa[$i]['k'] ?? $i + 1), 'passou' => $r['passou'], 'mensagem' => CategoriaDoErro::de($r['passou'], $r['mensagem'])];

                continue;
            }

            $item = ['nome' => $r['nome'], 'passou' => $r['passou'], 'mensagem' => $r['mensagem']];
            if ($modo === Modo::Facil) {
                $info = $mapa[$i] ?? null;
                $item['explicacao'] = $this->explicacao($conteudo, $info);
                $item['didatico'] = $r['passou'] || $conteudo === null ? null : ErrosDidaticos::casar($this->errosDaEtapa($conteudo->errosComuns, $info['etapa'] ?? null), $r['mensagem']);
            }
            $saida[] = $item;
        }

        return $saida;
    }

    /**
     * O exemplo do corretor (o traço do código do jogador, a tabela dele). No Difícil, mensagens de erro
     * saem: só o jogador e os testes escondidos sabem o que falta.
     *
     * @param  array<string, mixed>|null  $exemplo
     * @return array<string, mixed>|null
     */
    public function exemplo(?array $exemplo, Modo $modo): ?array
    {
        if ($exemplo === null || $modo !== Modo::Dificil) {
            return $exemplo;
        }

        if (($exemplo['status'] ?? null) === 'erro_de_montagem') {
            $exemplo['mensagem'] = 'O programa não foi montado.';
            $exemplo['erro'] = ['linha' => null, 'mensagem' => 'O programa não foi montado.'];
        }
        if (! array_key_exists('res', $exemplo) && array_key_exists('msg', $exemplo)) {
            $exemplo['msg'] = '';
        }

        return $exemplo;
    }

    /**
     * Erros explicados que vêm só do exemplo (ex.: o erro de montagem), sem teste que os carregue.
     *
     * @param  array<string, mixed>|null  $exemplo
     * @return array{sintoma: string, causa: string, como_corrigir: string}|null
     */
    public function didaticoDoExemplo(?ConteudoDaTarefa $conteudo, ?array $exemplo): ?array
    {
        if ($conteudo === null || $exemplo === null) {
            return null;
        }

        foreach (['mensagem', 'msg'] as $campo) {
            $texto = $exemplo[$campo] ?? null;
            if (is_string($texto) && ($achou = ErrosDidaticos::casar($conteudo->errosComuns, $texto)) !== null) {
                return $achou;
            }
        }

        return null;
    }

    /**
     * Os erros explicados que servem à etapa do teste. Um erro que diz "etapa 1" no sintoma ou na causa é daquela
     * etapa: não pode explicar uma falha da etapa 3 (a mesma mensagem, "AX não terminou…", falha em várias etapas).
     *
     * @param  list<array{padrao: string, sintoma: string, causa: string, como_corrigir: string}>  $erros
     * @return list<array{padrao: string, sintoma: string, causa: string, como_corrigir: string}>
     */
    private function errosDaEtapa(array $erros, ?int $etapa): array
    {
        if ($etapa === null) {
            return $erros;
        }

        return array_values(array_filter($erros, function (array $e) use ($etapa) {
            if (preg_match_all('/\betapas?\s+(\d+)/iu', $e['sintoma'].' '.$e['causa'].' '.$e['como_corrigir'], $m) < 1) {
                return true;
            }

            return in_array((string) $etapa, $m[1], true);
        }));
    }

    /** @return list<array{etapa: int, k: int, id: string, objetivo: string, nome: string}> posição global do teste → sua etapa */
    private function mapaDeTestes(Tarefa $tarefa): array
    {
        $mapa = [];
        foreach ($tarefa->etapas as $e) {
            $k = 0;
            foreach ((array) ($e['testes'] ?? []) as $t) {
                if (is_array($t)) {
                    $mapa[] = [
                        'etapa' => (int) ($e['n'] ?? 0),
                        'k' => ++$k,
                        'id' => (string) ($t['id'] ?? ''),
                        'objetivo' => (string) ($e['objetivo'] ?? ''),
                        'nome' => (string) ($t['nome'] ?? ''),
                    ];
                }
            }
        }

        return $mapa;
    }

    /** @param array{etapa: int, k: int, id: string, objetivo: string, nome: string}|null $info */
    private function explicacao(?ConteudoDaTarefa $conteudo, ?array $info): string
    {
        if ($info === null) {
            return '';
        }
        $do_arquivo = $conteudo?->testesExplicados[$info['id']] ?? null;
        if ($do_arquivo !== null && $do_arquivo !== '') {
            return $do_arquivo;
        }

        return 'Este teste confere: '.$info['nome'].'. O objetivo desta etapa é: '.$info['objetivo'];
    }
}
