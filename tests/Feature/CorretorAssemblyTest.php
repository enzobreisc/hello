<?php

use App\Correcao\Resultado;
use App\Correcao\Tentativa;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;
use App\Montador\CorretorAssembly;

function enviar($teste, string $tarefa, string $codigo, string $chave = 'envio-1')
{
    return $teste->postJson("/tarefas/{$tarefa}/tentativas", ['codigo' => $codigo, 'chave' => $chave]);
}

it('a fase 1 tem o CorretorAssembly registrado', function () {
    expect(config('hello.corretores.1'))->toBe(CorretorAssembly::class);
});

it('aprova a solução de referência de cada tarefa, com todos os testes e etapas', function (string $id, int $testes) {
    $this->post('/visitante');

    $r = enviar($this, $id, solucao($id))->assertCreated();

    expect($r->json('situacao'))->toBe('aprovada')
        ->and($r->json('resultados'))->toHaveCount($testes)
        ->and(collect($r->json('resultados'))->every(fn ($x) => $x['passou'] === true))->toBeTrue()
        ->and($r->json('etapas_concluidas'))->toBe(3)
        ->and($r->json())->not->toHaveKey('fim')
        ->and($r->json('exemplo.status'))->toBe('concluido')
        ->and(Progresso::where('tarefa', $id)->count())->toBe(1);
})->with([['asm-1', 9], ['asm-2', 10], ['asm-3', 10], ['asm-4', 10], ['asm-5', 10]]);

it('cada resultado leva só o nome do teste, se passou e uma mensagem', function () {
    $this->post('/visitante');
    $tarefa = app(CatalogoDeTarefas::class)->tarefa('asm-1');

    $r = enviar($this, 'asm-1', $tarefa->code)->assertCreated();

    expect($r->json('situacao'))->toBe('reprovada')
        ->and($r->json('resultados.0'))->toBe(['nome' => 'soma da lista de exemplo', 'passou' => false, 'mensagem' => 'AX não terminou com o valor esperado. No exemplo do enunciado: AX = 0x2E46, esperado 0x0037.'])
        ->and(collect($r->json('resultados'))->pluck('nome')->all())->toBe(
            collect($tarefa->etapasParaNavegador()[0]['testes'])->pluck('nome')->all(), // só a etapa atual
        )
        ->and($r->json('etapas_concluidas'))->toBe(0)
        ->and($r->json())->not->toHaveKey('fim');
});

it('devolve o traço do exemplo visível, que roda no navegador sem falar com o servidor', function () {
    $this->post('/visitante');

    $r = enviar($this, 'asm-1', solucao('asm-1'))->assertCreated();

    expect($r->json('exemplo'))->toHaveKeys(['versao', 'status', 'instrucoes', 'passos', 'inicial', 'final'])
        ->and($r->json('exemplo.final.registradores.AX'))->toBe(0x37)
        ->and($r->json('exemplo.final.instrucoes'))->toBe(28)
        ->and($r->json('exemplo.passos'))->toHaveCount(28)
        ->and($r->json('exemplo.inicial.registradores.AX'))->toBe(0);
});

it('uma etapa conta quando os testes dela e os das anteriores passam', function () {
    $this->post('/visitante');
    // asm-1 sem a defesa contra estouro: passa as etapas 1 e 2 e reprova na 3.
    $codigo = str_replace("        JC   TRAVA\n", '', solucao('asm-1'));

    $r = enviar($this, 'asm-1', $codigo)->assertCreated();

    expect($r->json('situacao'))->toBe('reprovada')
        ->and($r->json('etapas_concluidas'))->toBe(2)
        // A etapa 3 ainda não abriu: os testes dela não aparecem como reprovados, só a contagem (etapas_bloqueadas).
        ->and(collect($r->json('resultados'))->pluck('passou')->all())->toBe([true, true, true, true, true, true])
        ->and($r->json('etapas_bloqueadas'))->toBe([['n' => 3, 'testes' => 3]])
        ->and(Progresso::count())->toBe(0);
});

it('código que não monta reprova todos os testes com a linha do erro, sem quebrar', function () {
    $this->post('/visitante');

    $r = enviar($this, 'asm-1', "DADOS SEGMENT\nDADOS ENDS\nCODIGO SEGMENT\nINICIO: SUB AX, 1\nCODIGO ENDS\n END INICIO")->assertCreated();

    expect($r->json('situacao'))->toBe('reprovada')
        ->and(collect($r->json('resultados'))->every(fn ($x) => ! $x['passou'] && str_contains($x['mensagem'], 'Linha 4')))->toBeTrue()
        ->and($r->json('exemplo.status'))->toBe('erro_de_montagem')
        ->and($r->json('exemplo.erro.linha'))->toBe(4)
        ->and($r->json('exemplo.passos'))->toBe([]);
});

it('laço infinito é interrompido em 10 mil instruções e a tentativa termina', function () {
    $this->post('/visitante');
    $codigo = "DADOS SEGMENT\nNUMS DW 1\nN EQU 1\nDADOS ENDS\nCODIGO SEGMENT\nINICIO: JMP INICIO\nCODIGO ENDS\n END INICIO";

    $r = enviar($this, 'asm-1', $codigo)->assertCreated();

    expect($r->json('situacao'))->toBe('reprovada')
        ->and($r->json('exemplo.status'))->toBe('interrompido')
        ->and($r->json('exemplo.final.instrucoes'))->toBe(10_000)
        ->and(collect($r->json('resultados'))->every(fn ($x) => str_contains($x['mensagem'], '10.000 instruções')))->toBeTrue();
});

it('aceita o código com a moldura do editor de época', function () {
    $this->post('/visitante');
    $solucao = solucao('asm-1');
    $emoldurado = "A>EDLIN HELLO.ASM\n*L\n";
    foreach (explode("\n", rtrim($solucao)) as $i => $linha) {
        $emoldurado .= sprintf("%8d:%s%s\n", $i + 1, $i === 0 ? '*' : ' ', $linha);
    }
    $emoldurado .= "*E\nA>_";

    $r = enviar($this, 'asm-1', $emoldurado)->assertCreated();

    expect($r->json('situacao'))->toBe('aprovada');
});

it('o envio repetido (200) devolve o mesmo resultado e o exemplo, sem corrigir de novo', function () {
    $this->post('/visitante');

    $primeira = enviar($this, 'asm-1', solucao('asm-1'), 'mesma')->assertCreated();
    $segunda = enviar($this, 'asm-1', solucao('asm-1'), 'mesma')->assertOk();

    expect($segunda->json('resultados'))->toBe($primeira->json('resultados'))
        ->and($segunda->json('exemplo.final.instrucoes'))->toBe(28)
        ->and(Tentativa::count())->toBe(1);
});

it('código hostil (UTF-8 inválido, bytes nulos, texto gigante) vira resultado, não erro 500', function (string $codigo) {
    $this->post('/visitante');

    $r = enviar($this, 'asm-2', $codigo);

    expect($r->status())->toBeIn([201, 422])
        ->and($r->status() === 201 ? $r->json('situacao') : 'reprovada')->toBe('reprovada');
})->with([
    'bytes nulos' => ["DADOS SEGMENT\0\0\nDADOS ENDS\n END"],
    'símbolos soltos' => ['!@#$%^&*()'],
    'só comentário' => ['; nada aqui'],
    'multiplicação que estoura o inteiro do PHP' => [asmFonte('MOV AX, 0FFFFFFFFH*0FFFFFFFFH')],
    'número gigante' => [asmFonte('MOV AX, '.str_repeat('9', 40))],
    'unicode' => ["DADOS SEGMENT\nX DB 'çãõ😀'\nDADOS ENDS\nCODIGO SEGMENT\nI: NOP\nCODIGO ENDS\n END I"],
]);

it('um erro de montagem só com os dados de um teste não revela esses dados', function () {
    $this->post('/visitante');
    // O programa monta (DB com números pequenos), mas os testes escondidos trocam NUMS por valores que não cabem em um byte.
    $codigo = str_replace('NUMS    DW', 'NUMS    DB', solucao('asm-1'));

    $r = enviar($this, 'asm-1', $codigo)->assertCreated();
    // A tela só vê a etapa atual; o que o servidor gravou (todas as etapas) é que não pode revelar os dados.
    // (O "obtido x esperado" do exemplo do enunciado, que o jogador já vê, fica de fora da conferência.)
    $corpo = (string) preg_replace('/ No exemplo do enunciado: [^|]*/', '', Resultado::orderBy('id')->pluck('mensagem')->implode(' | '));

    expect($r->json('situacao'))->toBe('reprovada')
        ->and($corpo)->toContain('não monta com os dados deste teste')
        ->and($corpo)->not->toMatch('/\d{3,}/')
        ->and($corpo)->not->toContain('40000');
});

it('lacuna ____ sem preencher dá UMA mensagem com a linha, não roda os testes e não conta como tentativa', function () {
    $this->post('/visitante');
    $codigo = "; Que instrução zera um registrador? ____\nDADOS SEGMENT\nDADOS ENDS\nCODIGO SEGMENT\nINICIO: ____ AX, AX\nCODIGO ENDS\n END INICIO";

    $r = enviar($this, 'asm-1', $codigo);

    $r->assertStatus(422);
    expect($r->json('situacao'))->toBe('incompleto')
        ->and($r->json('mensagem'))->toStartWith('Linha 5: falta preencher ____.')
        ->and(substr_count($r->json('mensagem'), 'falta preencher'))->toBe(1)
        ->and($r->json('mensagem'))->not->toContain('MOV, XCHG')
        ->and(Tentativa::count())->toBe(0);
});

it('lacunas em várias linhas saem numa mensagem só, usando a numeração da moldura do editor', function () {
    $this->post('/visitante');
    $codigo = "A>EDLIN HELLO.ASM\n*L\n   10:*DADOS SEGMENT\n   11:*DADOS ENDS\n   12:*CODIGO SEGMENT\n   13:*INICIO: ____ AX, ____\n   14:*    ____ AX, 1\n   15:*CODIGO ENDS\n   16:* END INICIO\n*E";

    $r = enviar($this, 'asm-1', $codigo);

    expect($r->status())->toBe(422)
        ->and($r->json('mensagem'))->toStartWith('Linhas 13 e 14: faltam preencher os ____.');
});

it('a lacuna não conta como falha: o limite do Difícil e a etapa seguem intactos', function () {
    $this->post('/visitante');

    enviar($this, 'asm-1', "INICIO: ____ AX, AX\n", 'a')->assertStatus(422);
    enviar($this, 'asm-1', "INICIO: ____ AX, AX\n", 'b')->assertStatus(422);

    expect(Tentativa::count())->toBe(0);
});

it('mostra só os testes da etapa atual; as futuras chegam como contagem, sem nome nem falha', function () {
    $this->post('/visitante');
    $tarefa = app(CatalogoDeTarefas::class)->tarefa('asm-1');
    $primeira = count($tarefa->etapas[0]['testes']);
    $total = collect($tarefa->etapas)->sum(fn ($e) => count($e['testes']));

    $r = enviar($this, 'asm-1', $tarefa->code)->assertCreated();

    expect($r->json('resultados'))->toHaveCount($primeira)
        ->and($primeira)->toBeLessThan($total)
        ->and(collect($r->json('etapas_bloqueadas'))->sum('testes'))->toBe($total - $primeira)
        ->and($r->json('etapas_bloqueadas.0'))->toHaveKeys(['n', 'testes'])->and($r->json('etapas_bloqueadas.0'))->toHaveCount(2)
        ->and($r->json('etapas_concluidas'))->toBe(0);
});

it('com a tarefa concluída todos os testes aparecem e nada fica bloqueado', function () {
    $this->post('/visitante');
    $tarefa = app(CatalogoDeTarefas::class)->tarefa('asm-1');

    $r = enviar($this, 'asm-1', $tarefa->extras['solucao'])->assertCreated();

    expect($r->json('concluida'))->toBeTrue()
        ->and($r->json('etapas_bloqueadas'))->toBe([])
        ->and($r->json('resultados'))->toHaveCount(collect($tarefa->etapas)->sum(fn ($e) => count($e['testes'])));
});

it('só o teste do exemplo do enunciado diz "obtido x esperado"; os escondidos dizem só o que falhou', function () {
    $this->post('/visitante');
    $tarefa = app(CatalogoDeTarefas::class)->tarefa('asm-1');

    $r = enviar($this, 'asm-1', $tarefa->code)->assertCreated();
    $mensagens = collect($r->json('resultados'))->pluck('mensagem');

    // O exemplo (NUMS = 12, 7, 30, 1, 5) mostra os dois valores, em hexadecimal.
    expect($mensagens[0])->toMatch('/No exemplo do enunciado: AX = 0x[0-9A-F]{4}, esperado 0x0037\.$/');
    // Os outros usam dados que o jogador não vê: nenhum valor esperado sai.
    foreach ($mensagens->slice(1) as $m) {
        expect((string) $m)->not->toContain('esperado 0x')->not->toContain('exemplo do enunciado');
    }
    expect(Resultado::orderBy('id')->pluck('mensagem')->slice(1)->implode('|'))->not->toContain('esperado 0x');
});

it('o exemplo do enunciado também mostra a saída impressa e o texto, com a quebra de linha visível', function () {
    $this->post('/visitante');

    // Um programa que monta e termina sem imprimir nada.
    $quieto = "DADOS SEGMENT\nVALOR DW 1985\nSINAL DB 0\nDADOS ENDS\nCODIGO SEGMENT\n ASSUME CS:CODIGO, DS:DADOS\nINICIO: MOV AX, 4C00H\n INT 21H\nCODIGO ENDS\n END INICIO";
    $saida = enviar($this, 'asm-3', $quieto, 'a')->assertCreated();
    $texto = enviar($this, 'asm-2', app(CatalogoDeTarefas::class)->tarefa('asm-2')->code, 'b')->assertCreated();

    expect($saida->json('resultados.0.mensagem'))->toContain('No exemplo do enunciado: imprimiu «')->toContain('esperado «1985↵»')
        ->and($texto->json('resultados.0.mensagem'))->toContain('No exemplo do enunciado: TEXTO = «olleh», esperado «hello»');
    // Os testes escondidos de saída não mostram o que esperam.
    expect(collect($saida->json('resultados'))->slice(1)->pluck('mensagem')->implode('|'))->not->toContain('esperado «');
});
