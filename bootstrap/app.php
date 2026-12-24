<?php

use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Atrás do proxy do Render, REMOTE_ADDR é o proxy. O IP do jogador (cota e limites por IP) e o HTTPS
        // (HSTS) vêm dos cabeçalhos do proxy. Só X-Forwarded-For e X-Forwarded-Proto: o host não é confiado,
        // para que um X-Forwarded-Host forjado não mude o endereço nos e-mails. Só funciona porque o contêiner
        // não é alcançável sem passar pelo proxy do Render (docs/seguranca.md, seção 4).
        $middleware->trustProxies(
            at: '*',
            headers: Request::HEADER_X_FORWARDED_FOR | Request::HEADER_X_FORWARDED_PROTO,
        );

        $middleware->web(append: [
            HandleInertiaRequests::class,
        ]);

        // Quem não entrou volta para o início, onde fica o botão de visitante.
        $middleware->redirectGuestsTo('/');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // Erros de página viram uma tela do jogo, em português. Com APP_DEBUG ligado o 500 continua
        // mostrando o erro técnico para quem desenvolve.
        $exceptions->respond(function (Response $resposta, Throwable $erro, Request $request): Response {
            $status = $resposta->getStatusCode();
            $amigavel = in_array($status, [403, 404, 419, 429, 503], true) || ($status === 500 && ! config('app.debug'));
            if (! $amigavel || $request->expectsJson()) {
                return $resposta;
            }

            return Inertia::render('Erro', ['status' => $status])
                ->toResponse($request)
                ->setStatusCode($status);
        });
    })->create();
