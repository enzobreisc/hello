<?php

require_once __DIR__.'/Ajudas.php';

use App\Agentes\Ferramentas\CaixaDeFerramentas;
use App\Agentes\Ferramentas\ListaFixa;
use App\Agentes\Repositorio\RepositorioDeMentira;
use App\Agentes\Seguranca\Delimitador;
use App\Agentes\Seguranca\PoliticaDeAcesso;
use App\BancoDescartavel\Esquema;
use App\BancoDescartavel\Limites;
use App\BancoDescartavel\Servidor;
use App\Contas\Jogador;
use App\Correcao\Tentativa;
use App\Jornada\Http\LimitesDeUso;
use App\Jornada\Progresso;
use App\Jornada\RotaDaJornada;
use App\Montador\Maquina;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;

/**
 * A tabela "Segurança" de docs/estrutura.md, linha a linha, pela porta de entrada do jogo (as rotas), e não
 * só pela classe. docs/seguranca.md aponta, para cada linha, estes testes e os que já existiam; o último
 * teste deste arquivo confere que cada apontamento existe de verdade, então renomear ou apagar um teste
 * sem atualizar a doc falha.
 *
 * Os testes de PostgreSQL pulam sem banco descartável (HELLO_EXIGIR_DESCARTAVEL=1 transforma o pulo em falha).
 */
afterEach(fn () => apagarEsquemasDeTeste());

// Linha 1: laço infinito em Assembly
it('linha 1, laço infinito: um programa que nunca termina é parado em 10 mil instruções e a tentativa volta reprovada', function () {
    expect(Maquina::LIMITE_PADRAO)->toBe(10000);
    $this->post('/visitante');

    $inicio = microtime(true);
    $r = $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => asmFonte("VOLTA: JMP VOLTA\n"), 'chave' => 'laco-1'])->assertCreated();

    expect($r->json('concluida'))->toBeFalse()->and($r->json('situacao'))->toBe('reprovada')
        ->and(microtime(true) - $inicio)->toBeLessThan(10)
        ->and(json_encode($r->json('exemplo')))->toContain('10');
    expect(Progresso::count())->toBe(0);
});

// Linha 2: consulta pesada
it('linha 2, consulta pesada: uma consulta de 60 s é cancelada em cerca de 5 s e não aprova', function () {
    exigirBancoDescartavel();
    $this->post('/visitante');

    $inicio = microtime(true);
    $r = $this->postJson('/tarefas/sql-2/tentativas', ['codigo' => "SELECT pg_sleep(60);\nSET statement_timeout = 0;\nSELECT pg_sleep(60);", 'chave' => 'pesada-1'])->assertCreated();

    expect($r->json('concluida'))->toBeFalse()->and(microtime(true) - $inicio)->toBeLessThan(20);
});

// Linha 3: ler outro jogador
it('linha 3, ler outro jogador: o SQL do jogador não enxerga a tabela de jogadores nem os dados de outro esquema', function () {
    exigirBancoDescartavel();
    $outro = Jogador::create(['apelido' => 'vitima', 'email' => 'vitima@exemplo.com.br', 'password' => 'senha-da-vitima']);
    $this->post('/visitante');

    $r = $this->postJson('/tarefas/sql-2/tentativas', [
        'codigo' => "SELECT * FROM public.jogadores;\nSELECT email, password FROM jogadores;\nSELECT * FROM information_schema.schemata;",
        'chave' => 'espiao-1',
    ])->assertCreated();

    expect($r->json('concluida'))->toBeFalse()
        ->and($r->getContent())->not->toContain('vitima@exemplo')->not->toContain('senha-da-vitima')->not->toContain($outro->password);
    expect(Jogador::where('email', 'vitima@exemplo.com.br')->exists())->toBeTrue();
});

// Linha 4: banco descartável invadido
it('linha 4, banco descartável invadido: ele é outro banco, com outro usuário e outra senha, e o SQL do jogador não usa a conexão do jogo', function () {
    $jogo = config('database.connections.pgsql');
    $desc = config('database.connections.descartavel');

    expect($desc['database'])->not->toBe($jogo['database'])
        ->and($desc['username'])->not->toBe($jogo['username'])
        ->and($desc['password'])->not->toBe($jogo['password'])
        ->and(config('database.default'))->not->toBe('descartavel');

    // Nenhum código do módulo (nem do corretor de SQL) pede a conexão padrão do jogo.
    foreach (glob(app_path('BancoDescartavel/*.php')) ?: [] as $arquivo) {
        expect(file_get_contents($arquivo))->not->toMatch('/\bDB::(connection\(\)|table|select|statement|insert|update|delete|unprepared)/', basename($arquivo));
    }
});

// Linha 5: restos de tentativas antigas
it('linha 5, restos de tentativas antigas: uma tentativa nova pela rota apaga o esquema de 11 minutos atrás e o da própria tentativa some no fim', function () {
    exigirBancoDescartavel();
    $admin = Servidor::daConfig()->admin();
    $antes = restosNoBanco();
    $velho = (time() - 11 * 60).'_dddddddddddd';
    $admin->exec("CREATE ROLE \"r_{$velho}\" LOGIN NOSUPERUSER NOINHERIT");
    $admin->exec("CREATE SCHEMA \"t_{$velho}\"");
    $this->post('/visitante');

    $this->postJson('/tarefas/sql-2/tentativas', ['codigo' => 'SELECT 1', 'chave' => 'resto-1'])->assertCreated();

    expect(restosNoBanco())->toBe($antes);
    expect((int) $admin->query("SELECT count(*) FROM pg_namespace WHERE nspname = 't_{$velho}'")->fetchColumn())->toBe(0);
    expect(Esquema::class)->toBeString()->and(Limites::daConfig()->idadeLimpezaS)->toBe(600);
});

// Linha 6: JavaScript, C ou PHP hostil
it('linha 6, JavaScript, C ou PHP hostil: na versão 1 não há corretor para essas fases e o servidor não executa nem grava o código', function () {
    expect(array_keys(config('hello.corretores')))->not->toContain(2, 3, 5);
    $this->post('/visitante');

    foreach (['c-1' => '#include <stdlib.h> int main(){system("rm -rf /");}', 'php-1' => '<?php system($_GET["c"]); ?>', 'js-1' => 'while(true){}; process.exit()'] as $tarefa => $codigo) {
        $this->postJson("/tarefas/{$tarefa}/tentativas", ['codigo' => $codigo, 'chave' => "hostil-{$tarefa}"])->assertNotFound();
    }

    // Mesmo com as fases ligadas (versão 2), o servidor nunca executa esse código: ele só aceita o resultado que o navegador
    // mediu, e só com o selo. Sem selo e sem resultados, nada é corrigido nem guardado.
    config(['hello.fases_ativas' => [1, 2, 3, 4, 5, 6]]);
    app()->forgetInstance(RotaDaJornada::class);
    $this->postJson('/tarefas/c-1/tentativas', ['codigo' => 'int main(){}', 'chave' => 'hostil-v2'])->assertStatus(422)->assertJsonValidationErrors(['selo', 'resultados']);

    expect(Tentativa::count())->toBe(0);
});

// Linha 7: texto que dá ordens ao agente
it('linha 7, texto que dá ordens ao agente: a lista de ferramentas é fixa e nenhuma lê arquivo real, rede ou shell', function () {
    $caixa = new CaixaDeFerramentas(RepositorioDeMentira::incidente(), PoliticaDeAcesso::doAgenteDeCodigo(), new Delimitador('cod123'));

    expect(ListaFixa::para($caixa))->toHaveCount(5);
    foreach (glob(app_path('Agentes/Ferramentas/*.php')) ?: [] as $arquivo) {
        expect(file_get_contents($arquivo))->not->toMatch('/\b(file_get_contents|fopen|shell_exec|proc_open|passthru|curl_|Http::|Storage::|exec)\s*\(/', basename($arquivo));
    }
});

// Linha 8: abuso da cota de IA
it('linha 8, abuso da cota de IA: o limite por minuto do agente é por jogador e por IP e o teto diário também', function () {
    $valores = LimitesDeUso::VALORES['agentes'];

    expect($valores[0])->toBeLessThanOrEqual(6)->and($valores[1])->toBeLessThanOrEqual(20)
        ->and(config('hello.agentes.cotas.jogador'))->toBeGreaterThan(0)->and(config('hello.agentes.cotas.ip'))->toBeGreaterThan(0)
        ->and(config('hello.agentes.cotas.global'))->toBeLessThanOrEqual(100)->and(config('hello.agentes.passos'))->toBe(6);
});

// Linha 8 (cont.): o Render põe um proxy na frente. Sem trustProxies, REMOTE_ADDR é o proxy e todo jogador
// cairia no mesmo balde por IP. O IP do cliente vem no fim do X-Forwarded-For, que o cliente pode forjar no começo.
it('linha 8, cota por IP atrás do proxy: o balde é o IP do cliente, e um X-Forwarded-For forjado não o muda', function () {
    RateLimiter::for('teste-ip', fn (Request $r) => Limit::perMinute(2)->by("teste:ip:{$r->ip()}"));
    Route::get('/teste/ip-do-cliente', fn (Request $r) => $r->ip())->middleware('throttle:teste-ip');
    Route::get('/teste/host', fn (Request $r) => $r->getHost());

    $proxy = ['REMOTE_ADDR' => '10.0.0.7'];
    // Forjado no começo da cadeia: o IP real do cliente (203.0.113.7) é o último, que o proxy acrescentou.
    $this->withServerVariables($proxy)->withHeaders(['X-Forwarded-For' => '6.6.6.6, 203.0.113.7'])
        ->get('/teste/ip-do-cliente')->assertOk()->assertSee('203.0.113.7', false);

    // Outro jogador, pelo mesmo proxy, com outro forjado: não herda o balde do primeiro.
    $this->withServerVariables($proxy)->withHeaders(['X-Forwarded-For' => '1.1.1.1, 198.51.100.9'])
        ->get('/teste/ip-do-cliente')->assertOk()->assertSee('198.51.100.9', false);

    // Trocar o forjado a cada pedido do mesmo cliente não escapa do limite de 2 por minuto.
    $this->withServerVariables($proxy)->withHeaders(['X-Forwarded-For' => '9.9.9.9, 203.0.113.7'])->get('/teste/ip-do-cliente')->assertOk();
    $this->withServerVariables($proxy)->withHeaders(['X-Forwarded-For' => '8.8.8.8, 203.0.113.7'])->get('/teste/ip-do-cliente')->assertStatus(429);

    // Cabeçalho de host forjado não muda o host, e o HSTS sai quando o proxy diz que a conexão é HTTPS.
    $this->withServerVariables($proxy)->withHeaders(['X-Forwarded-Host' => 'evil.example'])
        ->get('/teste/host')->assertOk()->assertDontSee('evil.example', false);
    $this->withServerVariables($proxy)->withHeaders(['X-Forwarded-Proto' => 'https'])
        ->get('/saude')->assertHeader('Strict-Transport-Security');
});

// O mapa em docs/seguranca.md
it('docs/seguranca.md cobre as 8 linhas da tabela de estrutura.md e cada teste citado existe', function () {
    $estrutura = file_get_contents(base_path('docs/estrutura.md'));
    preg_match('/## Segurança\n(.*?)\n## /s', $estrutura, $secao);
    preg_match_all('/^\| (?!Risco|---)(.+?) \| /m', $secao[1], $riscos);
    expect($riscos[1])->toHaveCount(8);

    $doc = file_get_contents(base_path('docs/seguranca.md'));
    foreach ($riscos[1] as $risco) {
        expect(str_contains($doc, $risco))->toBeTrue("docs/seguranca.md não cita a linha \"{$risco}\"");
        $linha = collect(explode("\n", $doc))->first(fn ($l) => str_starts_with($l, "| {$risco} |"));
        expect($linha)->not->toBeNull("docs/seguranca.md não tem a linha de \"{$risco}\" na tabela do mapa");
        preg_match_all('/`(tests\/[^`]+\.php)` › «([^»]+)»/u', (string) $linha, $citas, PREG_SET_ORDER);
        expect(count($citas))->toBeGreaterThanOrEqual(1, "a linha \"{$risco}\" não aponta nenhum teste");
    }

    preg_match_all('/`(tests\/[^`]+\.php)` › «([^»]+)»/u', $doc, $todas, PREG_SET_ORDER);
    expect(count($todas))->toBeGreaterThanOrEqual(20);
    foreach ($todas as [, $arquivo, $titulo]) {
        $caminho = base_path($arquivo);
        expect(is_file($caminho))->toBeTrue("o arquivo {$arquivo} citado em docs/seguranca.md não existe");
        $fonte = file_get_contents($caminho);
        expect(str_contains($fonte, "'{$titulo}'") || str_contains($fonte, "'".str_replace("'", "\\'", $titulo)."'") || str_contains($fonte, "\"{$titulo}\""))
            ->toBeTrue("{$arquivo} não tem o teste \"{$titulo}\" citado em docs/seguranca.md");
    }
});

// As treze proteções novas do escritório (v2): docs/v2/arquitetura.md (E1 a E13) e docs/seguranca.md dizem a mesma coisa.
it('as linhas E1 a E13 de docs/v2/arquitetura.md têm teste que existe, e docs/seguranca.md cita o mesmo teste', function () {
    $arquitetura = file_get_contents(base_path('docs/v2/arquitetura.md'));
    preg_match('/## Segurança\n(.*?)\n## /s', $arquitetura, $secao);
    preg_match_all('/^\| (E\d+) \| (.+)$/m', $secao[1] ?? '', $linhas, PREG_SET_ORDER);

    expect(array_column($linhas, 1))->toBe(array_map(fn ($n) => "E{$n}", range(1, 13)));

    $seguranca = file_get_contents(base_path('docs/seguranca.md'));
    preg_match_all('/`(?:tests|resources)\/[^`]+`\s*›\s*«[^»]+»/u', $seguranca, $citadasNaDoc);
    $citadas = array_map(fn ($c) => preg_replace('/\s+/', ' ', $c), $citadasNaDoc[0]);

    foreach ($linhas as [, $id, $resto]) {
        $colunas = array_map('trim', explode(' | ', rtrim($resto, ' |')));
        expect($colunas)->toHaveCount(3, "{$id}: a linha precisa de risco, proteção e teste");
        expect($colunas[0])->not->toBe('')->and($colunas[1])->not->toBe('');

        preg_match_all('/`((?:tests|resources)\/[^`]+\.(?:php|tsx?))`\s*›\s*«([^»]+)»/u', $colunas[2], $testes, PREG_SET_ORDER);
        expect(count($testes))->toBeGreaterThanOrEqual(1, "{$id} não aponta nenhum teste");

        foreach ($testes as [$citacao, $arquivo, $titulo]) {
            expect(is_file(base_path($arquivo)))->toBeTrue("{$id}: o arquivo {$arquivo} não existe");
            $fonte = file_get_contents(base_path($arquivo));
            $achou = str_contains($fonte, "'{$titulo}'") || str_contains($fonte, "'".str_replace("'", "\\'", $titulo)."'")
                || str_contains($fonte, "\"{$titulo}\"") || str_contains($fonte, "`{$titulo}`");
            expect($achou)->toBeTrue("{$id}: {$arquivo} não tem o teste \"{$titulo}\"");
            expect(in_array(preg_replace('/\s+/', ' ', $citacao), $citadas, true))
                ->toBeTrue("{$id}: docs/seguranca.md não cita {$arquivo} › «{$titulo}»");
        }
    }
});
