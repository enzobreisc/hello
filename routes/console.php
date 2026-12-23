<?php

use App\Agentes\Console\AvaliarAgentes;
use App\BancoDescartavel\Esquema;
use App\BancoDescartavel\Limites;
use App\BancoDescartavel\Servidor;
use App\Contas\Apelido;
use App\Support\BancoDeQa;
use Illuminate\Console\Application as ConsoleApplication;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Symfony\Component\Process\Process;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Comandos do módulo de agentes (fora de app/Console, então precisam ser registrados aqui).
ConsoleApplication::starting(function (ConsoleApplication $artisan): void {
    $artisan->resolveCommands([AvaliarAgentes::class]);
});
// QA de navegador com banco próprio (docs/qa.md). `qa:banco` recria o banco de QA do zero; `qa:servidor` sobe o
// jogo ligado a ele. Os dois recusam qualquer banco cujo nome não termine em _qa.
Artisan::command('qa:banco', function () {
    $banco = BancoDeQa::exigir(BancoDeQa::nome((string) config('database.connections.pgsql.database')));
    config(['database.connections.qa' => ['database' => $banco] + config('database.connections.pgsql')]);
    $this->call('migrate:fresh', ['--database' => 'qa', '--force' => true]);
    $this->info("Banco de QA {$banco} pronto (vazio, com as migrações).");
})->purpose('Recria do zero o banco de QA (nome terminado em _qa)');

Artisan::command('qa:servidor {--porta=8010}', function () {
    $banco = BancoDeQa::exigir(BancoDeQa::nome((string) config('database.connections.pgsql.database')));
    $porta = (int) $this->option('porta');
    $this->info("Jogo na porta {$porta}, ligado ao banco {$banco}. Ctrl+C para parar.");
    // --no-reload: sem ele, o servidor embutido relê o .env e troca o banco de volta para o do jogo.
    $processo = new Process(
        [PHP_BINARY, base_path('artisan'), 'serve', '--port='.$porta, '--no-reload'],
        base_path(),
        ['DB_DATABASE' => $banco, 'APP_URL' => "http://localhost:{$porta}"],
        null,
        null,
    );
    $processo->run(fn ($tipo, $saida) => $this->getOutput()->write($saida));

    return $processo->getExitCode();
})->purpose('Sobe o jogo ligado ao banco de QA, para os scripts de navegador');

// Apelidos já gravados que o filtro de palavrões barra voltam ao código público. --listar só mostra quantos.
Artisan::command('apelidos:limpar {--listar}', function () {
    $ids = Apelido::limparOfensivos((bool) $this->option('listar'));
    $this->info(count($ids).' apelido(s) '.($this->option('listar') ? 'cairiam' : 'caíram').' no filtro'.($ids === [] ? '.' : ' (jogadores '.implode(', ', $ids).').'));
})->purpose('Devolve ao código público os apelidos que o filtro de palavrões barra');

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
