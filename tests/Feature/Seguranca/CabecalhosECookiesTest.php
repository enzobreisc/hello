<?php

require_once __DIR__.'/Ajudas.php';

use App\Contas\Jogador;
use Illuminate\Support\Facades\Route;

/**
 * Cabeçalhos de segurança e cookies. Se o middleware sair das rotas, ou o cookie perder HttpOnly/SameSite, falha.
 */
function cabecalhoObrigatorios($resposta): void
{
    $resposta->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('X-Frame-Options', 'DENY')
        ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
        ->assertHeader('Cross-Origin-Opener-Policy', 'same-origin');

    expect($resposta->headers->get('Permissions-Policy'))->toContain('camera=()')->toContain('microphone=()')->toContain('geolocation=()')
        // FLoC não existe mais: o Chrome avisa no console de toda página quando o recurso aparece.
        ->not->toContain('interest-cohort');

    $csp = (string) $resposta->headers->get('Content-Security-Policy');
    expect($csp)->toContain("default-src 'self'")
        ->toContain("object-src 'none'")
        ->toContain("base-uri 'self'")
        ->toContain("form-action 'self'")
        ->toContain("frame-ancestors 'none'");

    // Script só do próprio site e com nonce: nunca 'unsafe-inline' nem 'unsafe-eval' em script-src.
    preg_match('/script-src ([^;]*)/', $csp, $script);
    expect($script[1] ?? '')->toContain("'self'")->toContain("'nonce-")->not->toContain('unsafe-inline')->not->toContain('unsafe-eval')->not->toContain('*')->not->toContain('http');
}

it('toda página do jogo leva os cabeçalhos de segurança', function (string $url) {
    cabecalhoObrigatorios($this->get($url));
})->with(['/', '/abertura', '/fase/1', '/fase/4', '/fase/6', '/viagem/1', '/final', '/modo', '/ranking', '/entrar', '/conta/criar', '/perfil', '/status', '/spec']);

it('respostas de erro e de JSON também levam', function () {
    cabecalhoObrigatorios($this->get('/nada-aqui'));
    cabecalhoObrigatorios($this->get('/fase/99'));
    cabecalhoObrigatorios($this->postJson('/tarefas/asm-1/tentativas', []));
    cabecalhoObrigatorios($this->post('/sair'));
    cabecalhoObrigatorios($this->putJson('/perfil', []));

    config(['app.debug' => false]);
    Route::get('/quebra-de-cabecalho', fn () => throw new RuntimeException('x'));
    cabecalhoObrigatorios($this->get('/quebra-de-cabecalho'));
});

it('o /saude, que não cria sessão, também leva', function () {
    $r = $this->get('/saude')->assertNoContent();
    cabecalhoObrigatorios($r);
    expect(segCookies($r))->toBe([]);
});

it('cada resposta tem um nonce novo', function () {
    $um = $this->get('/')->headers->get('Content-Security-Policy');
    $dois = $this->get('/')->headers->get('Content-Security-Policy');

    preg_match("/'nonce-([^']+)'/", (string) $um, $a);
    preg_match("/'nonce-([^']+)'/", (string) $dois, $b);
    expect($a[1])->not->toBe($b[1])->and(strlen($a[1]))->toBeGreaterThanOrEqual(16);
});

it('HSTS só sai em HTTPS', function () {
    $this->get('/')->assertHeaderMissing('Strict-Transport-Security');

    $this->get('https://localhost/')->assertHeader('Strict-Transport-Security');
    expect($this->get('https://localhost/')->headers->get('Strict-Transport-Security'))->toContain('max-age=31536000');
});

it('em desenvolvimento o servidor do Vite entra na CSP; fora dele, nenhum endereço de fora', function () {
    $arquivo = public_path('hot');
    $antes = is_file($arquivo) ? file_get_contents($arquivo) : null;

    try {
        file_put_contents($arquivo, 'http://[::1]:5173');
        $dev = (string) $this->get('/')->headers->get('Content-Security-Policy');
        expect($dev)->toContain('http://[::1]:5173')->toContain('ws://[::1]:5173');

        unlink($arquivo);
        $prod = (string) $this->get('/')->headers->get('Content-Security-Policy');
        expect($prod)->not->toContain('5173')->not->toContain('ws:');
    } finally {
        $antes === null ? @unlink($arquivo) : file_put_contents($arquivo, $antes);
    }
});

it('a CSP não aceita endereço estranho vindo do arquivo hot', function () {
    $arquivo = public_path('hot');
    $antes = is_file($arquivo) ? file_get_contents($arquivo) : null;

    try {
        file_put_contents($arquivo, 'javascript:alert(1); script-src *');
        expect((string) $this->get('/')->headers->get('Content-Security-Policy'))->not->toContain('alert')->not->toContain('script-src *');
    } finally {
        $antes === null ? @unlink($arquivo) : file_put_contents($arquivo, $antes);
    }
});

describe('cookies', function () {
    it('o cookie de sessão é HttpOnly e SameSite=Lax', function () {
        $cookies = segCookies($this->post('/visitante'));
        $sessao = $cookies[config('session.cookie')] ?? null;

        expect($sessao)->not->toBeNull()
            ->and($sessao->isHttpOnly())->toBeTrue()
            ->and(strtolower((string) $sessao->getSameSite()))->toBe('lax')
            ->and($sessao->getPath())->toBe('/');
    });

    it('o cookie de "continuar conectado" também é HttpOnly e SameSite', function () {
        $cookies = segCookies($this->post('/visitante'));
        $lembrar = collect($cookies)->first(fn ($c, $nome) => str_starts_with($nome, 'remember_'));

        expect($lembrar)->not->toBeNull()->and($lembrar->isHttpOnly())->toBeTrue()->and(strtolower((string) $lembrar->getSameSite()))->toBe('lax');
    });

    it('o XSRF-TOKEN só é legível pelo navegador porque o front precisa dele, mas é SameSite', function () {
        $xsrf = segCookies($this->get('/'))['XSRF-TOKEN'] ?? null;

        expect($xsrf)->not->toBeNull()->and($xsrf->isHttpOnly())->toBeFalse()->and(strtolower((string) $xsrf->getSameSite()))->toBe('lax');
    });

    it('o conteúdo dos cookies vai criptografado (não aparece o id do jogador nem o token)', function () {
        $r = $this->post('/visitante');
        $jogador = Jogador::first();

        foreach (segCookies($r) as $cookie) {
            expect($cookie->getValue())->not->toContain('"'.$jogador->id.'"')->not->toContain('Jogador');
        }
        expect(segCookies($r)[config('session.cookie')]->getValue())->toStartWith('eyJ');
    });

    it('com SESSION_SECURE_COOKIE ligado os cookies saem com Secure (é o que a produção precisa configurar)', function () {
        config(['session.secure' => true]);

        $cookies = segCookies($this->get('https://localhost/'));

        expect($cookies[config('session.cookie')]->isSecure())->toBeTrue();
        expect($cookies['XSRF-TOKEN']->isSecure())->toBeTrue();
    });

    it('os padrões do projeto para a sessão são seguros', function () {
        expect(config('session.http_only'))->toBeTrue()->and(config('session.same_site'))->toBe('lax')->and(config('session.encrypt'))->not->toBeNull();
    });
});

// ---- E10: Cross-Origin-Resource-Policy e Cache-Control: no-store nas rotas de sessão ----

it('toda resposta leva Cross-Origin-Resource-Policy: same-origin, inclusive erro e JSON', function () {
    foreach (['/', '/ranking', '/nada-aqui', '/saude', '/status'] as $url) {
        $this->get($url)->assertHeader('Cross-Origin-Resource-Policy', 'same-origin');
    }
    $this->postJson('/tarefas/asm-1/tentativas', [])->assertHeader('Cross-Origin-Resource-Policy', 'same-origin');
    $this->post('/csp-relatorio', [], ['CONTENT_TYPE' => 'application/csp-report'])->assertHeader('Cross-Origin-Resource-Policy', 'same-origin');
});

it('rotas de sessão (as que definem o cookie de sessão) saem com Cache-Control: no-store', function (string $metodo, string $url) {
    $r = $this->call($metodo, $url);
    $controle = (string) $r->headers->get('Cache-Control');

    expect(array_map(fn ($c) => $c->getName(), $r->headers->getCookies()))->toContain(config('session.cookie'));
    expect($controle)->toContain('no-store')->toContain('private');
})->with([
    ['GET', '/'],
    ['GET', '/fase/1'],
    ['GET', '/entrar'],
    ['GET', '/perfil'],
    ['POST', '/visitante'],
    ['POST', '/sair'],
]);

it('com o jogador logado, página e JSON do jogo também saem com no-store', function () {
    segComo(segJogador());

    $this->get('/fase/1')->assertHeader('Cache-Control', 'no-store, private');
    $this->get('/perfil')->assertHeader('Cache-Control', 'no-store, private');
    $this->postJson('/tarefas/asm-1/pistas')->assertHeader('Cache-Control', 'no-store, private');
});

it('o /saude e o relatório da CSP, que não têm sessão, mantêm o próprio Cache-Control', function () {
    expect((string) $this->get('/saude')->headers->get('Cache-Control'))->toContain('no-store');
    expect($this->post('/csp-relatorio', [], ['CONTENT_TYPE' => 'application/csp-report'])->headers->get('Cache-Control'))->not->toContain('no-store');
});
