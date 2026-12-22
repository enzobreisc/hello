<?php

namespace App\Providers;

use App\Jornada\CatalogoDeTarefas;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(
            CatalogoDeTarefas::class,
            fn () => new CatalogoDeTarefas((string) config('hello.tarefas_arquivo')),
        );
    }

    public function boot(): void
    {
        //
    }
}
