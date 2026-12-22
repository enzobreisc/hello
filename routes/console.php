<?php

use App\Agentes\Console\AvaliarAgentes;
use Illuminate\Console\Application as ConsoleApplication;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Comandos do módulo de agentes (fora de app/Console, então precisam ser registrados aqui).
ConsoleApplication::starting(function (ConsoleApplication $artisan): void {
    $artisan->resolveCommands([AvaliarAgentes::class]);
});
