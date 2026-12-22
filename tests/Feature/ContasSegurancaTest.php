<?php

use App\Contas\Entrada;
use App\Contas\Jogador;
use App\Correcao\Tentativa;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Routing\Middleware\ThrottleRequests;

/**
 * Os ataques da tabela de segurança que tocam em contas: força bruta, fixação de sessão, enumeração
 * de contas e CSRF. Ficam na suíte para sempre.
 */
function criarConta(string $email = 'ana@exemplo.com.br', string $senha = 'segredo-forte'): Jogador
{
    return Jogador::create(['nome' => 'Ana', 'email' => $email, 'password' => $senha]);
}

/** @return array{email: string, password: string} */
function credenciais(string $email = 'ana@exemplo.com.br', string $senha = 'segredo-forte'): array
{
    return ['email' => $email, 'password' => $senha];
}

/** A mensagem de erro do campo e-mail da última resposta (os erros vão para a sessão no redirecionamento). */
function erroDeEmail(): ?string
{
    // Depois do redirecionamento a sessão devolve os erros como lista, não como objeto: normaliza pelos dois jeitos.
    $erros = json_decode((string) json_encode(session('errors')), true);

    return is_array($erros) ? ($erros['default']['messages']['email'][0] ?? null) : null;
}

describe('força bruta', function () {
    it('depois de 5 erros o mesmo e-mail e IP ficam bloqueados, até com a senha certa', function () {
        criarConta();

        for ($i = 0; $i < Entrada::LIMITE_POR_EMAIL_E_IP; $i++) {
            $this->post('/entrar', credenciais(senha: "errada-{$i}-errada"))->assertSessionHasErrors(['email' => Entrada::ERRO_GENERICO]);
        }

        $this->post('/entrar', credenciais());
        expect(erroDeEmail())->toContain('Muitas tentativas');
        $this->assertGuest();
    });

    it('o bloqueio vale também para e-mails que não existem', function () {
        for ($i = 0; $i < Entrada::LIMITE_POR_EMAIL_E_IP; $i++) {
            $this->post('/entrar', credenciais('ninguem@exemplo.com.br', "errada-{$i}-errada"));
        }

        $this->post('/entrar', credenciais('ninguem@exemplo.com.br'));
        expect(erroDeEmail())->toContain('Muitas tentativas');
    });

    it('trocar maiúsculas do e-mail não zera a contagem', function () {
        criarConta();

        for ($i = 0; $i < Entrada::LIMITE_POR_EMAIL_E_IP; $i++) {
            $this->post('/entrar', credenciais(['ana@exemplo.com.br', 'ANA@exemplo.com.br', ' Ana@exemplo.com.br'][$i % 3], "errada-{$i}-errada"));
        }

        $this->post('/entrar', credenciais('ANA@EXEMPLO.COM.BR'));
        expect(erroDeEmail())->toContain('Muitas tentativas');
        $this->assertGuest();
    });

    it('quem varre muitos e-mails do mesmo IP também é barrado', function () {
        // O limite por minuto da rota (20) pegaria antes; aqui o que se mede é o limite de erros por IP.
        $this->withoutMiddleware(ThrottleRequests::class);
        for ($i = 0; $i < Entrada::LIMITE_POR_IP; $i++) {
            $this->post('/entrar', credenciais("pessoa{$i}@exemplo.com.br", 'qualquer-senha-aqui'));
        }
        $dona = criarConta();

        $this->post('/entrar', credenciais());

        expect(erroDeEmail())->toContain('Muitas tentativas');
        $this->assertGuest();
        expect($dona->exists)->toBeTrue();
    });

    it('o limite é por IP: outro IP não herda o bloqueio', function () {
        criarConta();
        for ($i = 0; $i < Entrada::LIMITE_POR_EMAIL_E_IP; $i++) {
            $this->post('/entrar', credenciais(senha: "errada-{$i}-errada"));
        }

        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.9'])->post('/entrar', credenciais())->assertRedirect('/');

        $this->assertAuthenticated();
    });

    it('um acerto zera a contagem de erros daquele e-mail e IP', function () {
        criarConta();
        for ($i = 0; $i < Entrada::LIMITE_POR_EMAIL_E_IP - 1; $i++) {
            $this->post('/entrar', credenciais(senha: "errada-{$i}-errada"));
        }
        $this->post('/entrar', credenciais())->assertRedirect('/');
        $this->post('/sair');

        for ($i = 0; $i < Entrada::LIMITE_POR_EMAIL_E_IP - 1; $i++) {
            $this->post('/entrar', credenciais(senha: "outra-{$i}-errada"));
        }
        $this->post('/entrar', credenciais())->assertRedirect('/');
    });

    it('a rota também tem um limite por minuto', function () {
        for ($i = 0; $i < 20; $i++) {
            $this->post('/entrar', []);
        }

        $this->post('/entrar', [])->assertStatus(429);
    });

    it('criar contas em sequência também é limitado', function () {
        for ($i = 0; $i < 10; $i++) {
            $this->post('/conta', []);
        }

        $this->post('/conta', [])->assertStatus(429);
    });
});

describe('enumeração de contas', function () {
    it('e-mail desconhecido e senha errada dão exatamente a mesma resposta', function () {
        criarConta();

        $conhecido = $this->post('/entrar', credenciais(senha: 'senha-errada-aqui'));
        $mensagemConhecido = erroDeEmail();
        $desconhecido = $this->post('/entrar', credenciais('ninguem@exemplo.com.br', 'senha-errada-aqui'));
        $mensagemDesconhecido = erroDeEmail();

        expect($conhecido->getStatusCode())->toBe($desconhecido->getStatusCode())
            ->and($conhecido->headers->get('Location'))->toBe($desconhecido->headers->get('Location'))
            ->and($mensagemConhecido)->toBe($mensagemDesconhecido)
            ->and($mensagemConhecido)->toBe('E-mail ou senha incorretos.');
        $conhecido->assertSessionHasErrors('email');
    });

    it('um visitante, que não tem e-mail, nunca é achado por e-mail vazio', function () {
        $this->post('/visitante');
        $this->post('/sair', ['apagar' => true]);
        Jogador::create();

        $this->post('/entrar', credenciais('', ''))->assertSessionHasErrors(['email', 'password']);
        $this->assertGuest();
    });

    it('conta sem senha (visitante) não entra com senha qualquer', function () {
        Jogador::create();

        $this->post('/entrar', credenciais('', 'qualquer-senha'))->assertSessionHasErrors('email');
        $this->assertGuest();
    });

    it('a tela de escolha não aparece antes da senha: ela não revela que a conta existe nem o que tem', function () {
        criarConta();
        $this->post('/visitante');

        $this->get('/entrar/escolher')->assertRedirect('/entrar');
        $this->post('/entrar', credenciais(senha: 'senha-errada-aqui'));
        $this->get('/entrar/escolher')->assertRedirect('/entrar');
    });

    it('as props das páginas de conta nunca trazem a senha nem dados de outra conta', function () {
        criarConta();

        $resposta = $this->get('/entrar')->assertOk();

        expect($resposta->getContent())->not->toContain('ana@exemplo.com.br')->not->toContain('segredo');
    });

    it('um e-mail já usado no cadastro recebe uma mensagem neutra, igual para qualquer caso', function () {
        criarConta();

        $this->post('/conta', ['nome' => 'Bia', 'email' => 'ana@exemplo.com.br', 'password' => 'outra-senha-forte', 'password_confirmation' => 'outra-senha-forte'])
            ->assertSessionHasErrors(['email' => 'Não foi possível criar a conta com este e-mail. Se você já tem conta, entre.']);
    });
});

describe('fixação de sessão', function () {
    it('o identificador da sessão muda ao entrar', function () {
        criarConta();
        $this->get('/entrar');
        $antes = session()->getId();

        $this->post('/entrar', credenciais())->assertRedirect('/');

        expect(session()->getId())->not->toBe($antes);
        $this->assertAuthenticated();
    });

    it('o identificador da sessão muda ao criar conta', function () {
        $this->post('/visitante');
        $antes = session()->getId();

        $this->post('/conta', ['nome' => 'Ana', 'email' => 'ana@exemplo.com.br', 'password' => 'segredo-forte', 'password_confirmation' => 'segredo-forte']);

        expect(session()->getId())->not->toBe($antes);
    });

    it('o identificador da sessão muda ao conferir a senha e ao decidir a escolha', function () {
        $dona = criarConta();
        $this->post('/visitante');
        $visitante = Jogador::whereNull('email')->firstOrFail();
        $tentativa = Tentativa::create(['jogador_id' => $visitante->id, 'tarefa' => 'asm-1', 'chave' => 'k1', 'codigo' => 'x']);
        expect($tentativa->exists)->toBeTrue();
        $antes = session()->getId();

        $this->post('/entrar', credenciais())->assertRedirect('/entrar/escolher');
        $meio = session()->getId();
        $this->post('/entrar/escolher', ['manter' => 'conta'])->assertRedirect('/');

        expect($meio)->not->toBe($antes)
            ->and(session()->getId())->not->toBe($meio);
        $this->assertAuthenticatedAs($dona);
    });

    it('o identificador da sessão muda ao sair', function () {
        criarConta();
        $this->post('/entrar', credenciais());
        $antes = session()->getId();

        $this->post('/sair');

        expect(session()->getId())->not->toBe($antes);
    });

    it('uma sessão plantada pelo atacante não ganha a conta depois do login', function () {
        criarConta();
        $this->withSession(['plantado' => 'do-atacante']);
        $this->get('/entrar');
        $plantada = session()->getId();

        $this->post('/entrar', credenciais());

        expect(session()->getId())->not->toBe($plantada);
    });
});

describe('CSRF', function () {
    // O Laravel pula a verificação quando roda em testes. Aqui ela é ligada de verdade.
    beforeEach(function () {
        $this->app->bind(PreventRequestForgery::class, fn ($app) => new class($app, $app->make('encrypter')) extends PreventRequestForgery
        {
            protected function runningUnitTests()
            {
                return false;
            }
        });
    });

    it('recusa criar conta, entrar e sair sem o token (419)', function () {
        criarConta();

        $this->post('/conta', ['nome' => 'Bia', 'email' => 'bia@exemplo.com.br', 'password' => 'segredo-forte', 'password_confirmation' => 'segredo-forte'])->assertStatus(419);
        $this->post('/entrar', credenciais())->assertStatus(419);
        $this->post('/entrar/escolher', ['manter' => 'conta'])->assertStatus(419);
        $this->post('/sair', ['apagar' => true])->assertStatus(419);

        $this->assertGuest();
        expect(Jogador::count())->toBe(1);
    });

    it('com o token certo o mesmo pedido passa (o teste de cima prova algo)', function () {
        criarConta();
        $this->get('/entrar');

        $this->post('/entrar', [...credenciais(), '_token' => csrf_token()])->assertRedirect('/');
    });
});
