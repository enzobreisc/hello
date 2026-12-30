<?php

use App\Contas\Jogador;
use App\Correcao\Tentativa;
use App\Jornada\Dialogos\ProgressoDoRoteiro;
use App\Jornada\Progresso;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/** Um visitante logado, com ou sem progresso. */
function visitanteComProgresso(bool $comProgresso = true): Jogador
{
    test()->post('/visitante');
    $jogador = Jogador::whereNull('email')->firstOrFail();

    if ($comProgresso) {
        darProgresso($jogador, 'asm-1');
    }

    return $jogador;
}

function darProgresso(Jogador $jogador, string $tarefa): void
{
    $tentativa = Tentativa::create([
        'jogador_id' => $jogador->id,
        'tarefa' => $tarefa,
        'chave' => uniqid('k', true),
        'codigo' => 'mov ax, 1',
        'situacao' => 'aprovada',
    ]);
    Progresso::create([
        'jogador_id' => $jogador->id,
        'tarefa' => $tarefa,
        'melhor_tentativa_id' => $tentativa->id,
        'concluida_em' => now(),
    ]);
}

function conta(string $email = 'ana@exemplo.com.br', string $senha = 'segredo-forte', string $nome = 'Ana'): Jogador
{
    return Jogador::create(['nome' => $nome, 'email' => $email, 'password' => $senha]);
}

/** @return array<string, string> */
function dadosDeCadastro(array $sobrescrever = []): array
{
    return [
        'nome' => 'Ana',
        'email' => 'ana@exemplo.com.br',
        'password' => 'segredo-forte',
        'password_confirmation' => 'segredo-forte',
        ...$sobrescrever,
    ];
}

describe('criar conta', function () {
    it('mostra a tela de criar conta', function () {
        $this->get('/conta/criar')->assertInertia(fn ($page) => $page->component('conta/Criar')->where('visitante', false));
    });

    it('o visitante vira conta no mesmo registro, sem perder o progresso', function () {
        $visitante = visitanteComProgresso();

        $this->post('/conta', dadosDeCadastro())->assertRedirect('/');

        expect(Jogador::count())->toBe(1);
        $jogador = Jogador::firstOrFail();
        expect($jogador->id)->toBe($visitante->id)
            ->and($jogador->ehVisitante())->toBeFalse()
            ->and($jogador->nome)->toBe('Ana')
            ->and($jogador->email)->toBe('ana@exemplo.com.br')
            ->and(Hash::check('segredo-forte', (string) $jogador->password))->toBeTrue()
            ->and($jogador->password)->not->toBe('segredo-forte')
            ->and(Tentativa::where('jogador_id', $jogador->id)->count())->toBe(1)
            ->and(Progresso::where('jogador_id', $jogador->id)->count())->toBe(1);
        $this->assertAuthenticatedAs($jogador);
        $this->get('/')->assertInertia(fn ($page) => $page->where('jogador.visitante', false)->where('jogador.nome', 'Ana'));
    });

    it('sem visitante, nasce uma conta nova já logada', function () {
        $this->post('/conta', dadosDeCadastro())->assertRedirect('/');

        expect(Jogador::count())->toBe(1);
        $this->assertAuthenticated();
    });

    it('guarda o e-mail em minúsculas e sem espaços', function () {
        $this->post('/conta', dadosDeCadastro(['email' => '  Ana@Exemplo.COM.br ']));

        expect(Jogador::firstOrFail()->email)->toBe('ana@exemplo.com.br');
    });

    it('não deixa criar duas contas com o mesmo e-mail, nem trocando maiúsculas', function () {
        conta('ana@exemplo.com.br');
        $visitante = visitanteComProgresso();

        $this->post('/conta', dadosDeCadastro(['email' => 'ANA@exemplo.com.br']))->assertSessionHasErrors('email');

        expect(Jogador::count())->toBe(2)
            ->and($visitante->refresh()->ehVisitante())->toBeTrue();
    });

    it('valida os campos', function (array $dados, string $campo) {
        $this->post('/conta', dadosDeCadastro($dados))->assertSessionHasErrors($campo);
        expect(Jogador::count())->toBe(0);
    })->with([
        'nome vazio' => [['nome' => ''], 'nome'],
        'nome enorme' => [['nome' => str_repeat('a', 61)], 'nome'],
        'e-mail inválido' => [['email' => 'sem-arroba'], 'email'],
        'e-mail vazio' => [['email' => ''], 'email'],
        'senha curta' => [['password' => 'curta', 'password_confirmation' => 'curta'], 'password'],
        'senha longa demais' => [['password' => str_repeat('a', 73), 'password_confirmation' => str_repeat('a', 73)], 'password'],
        'senhas diferentes marcam "Repita a senha"' => [['password_confirmation' => 'outra-coisa-aqui'], 'password_confirmation'],
        'repetição vazia' => [['password_confirmation' => ''], 'password_confirmation'],
    ]);

    it('quem já tem conta não cria outra por cima', function () {
        $this->post('/conta', dadosDeCadastro());

        $this->get('/conta/criar')->assertRedirect('/');
        $this->post('/conta', dadosDeCadastro(['email' => 'outra@exemplo.com.br']))->assertSessionHasErrors('email');

        expect(Jogador::firstOrFail()->email)->toBe('ana@exemplo.com.br');
    });
});

describe('entrar', function () {
    it('mostra a tela de entrar', function () {
        $this->get('/entrar')->assertInertia(fn ($page) => $page->component('conta/Entrar'));
    });

    it('entra em outro navegador e recupera o progresso', function () {
        $dona = conta();
        darProgresso($dona, 'asm-1');
        darProgresso($dona, 'asm-2');

        $this->post('/entrar', ['email' => 'ana@exemplo.com.br', 'password' => 'segredo-forte'])->assertRedirect('/');

        $this->assertAuthenticatedAs($dona);
        $this->get('/fase/1')->assertInertia(fn ($page) => $page->where('progresso.tarefas.asm-1.concluida', true));
    });

    it('aceita o e-mail com outras maiúsculas', function () {
        $dona = conta();

        $this->post('/entrar', ['email' => ' ANA@exemplo.com.br', 'password' => 'segredo-forte'])->assertRedirect('/');

        $this->assertAuthenticatedAs($dona);
    });

    it('um visitante sem progresso apenas entra, e o visitante vazio some', function () {
        $dona = conta();
        $visitante = visitanteComProgresso(comProgresso: false);

        $this->post('/entrar', ['email' => 'ana@exemplo.com.br', 'password' => 'segredo-forte'])->assertRedirect('/');

        $this->assertAuthenticatedAs($dona);
        expect(Jogador::whereKey($visitante->id)->exists())->toBeFalse();
    });

    it('senha errada não entra e não mexe no visitante', function () {
        conta();
        $visitante = visitanteComProgresso();

        $this->post('/entrar', ['email' => 'ana@exemplo.com.br', 'password' => 'errada-errada'])
            ->assertSessionHasErrors(['email' => 'E-mail ou senha incorretos.']);

        $this->assertAuthenticatedAs($visitante);
        expect(Tentativa::where('jogador_id', $visitante->id)->count())->toBe(1);
    });

    it('exige e-mail e senha', function () {
        $this->post('/entrar', [])->assertSessionHasErrors(['email', 'password']);
    });

    it('quem já está em uma conta é mandado para o início', function () {
        conta();
        $this->post('/entrar', ['email' => 'ana@exemplo.com.br', 'password' => 'segredo-forte']);

        $this->get('/entrar')->assertRedirect('/');
        $this->post('/entrar', ['email' => 'ana@exemplo.com.br', 'password' => 'segredo-forte'])->assertRedirect('/');
    });
});

describe('escolher qual progresso manter', function () {
    function entrarComVisitanteComProgresso(): array
    {
        $dona = conta();
        darProgresso($dona, 'asm-1');
        darProgresso($dona, 'asm-2');
        darProgresso($dona, 'asm-3');
        $visitante = visitanteComProgresso();

        test()->post('/entrar', ['email' => 'ana@exemplo.com.br', 'password' => 'segredo-forte'])->assertRedirect('/entrar/escolher');

        return [$dona, $visitante];
    }

    it('não mescla em silêncio: a senha certa leva à escolha e nada muda ainda', function () {
        [$dona, $visitante] = entrarComVisitanteComProgresso();

        $this->assertAuthenticatedAs($visitante);
        expect(Jogador::count())->toBe(2)
            ->and(Tentativa::where('jogador_id', $dona->id)->count())->toBe(3)
            ->and(Tentativa::where('jogador_id', $visitante->id)->count())->toBe(1);
    });

    it('mostra o resumo dos dois lados', function () {
        entrarComVisitanteComProgresso();

        $this->get('/entrar/escolher')->assertInertia(fn ($page) => $page
            ->component('conta/Escolher')
            ->where('visitante.tarefas', 1)
            ->where('conta.tarefas', 3)
            ->where('conta.nome', 'Ana'));
    });

    it('manter a conta apaga o visitante e entra na conta', function () {
        [$dona, $visitante] = entrarComVisitanteComProgresso();

        $this->post('/entrar/escolher', ['manter' => 'conta'])->assertRedirect('/');

        $this->assertAuthenticatedAs($dona);
        expect(Jogador::whereKey($visitante->id)->exists())->toBeFalse()
            ->and(Tentativa::count())->toBe(3)
            ->and(Progresso::where('jogador_id', $dona->id)->count())->toBe(3);
    });

    it('manter o do visitante troca o progresso da conta e a conta passa a ter o dele', function () {
        [$dona, $visitante] = entrarComVisitanteComProgresso();
        ProgressoDoRoteiro::create(['jogador_id' => $visitante->id, 'roteiro' => 'abertura', 'no' => 'a', 'escolhas' => []]);

        $this->post('/entrar/escolher', ['manter' => 'visitante'])->assertRedirect('/');

        $jogador = Jogador::firstOrFail();
        expect(Jogador::count())->toBe(1)
            ->and($jogador->id)->toBe($visitante->id)
            ->and($jogador->email)->toBe('ana@exemplo.com.br')
            ->and($jogador->nome)->toBe('Ana')
            ->and(Hash::check('segredo-forte', (string) $jogador->password))->toBeTrue()
            ->and(Tentativa::count())->toBe(1)
            ->and(Progresso::count())->toBe(1)
            ->and(ProgressoDoRoteiro::count())->toBe(1);
        $this->assertAuthenticatedAs($jogador);

        // A senha continua a mesma: o hash foi copiado, não refeito.
        $this->post('/sair');
        $this->post('/entrar', ['email' => 'ana@exemplo.com.br', 'password' => 'segredo-forte'])->assertRedirect('/');
    });

    it('exige uma escolha válida', function () {
        entrarComVisitanteComProgresso();

        $this->post('/entrar/escolher', [])->assertSessionHasErrors('manter');
        $this->post('/entrar/escolher', ['manter' => 'os-dois'])->assertSessionHasErrors('manter');
        expect(Jogador::count())->toBe(2);
    });

    it('sem senha conferida antes, a tela de escolha não abre', function () {
        conta();
        visitanteComProgresso();

        $this->get('/entrar/escolher')->assertRedirect('/entrar');
        $this->post('/entrar/escolher', ['manter' => 'conta'])->assertRedirect('/entrar');

        expect(Jogador::count())->toBe(2);
    });

    it('a escolha pendente vence depois do prazo', function () {
        entrarComVisitanteComProgresso();

        $this->travel(11)->minutes();

        $this->get('/entrar/escolher')->assertRedirect('/entrar');
    });

    it('a conta da escolha vem da sessão, nunca do pedido', function () {
        [$dona] = entrarComVisitanteComProgresso();
        $outra = conta('bia@exemplo.com.br', 'outra-senha-forte', 'Bia');

        $this->post('/entrar/escolher', ['manter' => 'conta', 'conta' => $outra->id, 'email' => 'bia@exemplo.com.br']);

        $this->assertAuthenticatedAs($dona);
    });
});

describe('sair', function () {
    it('a conta sai e o progresso continua no servidor', function () {
        $dona = conta();
        darProgresso($dona, 'asm-1');
        $this->post('/entrar', ['email' => 'ana@exemplo.com.br', 'password' => 'segredo-forte']);

        $this->post('/sair')->assertRedirect('/');

        $this->assertGuest();
        expect(Jogador::whereKey($dona->id)->exists())->toBeTrue()
            ->and(Progresso::where('jogador_id', $dona->id)->count())->toBe(1);

        $this->post('/entrar', ['email' => 'ana@exemplo.com.br', 'password' => 'segredo-forte']);
        $this->get('/fase/1')->assertInertia(fn ($page) => $page->where('progresso.tarefas.asm-1.concluida', true));
    });

    it('o visitante só sai com a confirmação, e aí o progresso é apagado', function () {
        $visitante = visitanteComProgresso();

        $this->post('/sair')->assertSessionHasErrors('apagar');
        $this->assertAuthenticatedAs($visitante);
        expect(Tentativa::count())->toBe(1);

        $this->post('/sair', ['apagar' => true])->assertRedirect('/');
        $this->assertGuest();
        expect(Jogador::count())->toBe(0)
            ->and(Tentativa::count())->toBe(0)
            ->and(Progresso::count())->toBe(0);
    });

    it('criar conta antes de sair guarda tudo', function () {
        visitanteComProgresso();
        $this->post('/conta', dadosDeCadastro());

        $this->post('/sair')->assertRedirect('/');

        expect(Jogador::count())->toBe(1)->and(Tentativa::count())->toBe(1);
    });

    it('sair sem ninguém logado não quebra', function () {
        $this->post('/sair')->assertRedirect('/');
    });
});

describe('trocar apelido e senha, excluir a conta', function () {
    it('trocar o apelido: vale o novo, libera o antigo e recusa o que já é de outra pessoa', function () {
        $ana = conta();
        $ana->forceFill(['apelido' => 'ana_dev'])->save();
        conta('bia@exemplo.com.br', 'segredo-forte', 'Bia')->forceFill(['apelido' => 'bia_dev'])->save();

        $this->actingAs($ana)->put('/perfil', ['apelido' => 'bia_dev', 'fora_do_ranking' => false])->assertSessionHasErrors('apelido');
        expect($ana->fresh()->apelido)->toBe('ana_dev');

        $this->actingAs($ana)->put('/perfil', ['apelido' => 'ana_nova', 'fora_do_ranking' => false])->assertRedirect('/perfil');
        expect($ana->fresh()->apelido)->toBe('ana_nova');

        // O antigo ficou livre: outra pessoa pode pegar.
        $bia = Jogador::where('email', 'bia@exemplo.com.br')->firstOrFail();
        $this->actingAs($bia)->put('/perfil', ['apelido' => 'ana_dev', 'fora_do_ranking' => false])->assertSessionHasNoErrors();
        expect($bia->fresh()->apelido)->toBe('ana_dev');
    });

    it('trocar a senha: a nova entra, a antiga não, e o apelido e o progresso ficam', function () {
        $ana = conta();
        darProgresso($ana, 'asm-1');

        $this->actingAs($ana)->put('/conta/senha', ['senha_atual' => 'segredo-forte', 'password' => 'outra-senha-forte', 'password_confirmation' => 'outra-senha-forte'])
            ->assertRedirect('/perfil')->assertSessionHas('aviso', 'Senha trocada.');

        expect(Hash::check('outra-senha-forte', (string) $ana->fresh()->password))->toBeTrue()
            ->and(Hash::check('segredo-forte', (string) $ana->fresh()->password))->toBeFalse()
            ->and(Progresso::count())->toBe(1);

        auth()->logout();
        $this->post('/entrar', ['email' => 'ana@exemplo.com.br', 'password' => 'segredo-forte'])->assertSessionHasErrors();
        $this->post('/entrar', ['email' => 'ana@exemplo.com.br', 'password' => 'outra-senha-forte'])->assertSessionHasNoErrors();
    });

    it('trocar a senha troca o id da sessão e o token de "continuar conectado"', function () {
        $ana = conta();
        $ana->forceFill(['remember_token' => 'antigo-token'])->save();
        $this->actingAs($ana)->withSession(['x' => 1]);
        $antes = session()->getId();

        $this->put('/conta/senha', ['senha_atual' => 'segredo-forte', 'password' => 'outra-senha-forte', 'password_confirmation' => 'outra-senha-forte']);

        expect(session()->getId())->not->toBe($antes)->and($ana->fresh()->remember_token)->not->toBe('antigo-token');
    });

    it('trocar a senha exige a senha atual certa, regras da nova e confirmação', function (array $corpo, string $campo) {
        $ana = conta();

        $this->actingAs($ana)->put('/conta/senha', $corpo)->assertSessionHasErrors($campo);

        expect(Hash::check('segredo-forte', (string) $ana->fresh()->password))->toBeTrue();
    })->with([
        'senha atual errada' => [['senha_atual' => 'errada-errada', 'password' => 'outra-senha-forte', 'password_confirmation' => 'outra-senha-forte'], 'senha_atual'],
        'sem senha atual' => [['password' => 'outra-senha-forte', 'password_confirmation' => 'outra-senha-forte'], 'senha_atual'],
        'nova curta' => [['senha_atual' => 'segredo-forte', 'password' => 'curta', 'password_confirmation' => 'curta'], 'password'],
        'nova longa demais (bcrypt corta em 72)' => [['senha_atual' => 'segredo-forte', 'password' => str_repeat('a', 73), 'password_confirmation' => str_repeat('a', 73)], 'password'],
        'nova igual à atual' => [['senha_atual' => 'segredo-forte', 'password' => 'segredo-forte', 'password_confirmation' => 'segredo-forte'], 'password'],
        'confirmação diferente' => [['senha_atual' => 'segredo-forte', 'password' => 'outra-senha-forte', 'password_confirmation' => 'outra-senha-fort0'], 'password_confirmation'],
    ]);

    it('excluir conta apaga tudo e libera o apelido', function () {
        $ana = conta();
        $ana->forceFill(['apelido' => 'ana_dev'])->save();
        $outra = conta('bia@exemplo.com.br', 'segredo-forte', 'Bia');
        darProgresso($ana, 'asm-1');
        darProgresso($outra, 'asm-1');
        ProgressoDoRoteiro::create(['jogador_id' => $ana->id, 'roteiro' => 'abertura', 'no' => 'inicio', 'escolhas' => []]);
        DB::table('passeios_vistos')->insert(['jogador_id' => $ana->id, 'tarefa' => 'asm-1', 'visto_em' => now()]);

        $this->actingAs($ana)->delete('/conta', ['senha_atual' => 'segredo-forte', 'confirmar' => true])->assertRedirect('/');

        expect(Jogador::where('email', 'ana@exemplo.com.br')->exists())->toBeFalse()
            ->and(Tentativa::where('jogador_id', $ana->id)->count())->toBe(0)
            ->and(Progresso::where('jogador_id', $ana->id)->count())->toBe(0)
            ->and(ProgressoDoRoteiro::where('jogador_id', $ana->id)->count())->toBe(0)
            ->and(DB::table('passeios_vistos')->where('jogador_id', $ana->id)->count())->toBe(0)
            // A conta de outra pessoa não é tocada.
            ->and(Jogador::count())->toBe(1)->and(Progresso::count())->toBe(1)->and(Tentativa::count())->toBe(1);
        $this->assertGuest();

        // Apelido e e-mail ficam livres: uma conta nova pega os dois.
        $nova = $this->post('/conta', dadosDeCadastro(['nome' => 'Ana de novo']));
        $nova->assertRedirect('/');
        $nova2 = Jogador::where('email', 'ana@exemplo.com.br')->firstOrFail();
        $this->put('/perfil', ['apelido' => 'ana_dev', 'fora_do_ranking' => false])->assertSessionHasNoErrors();
        expect($nova2->fresh()->apelido)->toBe('ana_dev')->and(Progresso::where('jogador_id', $nova2->id)->count())->toBe(0);
    });

    it('excluir conta tira o jogador do ranking e o perfil público dá 404', function () {
        $ana = conta();
        $ana->forceFill(['apelido' => 'ana_dev'])->save();
        darProgresso($ana, 'asm-1');
        $this->get('/jogador/ana_dev')->assertOk();

        $this->actingAs($ana)->delete('/conta', ['senha_atual' => 'segredo-forte', 'confirmar' => true]);

        $this->get('/jogador/ana_dev')->assertNotFound();
    });

    it('excluir exige a senha certa e a confirmação: sem elas nada é apagado', function (array $corpo, string $campo) {
        $ana = conta();
        darProgresso($ana, 'asm-1');

        $this->actingAs($ana)->delete('/conta', $corpo)->assertSessionHasErrors($campo);

        expect(Jogador::count())->toBe(1)->and(Progresso::count())->toBe(1);
        $this->assertAuthenticatedAs($ana);
    })->with([
        'senha errada' => [['senha_atual' => 'nao-e-essa', 'confirmar' => true], 'senha_atual'],
        'sem senha' => [['confirmar' => true], 'senha_atual'],
        'sem confirmar' => [['senha_atual' => 'segredo-forte'], 'confirmar'],
        'confirmar falso' => [['senha_atual' => 'segredo-forte', 'confirmar' => false], 'confirmar'],
    ]);

    it('a cota de IA não renasce: a linha de uso fica, sem o vínculo com a pessoa', function () {
        $ana = conta();
        darProgresso($ana, 'asm-1');
        $tentativa = Tentativa::where('jogador_id', $ana->id)->firstOrFail();
        DB::table('usos_ia')->insert([
            ['jogador_id' => $ana->id, 'tentativa_id' => null, 'ip' => '203.0.113.9', 'modelo' => 'm', 'criado_em' => now(), 'atualizado_em' => now()],
            ['jogador_id' => null, 'tentativa_id' => $tentativa->id, 'ip' => '203.0.113.9', 'modelo' => 'm', 'criado_em' => now(), 'atualizado_em' => now()],
        ]);

        $this->actingAs($ana)->delete('/conta', ['senha_atual' => 'segredo-forte', 'confirmar' => true]);

        expect(DB::table('usos_ia')->count())->toBe(2)->and(DB::table('usos_ia')->whereNotNull('jogador_id')->orWhereNotNull('tentativa_id')->count())->toBe(0);
    });

    it('visitante e quem não entrou não trocam senha nem excluem conta por estas rotas', function () {
        $this->put('/conta/senha', ['senha_atual' => 'x'])->assertRedirect('/');
        $this->deleteJson('/conta', [])->assertUnauthorized();

        $visitante = visitanteComProgresso();
        $this->putJson('/conta/senha', ['senha_atual' => 'x', 'password' => 'abcdefgh1', 'password_confirmation' => 'abcdefgh1'])->assertForbidden();
        $this->deleteJson('/conta', ['senha_atual' => 'x', 'confirmar' => true])->assertForbidden();

        expect(Jogador::find($visitante->id))->not->toBeNull();
    });

    it('o alvo é sempre o jogador da sessão: um id no corpo não muda de quem é a conta', function () {
        $ana = conta();
        $bia = conta('bia@exemplo.com.br', 'segredo-forte', 'Bia');

        $this->actingAs($ana)->delete('/conta', ['senha_atual' => 'segredo-forte', 'confirmar' => true, 'id' => $bia->id, 'jogador_id' => $bia->id, 'email' => $bia->email]);

        expect(Jogador::find($bia->id))->not->toBeNull()->and(Jogador::find($ana->id))->toBeNull();
    });

    it('a senha atual errada na exclusão tem limite por minuto (429)', function () {
        $ana = conta();

        for ($i = 0; $i < 5; $i++) {
            $this->actingAs($ana)->deleteJson('/conta', ['senha_atual' => 'errada-errada', 'confirmar' => true])->assertStatus(422);
        }
        $this->actingAs($ana)->deleteJson('/conta', ['senha_atual' => 'segredo-forte', 'confirmar' => true])->assertStatus(429);

        expect(Jogador::count())->toBe(1);
    });
});
