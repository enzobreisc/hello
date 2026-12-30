<?php

require_once __DIR__.'/Ajudas.php';

use App\Contas\Jogador;
use App\Jornada\Http\CabecalhosDeSeguranca;
use App\Jornada\Http\CspRelatorioController;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

/**
 * Relatório de violações da CSP: o navegador manda sozinho, de qualquer lugar. A rota conta em cache, recusa corpo
 * grande e JSON quebrado, tem limite por IP e não guarda nada do que o relatório traz além do nome da diretiva.
 */
const CSP_URL = '/csp-relatorio';

function cspEnviar(mixed $corpo, string $tipo = 'application/csp-report', array $extra = [])
{
    $texto = is_string($corpo) ? $corpo : json_encode($corpo);

    return test()->call('POST', CSP_URL, [], [], [], [
        'CONTENT_TYPE' => $tipo,
        'HTTP_ACCEPT' => 'application/json',
        ...$extra,
    ], $texto);
}

beforeEach(function () {
    Cache::flush();
});

it('a CSP aponta para a rota de relatório e a rota existe', function () {
    $resposta = $this->get('/');
    $csp = (string) $resposta->headers->get('Content-Security-Policy');

    expect($csp)->toContain('report-uri '.CabecalhosDeSeguranca::ROTA_DE_RELATORIO)->toContain('report-to csp-endpoint');
    expect($resposta->headers->get('Reporting-Endpoints'))->toBe('csp-endpoint="'.CabecalhosDeSeguranca::ROTA_DE_RELATORIO.'"');
    expect(CabecalhosDeSeguranca::ROTA_DE_RELATORIO)->toBe(CSP_URL);
});

it('relatório válido é contado (report-uri e report-to), por dia e por diretiva', function () {
    cspEnviar(['csp-report' => ['document-uri' => 'https://hello.test/fase/1', 'violated-directive' => "script-src-elem 'self'", 'blocked-uri' => 'https://mal.example/x.js']])->assertNoContent();
    cspEnviar([
        ['type' => 'csp-violation', 'body' => ['effectiveDirective' => 'img-src', 'blockedURL' => 'https://mal.example/i.png']],
        ['type' => 'csp-violation', 'body' => ['effectiveDirective' => 'img-src']],
        ['type' => 'network-error', 'body' => ['effectiveDirective' => 'script-src']],
    ], 'application/reports+json')->assertNoContent();

    expect(CspRelatorioController::contagem())->toBe(3)
        ->and(CspRelatorioController::contagem('script-src-elem'))->toBe(1)
        ->and(CspRelatorioController::contagem('img-src'))->toBe(2)
        ->and(CspRelatorioController::contagem('script-src'))->toBe(0);
});

it('a diretiva que não parece diretiva conta como "outra": nada do relatório vira chave de cache', function () {
    cspEnviar(['csp-report' => ['violated-directive' => "<script>alert(1)</script>; x' OR 1=1"]])->assertNoContent();
    cspEnviar(['csp-report' => ['violated-directive' => str_repeat('a', 500)]])->assertNoContent();
    cspEnviar(['csp-report' => ['violated-directive' => ['array' => 1]]])->assertNoContent();
    cspEnviar(['csp-report' => 'texto'])->assertNoContent();

    expect(CspRelatorioController::contagem('outra'))->toBe(3)->and(CspRelatorioController::contagem())->toBe(3);
});

it('não grava o endereço, o código nem o agente do relatório: nem em log, nem em banco', function () {
    Log::spy();
    $antes = Jogador::count();

    cspEnviar(['csp-report' => ['document-uri' => 'https://hello.test/perfil?token=segredo123', 'violated-directive' => 'img-src', 'script-sample' => 'senha=hunter2']])->assertNoContent();

    Log::shouldNotHaveReceived('warning');
    Log::shouldNotHaveReceived('info');
    expect(Jogador::count())->toBe($antes);
    $guardado = json_encode(array_map(fn ($k) => Cache::get($k), ['csp:violacoes:'.now()->format('Y-m-d'), 'csp:violacoes:'.now()->format('Y-m-d').':img-src']));
    expect($guardado)->not->toContain('segredo123')->not->toContain('hunter2');
});

it('corpo gigante é recusado (413), pelo cabeçalho ou pelo que foi lido', function () {
    $gigante = json_encode(['csp-report' => ['violated-directive' => 'img-src', 'lixo' => str_repeat('x', CspRelatorioController::CORPO_MAXIMO)]]);

    cspEnviar($gigante)->assertStatus(413);
    // Mentindo no Content-Length: o que vale é o corpo lido.
    cspEnviar($gigante, extra: ['HTTP_CONTENT_LENGTH' => '10'])->assertStatus(413);

    expect(CspRelatorioController::contagem())->toBe(0);
});

it('JSON quebrado é recusado (400) e nada é contado', function (string $corpo) {
    cspEnviar($corpo)->assertStatus(400);

    expect(CspRelatorioController::contagem())->toBe(0);
})->with([
    'chave aberta' => ['{"csp-report": {'],
    'texto solto' => ['isto não é json'],
    'vazio' => [''],
    'só um número' => ['42'],
    'aninhado demais' => [str_repeat('[', 50).str_repeat(']', 50)],
]);

it('tipo de conteúdo estranho é recusado (415)', function () {
    cspEnviar(['csp-report' => ['violated-directive' => 'img-src']], 'text/html')->assertStatus(415);
    cspEnviar(['csp-report' => ['violated-directive' => 'img-src']], 'application/x-www-form-urlencoded')->assertStatus(415);

    expect(CspRelatorioController::contagem())->toBe(0);
});

it('limite por IP: o pedido depois do teto dá 429 e outro IP não é barrado', function () {
    $teto = 20;
    $corpo = ['csp-report' => ['violated-directive' => 'img-src']];

    for ($i = 0; $i < $teto; $i++) {
        cspEnviar($corpo, extra: ['REMOTE_ADDR' => '203.0.113.7'])->assertNoContent();
    }
    cspEnviar($corpo, extra: ['REMOTE_ADDR' => '203.0.113.7'])->assertStatus(429);
    cspEnviar($corpo, extra: ['REMOTE_ADDR' => '203.0.113.8'])->assertNoContent();

    // Os 429 não contam.
    expect(CspRelatorioController::contagem('img-src'))->toBe($teto + 1);
});

it('a rota não pede token de CSRF, não cria sessão nem cookie, e leva os cabeçalhos de segurança', function () {
    segLigarCsrf();

    $r = cspEnviar(['csp-report' => ['violated-directive' => 'img-src']])->assertNoContent();

    expect(segCookies($r))->toBe([]);
    $r->assertHeader('X-Content-Type-Options', 'nosniff')->assertHeader('Cross-Origin-Resource-Policy', 'same-origin');
    expect(CspRelatorioController::contagem('img-src'))->toBe(1);
});

it('só aceita POST', function () {
    $this->get(CSP_URL)->assertStatus(405);
    $this->put(CSP_URL)->assertStatus(405);
});
