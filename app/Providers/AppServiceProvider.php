<?php

namespace App\Providers;

use App\Dificuldade\CarregadorDeDificuldade;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Dialogos\RepositorioDeRoteiros;
use App\Jornada\RotaDaJornada;
use App\Passeio\CarregadorDePasseio;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(
            CatalogoDeTarefas::class,
            fn () => new CatalogoDeTarefas((string) config('hello.tarefas_arquivo')),
        );

        // Os arquivos de docs/dificuldade (pasta trocável nos testes) são lidos uma vez por requisição.
        $this->app->scoped(CarregadorDeDificuldade::class, fn () => CarregadorDeDificuldade::daConfig());

        // Os arquivos de docs/passeio (pasta trocável nos testes), também lidos uma vez por requisição.
        $this->app->scoped(CarregadorDePasseio::class, fn () => CarregadorDePasseio::daConfig());

        $this->app->bind(RotaDaJornada::class, fn () => RotaDaJornada::daConfig());

        $this->app->singleton(
            RepositorioDeRoteiros::class,
            fn () => new RepositorioDeRoteiros(base_path('docs/dialogos')),
        );
    }

    public function boot(): void
    {
        //
    }
}
