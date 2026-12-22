<?php

use App\Agentes\Console\AvaliarAgentes;
use App\BancoDescartavel\Esquema;
use App\BancoDescartavel\Limites;
use App\BancoDescartavel\Servidor;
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
// Banco descartável (fase de SQL): fecha o que o PostgreSQL deixa aberto por padrão no banco todo.
Artisan::command('descartavel:preparar', function () {
    Servidor::daConfig()->endurecer();
    $this->info('Banco descartável preparado: sem tabelas temporárias e sem acesso ao esquema public para o público.');
})->purpose('Endurece o banco descartável (idempotente)');

// Apaga esquemas e roles de tentativas com mais de 10 minutos. Também roda a cada nova tentativa.
Artisan::command('descartavel:limpar', function () {
    $n = Esquema::limparAntigos(Servidor::daConfig(), Limites::daConfig());
    $this->info("{$n} tentativa(s) antiga(s) apagada(s).");
})->purpose('Limpa esquemas e roles antigos do banco descartável');
