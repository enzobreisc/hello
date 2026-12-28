<?php

use App\Contas\Jogador;
use App\Jornada\Dialogos\ProgressoDoRoteiro;
use App\Jornada\Dialogos\RepositorioDeRoteiros;
use App\Jornada\Dialogos\RoteiroInvalido;

/** Roteiro mínimo válido: saída → escolha → réplicas → chegada → cartão. */
function roteiroMinimo(string $id = 'viagem1'): array
{
    $no = fn (string $id, string $cena, ?string $vaiPara, array $extra = []) => [
        'id' => $id, 'cena' => $cena, 'falante' => 'hello', 'emocao' => 'curioso', 'texto' => "Fala {$id}.",
        'vai_para' => $vaiPara, ...$extra,
    ];

    return [
        'id' => $id, 'tipo' => 'viagem', 'versao_esquema' => 2, 'de_ano' => 1985, 'para_ano' => 1989,
        'local' => 'Laboratório', 'saida' => ['local' => 'Laboratório, 1985'],
        'missao' => null, 'gancho_proxima_fase' => null,
        'personagens' => [
            ['id' => 'hello', 'nome' => 'Hello', 'cor' => '#C9C6BC', 'humor_padrao' => 'curioso', 'voz' => 'v', 'bordao' => 'b', 'inspiracao' => 'i'],
        ],
        'inicio' => 's1',
        'nos' => [
            $no('s1', 'saida', 'esc', ['efeito' => [['tipo' => 'tremer', 'valor' => 'a tela'], ['tipo' => 'interjeicao', 'valor' => '!!']]]),
            ['id' => 'esc', 'cena' => 'saida', 'falante' => 'hello', 'emocao' => 'serio', 'texto' => 'E agora?', 'escolhas' => [
                ['texto' => 'Calor', 'efeito' => ['tipo' => 'tom', 'valor' => 'caloroso'], 'vai_para' => 'ra'],
                ['texto' => 'Seco', 'efeito' => ['tipo' => 'tom', 'valor' => 'seco'], 'vai_para' => 'rb'],
            ]],
            $no('ra', 'saida', 'c1'),
            $no('rb', 'saida', 'c1'),
            $no('c1', 'chegada', 'q1'),
            $no('q1', 'cartoes', null, ['falante' => 'narracao', 'cartao' => 'ritchie', 'midia' => 'pagina', 'texto' => 'Quem foi: Dennis.']),
        ],
        'quem_foi' => [
            ['id' => 'ritchie', 'nome' => 'Dennis', 'anos' => '1941–2011', 'contribuicao' => 'Criou C.', 'fonte' => 'https://exemplo.org/ritchie'],
        ],
        'anotacoes_historicas' => [['id' => 'a1', 'fato' => 'Segredo de revisão.']],
    ];
}

/** Grava o roteiro numa pasta temporária e devolve o repositório que aponta para ela. */
function repositorioCom(array $roteiro, string $id = 'viagem1'): RepositorioDeRoteiros
{
    $pasta = sys_get_temp_dir().'/roteiros-'.bin2hex(random_bytes(4));
    mkdir($pasta);
    file_put_contents("{$pasta}/{$id}.json", json_encode($roteiro));

    return new RepositorioDeRoteiros($pasta);
}

it('valida os sete roteiros reais de docs/dialogos', function (string $id) {
    $repositorio = new RepositorioDeRoteiros(base_path('docs/dialogos'));

    expect($repositorio->carregar($id)['id'])->toBe($id);
})->with(RepositorioDeRoteiros::IDS);

it('serve o roteiro como prop nas três páginas', function (string $url, string $componente, string $id) {
    entrarComTudoFechado();
    $this->get($url)->assertOk()->assertInertia(fn ($page) => $page
        ->component($componente)
        ->where('roteiro.id', $id)
        ->where('roteiro.versao_esquema', 2)
        ->has('roteiro.nos')
        ->has('roteiro.personagens')
        ->where('progresso', null));
})->with([
    ['/abertura', 'Abertura', 'abertura'],
    ['/viagem/1', 'Viagem', 'ponte_asm_sql'],
    ['/viagem/4', 'Viagem', 'ponte_sql_md'],
    ['/final', 'Final', 'final'],
]);

it('não manda ao navegador as anotações de revisão nem as notas de direção', function () {
    entrarComTudoFechado();
    $this->get('/viagem/1')->assertInertia(fn ($page) => $page
        ->missing('roteiro.anotacoes_historicas')
        ->missing('roteiro.personagens.0.voz')
        ->missing('roteiro.personagens.0.bordao')
        ->missing('roteiro.personagens.0.inspiracao'));
});

it('só carrega ids da lista fixa, nunca um caminho', function (string $id) {
    $repositorio = new RepositorioDeRoteiros(base_path('docs/dialogos'));

    expect(fn () => $repositorio->carregar($id))->toThrow(RoteiroInvalido::class, 'desconhecido');
})->with(['../tarefas', 'viagem6', 'viagem1.json', '/etc/passwd', '']);

it('rejeita roteiro fora do esquema', function (string $motivo, Closure $estraga) {
    $roteiro = roteiroMinimo();
    $estraga($roteiro);

    expect(fn () => repositorioCom($roteiro)->carregar('viagem1'))->toThrow(RoteiroInvalido::class, $motivo);
})->with([
    'versão antiga' => ['versao_esquema', function (&$r) {
        $r['versao_esquema'] = 1;
    }],
    'id diferente do arquivo' => ['id deve ser', function (&$r) {
        $r['id'] = 'viagem2';
    }],
    'início inexistente' => ['não existe', function (&$r) {
        $r['inicio'] = 'nao_existe';
    }],
    'vai_para quebrado' => ['vai_para quebrado', function (&$r) {
        $r['nos'][2]['vai_para'] = 'nada';
    }],
    'nó duplicado' => ['duplicado', function (&$r) {
        $r['nos'][3]['id'] = 'ra';
    }],
    'falante inexistente' => ['falante inexistente', function (&$r) {
        $r['nos'][0]['falante'] = 'pessoa_real';
    }],
    'emoção inválida' => ['emocao inválida', function (&$r) {
        $r['nos'][0]['emocao'] = 'furioso';
    }],
    'texto longo demais' => ['280', function (&$r) {
        $r['nos'][0]['texto'] = str_repeat('a', 281);
    }],
    'efeito inválido' => ['efeito inválido', function (&$r) {
        $r['nos'][0]['efeito'] = ['tipo' => 'explodir', 'valor' => 'x'];
    }],
    'só uma opção' => ['2 ou 3', function (&$r) {
        array_pop($r['nos'][1]['escolhas']);
    }],
    'tons repetidos' => ['tons diferentes', function (&$r) {
        $r['nos'][1]['escolhas'][1]['efeito']['valor'] = 'caloroso';
    }],
    'escolhas e vai_para juntos' => ['e não dos dois', function (&$r) {
        $r['nos'][1]['vai_para'] = 'ra';
    }],
    'dois nós finais' => ['exatamente 1', function (&$r) {
        $r['nos'][2]['vai_para'] = null;
    }],
    'nó inalcançável' => ['inalcançáveis', function (&$r) {
        $r['nos'][] = ['id' => 'ilha', 'cena' => 'chegada', 'falante' => 'hello', 'emocao' => 'neutro', 'texto' => 'x', 'vai_para' => 'c1'];
    }],
    'ciclo' => ['ciclo', function (&$r) {
        $r['nos'][4]['vai_para'] = 's1';
    }],
    'cartão sem pessoa' => ['cartao não existe', function (&$r) {
        $r['nos'][5]['cartao'] = 'ninguem';
    }],
    'mídia inválida' => ['midia', function (&$r) {
        $r['nos'][5]['midia'] = 'retrato';
    }],
    'fonte com javascript:' => ['URL http', function (&$r) {
        $r['quem_foi'][0]['fonte'] = 'javascript:alert(1)';
    }],
    'cor inválida' => ['#RRGGBB', function (&$r) {
        $r['personagens'][0]['cor'] = 'red';
    }],
]);

it('rejeita JSON quebrado e arquivo ausente', function () {
    $pasta = sys_get_temp_dir().'/roteiros-'.bin2hex(random_bytes(4));
    mkdir($pasta);
    file_put_contents("{$pasta}/viagem1.json", '{ quebrado');
    $repositorio = new RepositorioDeRoteiros($pasta);

    expect(fn () => $repositorio->carregar('viagem1'))->toThrow(RoteiroInvalido::class, 'JSON inválido')
        ->and(fn () => $repositorio->carregar('viagem2'))->toThrow(RoteiroInvalido::class, 'não encontrado');
});

it('aceita o roteiro mínimo', function () {
    expect(repositorioCom(roteiroMinimo())->carregar('viagem1')['id'])->toBe('viagem1');
});

// Progresso -------------------------------------------------------------

it('exige jogador para guardar o progresso', function () {
    $this->postJson('/roteiros/viagem1/progresso', ['no' => 's01', 'escolhas' => []])->assertUnauthorized();
});

it('guarda onde o jogador parou e o tom vem do roteiro', function () {
    $jogador = Jogador::create();
    $this->actingAs($jogador);

    $this->postJson('/roteiros/viagem1/progresso', [
        'no' => 's12',
        'escolhas' => [['no' => 'esc1', 'indice' => 1]],
        'ultimo_tom' => 'seco', // ignorado: o tom é o do roteiro
    ])->assertOk()->assertJson(['no' => 's12', 'ultimo_tom' => 'brincalhao', 'concluido' => false]);

    $salvo = ProgressoDoRoteiro::sole();
    expect($salvo->jogador_id)->toBe($jogador->id)
        ->and($salvo->escolhas)->toBe([['no' => 'esc1', 'indice' => 1]])
        ->and($salvo->concluido_em)->toBeNull();

    // Segunda gravação atualiza a mesma linha e marca como concluído uma vez só.
    $this->postJson('/roteiros/viagem1/progresso', ['no' => 'fim', 'escolhas' => [], 'concluido' => true])->assertOk();
    $primeira = ProgressoDoRoteiro::sole()->concluido_em;
    $this->postJson('/roteiros/viagem1/progresso', ['no' => 'fim', 'escolhas' => [], 'concluido' => true])->assertOk();

    expect(ProgressoDoRoteiro::count())->toBe(1)
        ->and(ProgressoDoRoteiro::sole()->concluido_em->equalTo($primeira))->toBeTrue();
});

it('recusa nó, escolha ou roteiro que não existem', function (string $url, array $corpo, int $status) {
    $this->actingAs(Jogador::create());

    $this->postJson($url, $corpo)->assertStatus($status);
    expect(ProgressoDoRoteiro::count())->toBe(0);
})->with([
    'nó inexistente' => ['/roteiros/viagem1/progresso', ['no' => 'zzz', 'escolhas' => []], 422],
    'opção inexistente' => ['/roteiros/viagem1/progresso', ['no' => 's12', 'escolhas' => [['no' => 'esc1', 'indice' => 2 + 1]]], 422],
    'escolha em nó sem opções' => ['/roteiros/viagem1/progresso', ['no' => 's12', 'escolhas' => [['no' => 's01', 'indice' => 0]]], 422],
    'escolha repetida' => ['/roteiros/viagem1/progresso', ['no' => 's12', 'escolhas' => [['no' => 'esc1', 'indice' => 0], ['no' => 'esc1', 'indice' => 1]]], 422],
    'sem lista de escolhas' => ['/roteiros/viagem1/progresso', ['no' => 's12'], 422],
    'roteiro fora da lista' => ['/roteiros/viagem9/progresso', ['no' => 's01', 'escolhas' => []], 404],
]);

it('um jogador não enxerga o progresso de outro', function () {
    config(['hello.fases_ativas' => [1, 2, 3, 4, 5, 6]]); // viagem1 existe na versão 2
    $a = fecharFases(Jogador::create());
    $b = fecharFases(Jogador::create());
    ProgressoDoRoteiro::create(['jogador_id' => $a->id, 'roteiro' => 'viagem1', 'no' => 's12', 'escolhas' => [['no' => 'esc1', 'indice' => 0]], 'ultimo_tom' => 'caloroso']);

    $this->actingAs($b)->get('/viagem/1')->assertInertia(fn ($page) => $page->where('progresso', null));
    $this->actingAs($a)->get('/viagem/1')->assertInertia(fn ($page) => $page
        ->where('progresso.no', 's12')
        ->where('progresso.concluido', false)
        ->where('progresso.escolhas.0.indice', 0));
});

it('ignora progresso salvo de um nó que não existe mais', function () {
    $jogador = fecharFases(Jogador::create());
    ProgressoDoRoteiro::create(['jogador_id' => $jogador->id, 'roteiro' => 'final', 'no' => 'no_antigo', 'escolhas' => []]);

    $this->actingAs($jogador)->get('/final')->assertInertia(fn ($page) => $page->where('progresso', null));
});
