<?php

use App\Contas\Jogador;
use App\Correcao\Corretor;
use App\Correcao\ResultadoDeTeste;
use App\Correcao\Tentativa;
use App\Jornada\Tarefa;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Testing\TestResponse;
use Symfony\Component\HttpFoundation\Cookie;

/**
 * Peças da suíte de segurança (tests/Feature/Seguranca). Cada arquivo faz `require_once` deste.
 */

/** Corretor de mentira que reprova todos os testes da tarefa. */
class SegCorretorQueReprova implements Corretor
{
    public function corrigir(Tentativa $tentativa, Tarefa $tarefa): array
    {
        $saida = [];
        foreach ($tarefa->etapas as $etapa) {
            foreach ((array) $etapa['testes'] as $t) {
                $saida[] = new ResultadoDeTeste((string) $t['nome'], false, 'AX não terminou com o valor esperado.');
            }
        }

        return $saida;
    }
}

/** O Laravel pula a verificação de CSRF quando roda em testes. Aqui ela é ligada de verdade. */
function segLigarCsrf(): void
{
    test()->app->bind(PreventRequestForgery::class, fn ($app) => new class($app, $app->make('encrypter')) extends PreventRequestForgery
    {
        protected function runningUnitTests()
        {
            return false;
        }
    });
}

function segJogador(string $apelido = 'jogador'): Jogador
{
    return Jogador::create(['apelido' => $apelido]);
}

/** Troca de jogador no meio do teste (o guard guarda o anterior). */
function segComo(Jogador $jogador): void
{
    auth()->forgetGuards();
    test()->actingAs($jogador);
}

/**
 * Cabeçalhos "Set-Cookie" de uma resposta, por nome.
 *
 * @return array<string, Cookie>
 */
function segCookies(TestResponse $resposta): array
{
    $saida = [];
    foreach ($resposta->baseResponse->headers->getCookies() as $cookie) {
        $saida[$cookie->getName()] = $cookie;
    }

    return $saida;
}
