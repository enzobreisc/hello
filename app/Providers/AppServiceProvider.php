<?php

namespace App\Providers;

use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Dialogos\RepositorioDeRoteiros;
use App\Jornada\RotaDaJornada;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(
            CatalogoDeTarefas::class,
            fn () => new CatalogoDeTarefas((string) config('hello.tarefas_arquivo')),
        );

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
