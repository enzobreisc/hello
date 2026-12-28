<?php

use App\Dificuldade\ApresentadorDoModo;
use App\Dificuldade\ConteudoDaTarefa;
use App\Dificuldade\Modo;
use App\Dificuldade\Restricoes;
use App\Jornada\Tarefa;

function tarefaDe3Etapas(): Tarefa
{
    $etapas = [];
    foreach ([1, 2, 3] as $n) {
        $etapas[] = ['n' => $n, 'tipo' => 'x', 'titulo' => "Etapa {$n}", 'objetivo' => "Objetivo {$n}", 'testes' => [['id' => "t-e{$n}-t1", 'nome' => "teste {$n}"]]];
    }

    return new Tarefa('t-1', 1, 1, 'T', 'd', '', 0, '', '', '', [], etapas: $etapas);
}

function conteudoComErros(array $erros): ConteudoDaTarefa
{
    return new ConteudoDaTarefa('t-1', true, '', [], [], [], $erros, [], [], [], false, [], '', Restricoes::vazias(), 0);
}

const ERRO_DA_ETAPA_1 = ['padrao' => 'AX não terminou com o valor esperado.', 'sintoma' => 'O resultado da soma está errado em todos os testes da etapa 1.', 'causa' => 'AX não foi zerado.', 'como_corrigir' => 'Zere AX.'];

it('Fácil: o erro explicado da etapa 1 não aparece numa falha da etapa 3', function () {
    $r = fn (string $nome) => ['nome' => $nome, 'passou' => false, 'mensagem' => 'AX não terminou com o valor esperado.'];
    $saida = (new ApresentadorDoModo)->resultados(tarefaDe3Etapas(), Modo::Facil, conteudoComErros([ERRO_DA_ETAPA_1]), [$r('teste 1'), $r('teste 2'), $r('teste 3')]);

    expect($saida[0]['didatico']['sintoma'])->toContain('etapa 1')
        ->and($saida[1]['didatico'])->toBeNull()
        ->and($saida[2]['didatico'])->toBeNull();
});

it('Fácil: um erro sem etapa no texto serve a qualquer etapa', function () {
    $geral = ['padrao' => 'AX não terminou', 'sintoma' => 'O resultado está errado.', 'causa' => 'x', 'como_corrigir' => 'y'];
    $saida = (new ApresentadorDoModo)->resultados(tarefaDe3Etapas(), Modo::Facil, conteudoComErros([ERRO_DA_ETAPA_1, $geral]), [
        ['nome' => 'teste 1', 'passou' => true, 'mensagem' => null],
        ['nome' => 'teste 2', 'passou' => true, 'mensagem' => null],
        ['nome' => 'teste 3', 'passou' => false, 'mensagem' => 'AX não terminou com o valor esperado.'],
    ]);

    expect($saida[2]['didatico']['sintoma'])->toBe('O resultado está errado.');
});
