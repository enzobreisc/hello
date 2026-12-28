<?php

use App\Contas\Jogador;
use App\Jornada\NovaJornada;
use App\Jornada\Progresso;
use Illuminate\Support\Facades\DB;

/** Um jogador com avanço em tudo o que a jornada guarda. */
function jogadorComAvanco(string $nome = ''): Jogador
{
    $jogador = Jogador::create(['nome' => $nome !== '' ? $nome : null]);
    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'concluida_em' => now(), 'pontos' => 50]);
    DB::table('roteiro_progressos')->insert(['jogador_id' => $jogador->id, 'roteiro' => 'abertura', 'no' => 'fim', 'escolhas' => '[]', 'concluido_em' => now(), 'criado_em' => now(), 'atualizado_em' => now()]);
    DB::table('estado_de_mensagens')->insert(['jogador_id' => $jogador->id, 'conversa' => 'asm-1', 'mensagem' => 'oi', 'lida_em' => now(), 'criado_em' => now(), 'atualizado_em' => now()]);

    return $jogador;
}

function avancoDe(Jogador $jogador): array
{
    return [
        'progressos' => DB::table('progressos')->where('jogador_id', $jogador->id)->count(),
        'roteiro_progressos' => DB::table('roteiro_progressos')->where('jogador_id', $jogador->id)->count(),
        'estado_de_mensagens' => DB::table('estado_de_mensagens')->where('jogador_id', $jogador->id)->count(),
    ];
}

it('zera o avanço do jogador logado e volta ao início', function () {
    $jogador = jogadorComAvanco();

    test()->actingAs($jogador)->post('/jornada/nova', ['confirmar' => true])->assertRedirect(route('inicio'));

    expect(avancoDe($jogador))->toBe(['progressos' => 0, 'roteiro_progressos' => 0, 'estado_de_mensagens' => 0]);
    expect(Jogador::find($jogador->id))->not->toBeNull();
});

it('nunca toca no avanço de outro jogador', function () {
    $quem = jogadorComAvanco('Ana');
    $outro = jogadorComAvanco('Bia');

    test()->actingAs($quem)->post('/jornada/nova', ['confirmar' => true]);

    expect(avancoDe($outro))->toBe(['progressos' => 1, 'roteiro_progressos' => 1, 'estado_de_mensagens' => 1]);
});

it('o visitante também zera a própria jornada, com a mesma regra', function () {
    $visitante = Jogador::create();
    Progresso::create(['jogador_id' => $visitante->id, 'tarefa' => 'asm-1', 'concluida_em' => now()]);

    test()->actingAs($visitante)->post('/jornada/nova', ['confirmar' => true])->assertRedirect();

    expect(avancoDe($visitante)['progressos'])->toBe(0);
});

it('sem confirmação na tela e no pedido, não zera nada', function () {
    $jogador = jogadorComAvanco();

    test()->actingAs($jogador)->post('/jornada/nova', [])->assertSessionHasErrors('confirmar');
    test()->actingAs($jogador)->post('/jornada/nova', ['confirmar' => false])->assertSessionHasErrors('confirmar');

    expect(avancoDe($jogador)['progressos'])->toBe(1);
});

it('quem não entrou não zera nada e não ganha resposta de sucesso', function () {
    $jogador = jogadorComAvanco();

    $resposta = test()->post('/jornada/nova', ['confirmar' => true]);

    expect($resposta->status())->toBeIn([302, 401]);
    expect(avancoDe($jogador)['progressos'])->toBe(1);
});

it('não apaga as tentativas, para a cota de IA (usos_ia cai em cascata delas) não renascer', function () {
    $jogador = jogadorComAvanco();
    $tentativa = DB::table('tentativas')->insertGetId([
        'jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'chave' => 'teste-nova-jornada', 'codigo' => 'nop',
        'situacao' => 'aprovada', 'criado_em' => now(), 'atualizado_em' => now(),
    ]);

    test()->actingAs($jogador)->post('/jornada/nova', ['confirmar' => true]);

    expect(DB::table('tentativas')->where('id', $tentativa)->exists())->toBeTrue();
});

it('tem limite de uso por jogador: o quarto pedido do minuto volta 429', function () {
    $jogador = jogadorComAvanco();

    foreach (range(1, 3) as $_) {
        test()->actingAs($jogador)->post('/jornada/nova', ['confirmar' => true])->assertRedirect();
    }

    test()->actingAs($jogador)->post('/jornada/nova', ['confirmar' => true])->assertStatus(429);
});

it('NovaJornada lista só as tabelas que guardam o avanço', function () {
    expect(NovaJornada::TABELAS)->not->toContain('tentativas')->not->toContain('usos_ia')->not->toContain('jogadores');
});
