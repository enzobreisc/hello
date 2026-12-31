<?php

use App\Agentes\Partida\ProvedorEmUso;
use App\BancoDescartavel\BancoDescartavelIndisponivel;
use App\Contas\Jogador;
use App\Correcao\Corretor;
use App\Correcao\MedicaoDeCorrecao;
use App\Correcao\Tentativa;
use App\Escritorio\MarcoDoEscritorio;
use App\Jornada\Tarefa;
use App\Status\ServicosDoStatus;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia;

/** Corretor que simula o banco de correção fora do ar (a tentativa então vira 503, como na rota real). */
class StatusCorretorFora implements Corretor
{
    public function corrigir(Tentativa $tentativa, Tarefa $tarefa): array
    {
        throw new BancoDescartavelIndisponivel('fora do ar para o teste');
    }
}

/** Sem banco descartável real: a sonda responde "fora" sem tentar conectar. */
class StatusSemBancoDescartavel extends ServicosDoStatus
{
    protected function sondar(): bool
    {
        return false;
    }
}

beforeEach(function () {
    app()->instance(ServicosDoStatus::class, new StatusSemBancoDescartavel);
});

/** Um horário do dia de hoje (UTC) no fuso do app, do jeito que o banco guarda. */
function statusHoraDoDia(int $segundos): Carbon
{
    return Carbon::now('UTC')->startOfDay()->addSeconds($segundos)->setTimezone(config('app.timezone', 'UTC'));
}

function statusMedicao(int $fase, string $desfecho, int $ms, ?Carbon $quando = null): void
{
    MedicaoDeCorrecao::create([
        'fase' => $fase,
        'tarefa' => "fase-{$fase}",
        'desfecho' => $desfecho,
        'duracao_ms' => $ms,
        'criado_em' => $quando ?? now(),
    ]);
}

function statusUso(string $origem, int $passos, Carbon $quando): void
{
    DB::table('usos_ia')->insert([
        'modelo' => app(ProvedorEmUso::class)->modelo(),
        'origem' => $origem,
        'passos' => $passos,
        'custo' => 0,
        'criado_em' => $quando,
    ]);
}

it('os números saem certos do banco: mediana, p95, falhas por fase e a cota do dia sem gravadas nem a de ontem', function () {
    foreach ([100, 200, 300, 400, 1000] as $ms) {
        statusMedicao(1, 'aprovada', $ms);
    }
    statusMedicao(1, 'erro', 50);
    statusMedicao(1, 'indisponivel', 60);
    foreach ([100, 200, 300, 400] as $ms) {
        statusMedicao(4, 'reprovada', $ms);
    }
    statusMedicao(4, 'aprovada', 9000, now()->subDays(8)); // fora da janela de 7 dias

    statusUso('ao_vivo', 3, statusHoraDoDia(3600));
    statusUso('juiz', 2, statusHoraDoDia(7200));
    statusUso('gravada', 6, statusHoraDoDia(7200));
    statusUso('ao_vivo', 10, statusHoraDoDia(-1));

    $this->get('/status')->assertOk()->assertInertia(fn (AssertableInertia $p) => $p
        ->component('Status')
        ->where('janela_dias', 7)
        ->where('correcao.fases.0.nome', 'Assembly')
        ->where('correcao.fases.0.correcoes', 7)
        ->where('correcao.fases.0.mediana_ms', 300)
        ->where('correcao.fases.0.p95_ms', 1000)
        ->where('correcao.fases.0.falhas', 2)
        ->where('correcao.fases.1.nome', 'SQL')
        ->where('correcao.fases.1.correcoes', 4)
        ->where('correcao.fases.1.mediana_ms', 250)
        ->where('correcao.fases.1.p95_ms', 400)
        ->where('correcao.fases.1.falhas', 0)
        ->where('correcao.fases.2.nome', 'Agentes de IA')
        ->where('correcao.fases.2.correcoes', 0)
        ->where('correcao.fases.2.mediana_ms', null)
        ->where('ia.usados', 5)
        ->where('ia.limite', 100)
        ->where('servicos.0.estado', 'no_ar')
        ->where('servicos.1.estado', 'no_ar')
        ->where('servicos.2.estado', 'fora'));
});

it('página vazia: sem correção nem pedido de IA, a página abre sem erro e com zeros', function () {
    $this->get('/status')->assertOk()->assertInertia(fn (AssertableInertia $p) => $p
        ->component('Status')
        ->where('correcao.fases.0.correcoes', 0)
        ->where('correcao.fases.0.mediana_ms', null)
        ->where('correcao.fases.0.p95_ms', null)
        ->where('correcao.fases.0.falhas', 0)
        ->where('ia.usados', 0)
        ->where('ia.limite', 100));
});

it('nenhuma informação sensível: nem jogador, IP, código, resultado ou segredo de configuração aparece na resposta', function () {
    config([
        'database.connections.pgsql.host' => 'banco-do-jogo-secreto.exemplo',
        'database.connections.pgsql.password' => 'senha-do-jogo-xyz',
        'database.connections.descartavel.host' => 'banco-descartavel-secreto.exemplo',
        'database.connections.descartavel.username' => 'usuario-admin-xyz',
        'database.connections.descartavel.password' => 'senha-descartavel-xyz',
        'database.connections.descartavel.database' => 'banco-descartavel-xyz',
    ]);

    $vitima = Jogador::create(['apelido' => 'vitima-secreta', 'email' => 'vitima@exemplo.com.br', 'password' => 'senha-da-vitima-xyz']);
    $tentativa = Tentativa::create([
        'jogador_id' => $vitima->id,
        'tarefa' => 'asm-1',
        'tarefa_versao' => 1,
        'chave' => 'chave-secreta-xyz',
        'codigo' => 'MOV AX, 1 ; codigo-secreto-xyz',
        'situacao' => 'reprovada',
        'duracao_ms' => 120,
    ]);
    $tentativa->resultados()->create(['nome' => 'teste escondido', 'passou' => false, 'mensagem' => 'mensagem-secreta-abc']);
    DB::table('usos_ia')->insert([
        'tentativa_id' => $tentativa->id,
        'jogador_id' => $vitima->id,
        'ip' => '203.0.113.99',
        'origem' => 'ao_vivo',
        'modelo' => 'modelo-de-teste',
        'passos' => 2,
        'custo' => 0,
        'criado_em' => now(),
    ]);
    statusMedicao(1, 'reprovada', 100);

    // Visto por um visitante logado, que é o caso em que o Inertia também manda os dados da sessão.
    $this->post('/visitante')->assertRedirect();
    $corpo = (string) $this->get('/status')->assertOk()->getContent();

    $proibidos = [
        'vitima-secreta', 'vitima@exemplo.com.br', 'senha-da-vitima-xyz', $vitima->fresh()->password,
        'chave-secreta-xyz', 'codigo-secreto-xyz', 'mensagem-secreta-abc', 'teste escondido', '203.0.113.99',
        'banco-do-jogo-secreto.exemplo', 'senha-do-jogo-xyz', 'banco-descartavel-secreto.exemplo',
        'usuario-admin-xyz', 'senha-descartavel-xyz', 'banco-descartavel-xyz', 'modelo-de-teste',
        '"jogador_id"', '"ip"', '"codigo"', '"email"', '"password"', '"id"',
    ];
    // Chave da aplicação só entra na conta se existir (em teste ela pode vir vazia).
    if ((string) config('app.key') !== '') {
        $proibidos[] = (string) config('app.key');
    }
    foreach ($proibidos as $trecho) {
        expect($corpo)->not->toContain($trecho);
    }
});

it('cache curto: a página mostra o que tinha no último minuto e atualiza depois dele', function () {
    statusMedicao(1, 'aprovada', 300);
    $this->get('/status')->assertInertia(fn (AssertableInertia $p) => $p->where('correcao.fases.0.correcoes', 1));

    statusMedicao(1, 'aprovada', 500);
    $this->get('/status')->assertInertia(fn (AssertableInertia $p) => $p->where('correcao.fases.0.correcoes', 1));

    $this->travel(61)->seconds();
    $this->get('/status')->assertInertia(fn (AssertableInertia $p) => $p->where('correcao.fases.0.correcoes', 2));
});

it('limite de pedidos: o status para no 31º pedido do minuto do mesmo IP, com 429', function () {
    $ip = ['REMOTE_ADDR' => '198.51.100.23'];
    for ($i = 0; $i < 30; $i++) {
        $this->withServerVariables($ip)->get('/status')->assertOk();
    }

    $this->withServerVariables($ip)->get('/status')->assertStatus(429);
});

it('banco descartável fora do ar vira estado fora, e a sonda não mostra o erro do banco', function () {
    config(['database.connections.descartavel.host' => '127.0.0.1', 'database.connections.descartavel.port' => '1']);
    Cache::forget('status:banco-descartavel');

    expect((new ServicosDoStatus)->bancoDescartavelNoAr())->toBeFalse();
    expect(Cache::get('status:banco-descartavel'))->toBeFalse();
});

it('uma tentativa pela rota grava uma medição só com fase, tarefa e desfecho, sem dado do jogador', function () {
    $this->post('/visitante');
    $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'medida-1'])->assertCreated();

    expect(MedicaoDeCorrecao::count())->toBe(1);
    $medicao = MedicaoDeCorrecao::first();
    expect([$medicao->fase, $medicao->tarefa])->toBe([1, 'asm-1'])
        ->and($medicao->desfecho)->toBeIn(['aprovada', 'reprovada'])
        ->and($medicao->duracao_ms)->toBeGreaterThanOrEqual(0);
    expect(Schema::getColumnListing('medicoes_de_correcao'))->toEqualCanonicalizing(['id', 'fase', 'tarefa', 'desfecho', 'duracao_ms', 'criado_em']);
});

it('banco de correção fora do ar entra como falha na medição, e a tentativa não é contada', function () {
    config(['hello.corretores.1' => StatusCorretorFora::class]);
    $this->post('/visitante');

    $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'fora-1'])->assertStatus(503);

    expect(Tentativa::count())->toBe(0)
        ->and(MedicaoDeCorrecao::where('desfecho', 'indisponivel')->count())->toBe(1);

    $this->get('/status')->assertInertia(fn (AssertableInertia $p) => $p
        ->where('correcao.fases.0.falhas', 1)
        ->where('correcao.fases.0.mediana_ms', null));
});

/** Marcos de `n` jogadores de mentira numa fase: cada um com `visitas` visitas em dois objetos. */
function statusMarcos(int $fase, int $jogadores, int $visitas): void
{
    for ($i = 0; $i < $jogadores; $i++) {
        $jogador = Jogador::create(['apelido' => "marco-{$fase}-{$i}", 'email' => "marco-{$fase}-{$i}@exemplo.com.br", 'password' => 'senha-xyz-123']);
        foreach (['xt', 'telefone'] as $objeto) {
            MarcoDoEscritorio::create(['jogador_id' => $jogador->id, 'fase' => $fase, 'objeto' => $objeto, 'visitas' => $visitas, 'primeira_em' => now()]);
        }
    }
}

it('com o escritório desligado a chave escritorio é nula e a página é a da versão 1', function () {
    config(['hello.escritorio' => false]);
    statusMarcos(1, 6, 2);

    $this->get('/status')->assertOk()->assertInertia(fn (AssertableInertia $p) => $p
        ->component('Status')
        ->where('escritorio', null)
        ->has('correcao.fases')
        ->has('servicos', 3));
});

it('com o escritório ligado, as visitas por época somam e contam jogadores distintos, e época com poucos jogadores não mostra número', function () {
    config(['hello.escritorio' => true, 'hello.fases_ativas' => [1, 2, 3, 4, 5, 6]]);
    statusMarcos(1, 6, 3);  // 6 jogadores, 2 objetos, 3 visitas cada: 36 visitas
    statusMarcos(2, 4, 9);  // abaixo do mínimo de 5 jogadores

    $this->get('/status')->assertOk()->assertInertia(fn (AssertableInertia $p) => $p
        ->has('escritorio.fases', 6)
        ->where('escritorio.fases.0', ['numero' => 1, 'ano' => 1985, 'visitas' => 36, 'jogadores' => 6])
        ->where('escritorio.fases.1', ['numero' => 2, 'ano' => 1989, 'visitas' => null, 'jogadores' => null])
        ->where('escritorio.fases.5', ['numero' => 6, 'ano' => 2026, 'visitas' => null, 'jogadores' => null]));
});

it('sem nenhum marco, o bloco do escritório sai com as seis épocas sem número, e nada quebra', function () {
    config(['hello.escritorio' => true, 'hello.fases_ativas' => [1, 2, 3, 4, 5, 6]]);

    $this->get('/status')->assertOk()->assertInertia(fn (AssertableInertia $p) => $p
        ->has('escritorio.fases', 6)
        ->where('escritorio.fases.0.visitas', null));
});

it('o bloco do escritório respeita as fases ativas', function () {
    config(['hello.escritorio' => true, 'hello.fases_ativas' => [1, 4, 6]]);

    $this->get('/status')->assertOk()->assertInertia(fn (AssertableInertia $p) => $p
        ->has('escritorio.fases', 3)
        ->where('escritorio.fases.1.numero', 4));
});
