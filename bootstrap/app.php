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
