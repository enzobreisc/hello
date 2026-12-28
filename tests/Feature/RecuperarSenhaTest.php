<?php

use App\Contas\EmailDeRecuperacao;
use App\Contas\Http\SenhaController;
use App\Contas\Jogador;
use App\Contas\RecuperacaoDeSenha;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;

beforeEach(fn () => Mail::fake());

function contaParaRecuperar(string $email = 'bia@exemplo.com', string $senha = 'senha-antiga-1'): Jogador
{
    return Jogador::create(['nome' => 'Bia', 'email' => $email, 'password' => $senha]);
}

/** O link que foi no e-mail (o único lugar onde o token aparece em claro). */
function linkEnviado(): string
{
    $link = null;
    Mail::assertSent(EmailDeRecuperacao::class, function (EmailDeRecuperacao $m) use (&$link) {
        $link = $m->link;

        return true;
    });

    return (string) $link;
}

function tokenDoLink(string $link): string
{
    return (string) preg_replace('#^.*/senha/nova/#', '', $link);
}

describe('esqueci a senha', function () {
    it('as telas existem e falam português', function () {
        $this->get('/senha/esqueci')->assertOk()->assertInertia(fn ($p) => $p->component('conta/EsqueciASenha'));
    });

    it('a resposta é idêntica com e sem conta, e o e-mail só sai para a conta', function () {
        contaParaRecuperar();

        $com = $this->post('/senha/esqueci', ['email' => 'Bia@Exemplo.com ']);
        $sem = $this->post('/senha/esqueci', ['email' => 'ninguem@exemplo.com']);

        expect($com->getStatusCode())->toBe($sem->getStatusCode())
            ->and($com->headers->get('Location'))->toBe($sem->headers->get('Location'));
        $com->assertSessionHas('aviso', SenhaController::AVISO_DO_PEDIDO);
        $sem->assertSessionHas('aviso', SenhaController::AVISO_DO_PEDIDO);
        Mail::assertSent(EmailDeRecuperacao::class, 1);
        Mail::assertSent(EmailDeRecuperacao::class, fn (EmailDeRecuperacao $m) => $m->hasTo('bia@exemplo.com'));
    });

    it('visitante (sem e-mail nem senha) nunca recebe nada', function () {
        Jogador::create();
        $this->post('/senha/esqueci', ['email' => ''])->assertSessionHasErrors('email');
        Mail::assertNothingSent();
    });

    it('o banco guarda só o hash do token, nunca o token', function () {
        contaParaRecuperar();
        $this->post('/senha/esqueci', ['email' => 'bia@exemplo.com']);
        $token = tokenDoLink(linkEnviado());

        $linha = DB::table('recuperacoes_de_senha')->first();
        expect(strlen($token))->toBe(64)
            ->and($linha->token_hash)->toBe(hash('sha256', $token))
            ->and(json_encode(DB::table('recuperacoes_de_senha')->get()))->not->toContain($token);
    });

    it('troca a senha com o link, uma vez só, e derruba as sessões abertas', function () {
        $conta = contaParaRecuperar();
        $conta->forceFill(['remember_token' => 'antigo'])->save();
        DB::table('sessions')->insert(['id' => 'sessao-velha', 'user_id' => $conta->id, 'payload' => '', 'last_activity' => time()]);
        $this->post('/senha/esqueci', ['email' => 'bia@exemplo.com']);
        $token = tokenDoLink(linkEnviado());

        $this->get("/senha/nova/{$token}")->assertOk()->assertInertia(fn ($p) => $p->component('conta/NovaSenha')->where('valido', true));
        $this->post('/senha/nova', ['token' => $token, 'password' => 'senha-nova-123', 'password_confirmation' => 'senha-nova-123'])
            ->assertRedirect('/entrar')->assertSessionHas('aviso');

        $conta->refresh();
        expect(Hash::check('senha-nova-123', (string) $conta->password))->toBeTrue()
            ->and($conta->remember_token)->not->toBe('antigo')
            ->and(DB::table('sessions')->where('user_id', $conta->id)->count())->toBe(0)
            ->and(DB::table('recuperacoes_de_senha')->count())->toBe(0);

        // Segunda vez com o mesmo link: recusado, e a senha não muda.
        $this->get("/senha/nova/{$token}")->assertInertia(fn ($p) => $p->where('valido', false));
        $this->post('/senha/nova', ['token' => $token, 'password' => 'outra-senha-99', 'password_confirmation' => 'outra-senha-99'])->assertSessionHasErrors('token');
        expect(Hash::check('senha-nova-123', (string) $conta->fresh()->password))->toBeTrue();

        // E entrar com a nova funciona.
        $this->post('/entrar', ['email' => 'bia@exemplo.com', 'password' => 'senha-nova-123'])->assertRedirect('/');
    });

    it('o link vence em 30 minutos', function () {
        contaParaRecuperar();
        $this->post('/senha/esqueci', ['email' => 'bia@exemplo.com']);
        $token = tokenDoLink(linkEnviado());

        $this->travel(RecuperacaoDeSenha::VALIDADE_EM_MINUTOS + 1)->minutes();
        $this->post('/senha/nova', ['token' => $token, 'password' => 'senha-nova-123', 'password_confirmation' => 'senha-nova-123'])->assertSessionHasErrors('token');
        expect(Hash::check('senha-antiga-1', (string) Jogador::first()->password))->toBeTrue();
    });

    it('um pedido novo invalida o link anterior', function () {
        contaParaRecuperar();
        $this->post('/senha/esqueci', ['email' => 'bia@exemplo.com']);
        $primeiro = tokenDoLink(linkEnviado());
        $this->post('/senha/esqueci', ['email' => 'bia@exemplo.com']);

        expect(app(RecuperacaoDeSenha::class)->valido($primeiro))->toBeFalse()
            ->and(DB::table('recuperacoes_de_senha')->count())->toBe(1);
    });

    it('token inventado, curto ou com outro formato não serve', function (string $token) {
        contaParaRecuperar();
        $this->post('/senha/nova', ['token' => $token, 'password' => 'senha-nova-123', 'password_confirmation' => 'senha-nova-123'])->assertSessionHasErrors('token');
    })->with([str_repeat('a', 64), 'abc', str_repeat('Z', 99)]);

    it('senha nova segue as mesmas regras de criar conta', function () {
        contaParaRecuperar();
        $this->post('/senha/esqueci', ['email' => 'bia@exemplo.com']);
        $token = tokenDoLink(linkEnviado());

        $this->post('/senha/nova', ['token' => $token, 'password' => 'curta', 'password_confirmation' => 'curta'])->assertSessionHasErrors('password');
        $this->post('/senha/nova', ['token' => $token, 'password' => 'senha-nova-123', 'password_confirmation' => 'outra'])->assertSessionHasErrors('password_confirmation');
        expect(app(RecuperacaoDeSenha::class)->valido($token))->toBeTrue(); // erro de digitação não gasta o link
    });

    it('limite por e-mail: depois de 3 pedidos na hora, a resposta é a mesma e nada mais sai', function () {
        contaParaRecuperar();
        foreach (range(1, 5) as $i) {
            $this->withServerVariables(['REMOTE_ADDR' => "10.0.0.{$i}"])
                ->post('/senha/esqueci', ['email' => 'bia@exemplo.com'])
                ->assertRedirect('/senha/esqueci')->assertSessionHas('aviso', SenhaController::AVISO_DO_PEDIDO);
        }
        Mail::assertSent(EmailDeRecuperacao::class, SenhaController::LIMITE_POR_EMAIL);
    });

    it('limite por IP: o 6º pedido em 15 minutos é recusado com erro no campo, exista ou não a conta', function () {
        contaParaRecuperar('mais-uma@exemplo.com');
        foreach (range(1, SenhaController::LIMITE_POR_IP) as $i) {
            $this->post('/senha/esqueci', ['email' => "pessoa{$i}@exemplo.com"])->assertRedirect('/senha/esqueci');
        }
        $this->from('/senha/esqueci')->post('/senha/esqueci', ['email' => 'mais-uma@exemplo.com'])
            ->assertRedirect('/senha/esqueci')->assertSessionHasErrors('email');
        Mail::assertNothingSent();
    });

    it('a tela de nova senha nunca devolve e-mail nem dados da conta', function () {
        contaParaRecuperar();
        $this->post('/senha/esqueci', ['email' => 'bia@exemplo.com']);
        $token = tokenDoLink(linkEnviado());

        $props = json_encode($this->get("/senha/nova/{$token}")->viewData('page')['props']);
        expect($props)->not->toContain('bia@exemplo.com')->not->toContain('Bia');
    });

    it('o e-mail é texto em português, com o link e a validade', function () {
        $m = new EmailDeRecuperacao('Bia', 'http://localhost/senha/nova/abc', 30);
        $m->assertSeeInText('Olá, Bia.')->assertSeeInText('http://localhost/senha/nova/abc')->assertSeeInText('30 minutos')->assertSeeInText('vale uma vez só');
    });

    it('produção: o envio por API HTTP (Resend) monta só com variáveis de ambiente', function () {
        // O Render gratuito bloqueia SMTP de saída (25, 465 e 587); a API HTTP sai pela 443.
        config(['mail.default' => 'resend', 'services.resend.key' => 're_chave_de_mentira']);

        expect(get_class(app('mail.manager')->mailer('resend')->getSymfonyTransport()))->toContain('Resend');
    });
});

it('um valor que não é e-mail volta com erro no campo e não conta como pedido', function () {
    Mail::fake();
    contaParaRecuperar();

    $resposta = $this->post('/senha/esqueci', ['email' => 'abc']);

    $resposta->assertSessionHasErrors(['email' => 'Esse e-mail não parece válido.']);
    $resposta->assertSessionMissing('aviso');
    Mail::assertNothingSent();
});

it('e-mail válido continua com a mesma resposta, exista a conta ou não', function () {
    Mail::fake();
    contaParaRecuperar();

    $com = $this->post('/senha/esqueci', ['email' => 'bia@exemplo.com']);
    $sem = $this->post('/senha/esqueci', ['email' => 'quem@exemplo.com']);

    $com->assertSessionHas('aviso', SenhaController::AVISO_DO_PEDIDO)->assertSessionHasNoErrors();
    $sem->assertSessionHas('aviso', SenhaController::AVISO_DO_PEDIDO)->assertSessionHasNoErrors();
});
