<?php

use App\Agentes\Http\PartidaController;
use App\Contas\Http\ContaController;
use App\Contas\Http\ContaPropriaController;
use App\Contas\Http\EntradaController;
use App\Contas\Http\RankingController;
use App\Contas\Http\VisitanteController;
use App\Correcao\Http\CasosController;
use App\Correcao\Http\TentativaController;
use App\Dificuldade\Http\GuiaController;
use App\Dificuldade\Http\ModoController;
use App\Dificuldade\Http\SolucaoController;
use App\Escritorio\Http\ConquistasController;
use App\Escritorio\Http\MarcosController;
use App\Http\Middleware\HandleInertiaRequests;
use App\Jornada\Dialogos\Http\ProgressoController;
use App\Jornada\Http\CabecalhosDeSeguranca;
use App\Jornada\Http\CspRelatorioController;
use App\Jornada\Http\LimitesDeUso;
use App\Jornada\Http\MensagensController;
use App\Jornada\Http\NomeController;
use App\Jornada\Http\NovaJornadaController;
use App\Jornada\Http\PaginasController;
use App\Jornada\Http\PistaController;
use App\Passeio\Http\PasseioController;
use App\Status\Http\SpecController;
use App\Status\Http\StatusController;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse;
use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Facades\Route;
use Illuminate\View\Middleware\ShareErrorsFromSession;

LimitesDeUso::registrar();

// Cabeçalhos de segurança em TODA resposta, até a de um endereço que não existe, a de "não autenticado" (401),
// a de limite (429) e a de CSRF (419): por isso o middleware é global, e não de grupo de rotas.
app(Kernel::class)->pushMiddleware(CabecalhosDeSeguranca::class);

// Ping leve do front-end (a tela de espera do servidor, em cutscenes/abertura): sem sessão, cookie, Inertia
// nem banco. Só prova que o Laravel acordou e responde. Fica em /saude; o /up do framework é o do deploy.
Route::get('/saude', fn () => response()->noContent()->withHeaders(['Cache-Control' => 'no-store', 'Access-Control-Allow-Origin' => 'https://enzobreisc.github.io']))
    ->withoutMiddleware([
        EncryptCookies::class,
        AddQueuedCookiesToResponse::class,
        StartSession::class,
        ShareErrorsFromSession::class,
        PreventRequestForgery::class,
        HandleInertiaRequests::class,
    ])
    ->name('saude');

// Relatórios de violação da CSP (report-uri/report-to): o navegador os manda sozinho, sem sessão, cookie nem token de CSRF.
// Corpo curto, JSON válido e limite por IP; só uma contagem em cache (ver CspRelatorioController).
Route::post(CabecalhosDeSeguranca::ROTA_DE_RELATORIO, CspRelatorioController::class)
    ->middleware('throttle:'.LimitesDeUso::CSP)
    ->withoutMiddleware([
        EncryptCookies::class,
        AddQueuedCookiesToResponse::class,
        StartSession::class,
        ShareErrorsFromSession::class,
        PreventRequestForgery::class,
        HandleInertiaRequests::class,
    ])
    ->name('csp.relatorio');

Route::get('/', [PaginasController::class, 'inicio'])->name('inicio');
// A cena introdutória, antes da escolha do modo: fora das telas do jogo, sem sessão. Ordem: introdução, modo, abertura, fase 1.
Route::get('/introducao', [PaginasController::class, 'introducao'])->name('introducao');
Route::get('/abertura', [PaginasController::class, 'abertura'])->name('abertura');
Route::get('/fase/{n}', [PaginasController::class, 'fase'])->whereNumber('n')->name('fase');
Route::get('/viagem/{n}', [PaginasController::class, 'viagem'])->whereNumber('n')->name('viagem');
Route::get('/final', [PaginasController::class, 'final'])->name('final');

// Status público (ENZ-151): só números e estados, sem dado de jogador. Limite por IP; os números vêm de cache.
Route::get('/status', StatusController::class)->middleware('throttle:status')->name('status');

// Folha de especificações (ENZ-152): leitura aberta, sem sessão nem jogador. Mesmo limite por IP do /status.
Route::get('/spec', SpecController::class)->middleware('throttle:status')->name('spec');

// Escolha do modo de dificuldade: a tela logo depois da introdução (antes da abertura) e o seletor da fase. Quem ainda não entrou
// deixa a escolha na sessão (Visitante::entrar a aplica).
Route::get('/modo', [ModoController::class, 'mostrar'])->name('modo');
Route::post('/modo', [ModoController::class, 'atualizar'])->middleware('throttle:60,1')->name('modo.atualizar');

Route::post('/visitante', [VisitanteController::class, 'entrar'])->middleware('throttle:visitantes')->name('visitante.entrar');
Route::post('/sair', [VisitanteController::class, 'sair'])->name('sair');

// Contas. O limite por minuto é da rota; o de erros de senha (por e-mail e IP) é da classe Entrada.
Route::get('/conta/criar', [ContaController::class, 'criar'])->name('conta.criar');
Route::post('/conta', [ContaController::class, 'guardar'])->middleware('throttle:10,1')->name('conta.guardar');
// Trocar a senha e excluir a própria conta: só conta logada, sempre com a senha atual. Limite curto: é senha.
Route::put('/conta/senha', [ContaPropriaController::class, 'trocarSenha'])->middleware(['auth', 'throttle:5,1'])->name('conta.senha');
Route::delete('/conta', [ContaPropriaController::class, 'excluir'])->middleware(['auth', 'throttle:5,1'])->name('conta.excluir');
Route::get('/entrar', [EntradaController::class, 'formulario'])->name('entrar');
Route::post('/entrar', [EntradaController::class, 'entrar'])->middleware('throttle:20,1')->name('entrar.enviar');
Route::get('/entrar/escolher', [EntradaController::class, 'escolha'])->name('entrar.escolha');
Route::post('/entrar/escolher', [EntradaController::class, 'decidir'])->middleware('throttle:20,1')->name('entrar.decidir');

Route::post('/tarefas/{tarefa}/tentativas', [TentativaController::class, 'store'])
    ->middleware(['auth', 'throttle:tentativas'])
    ->name('tentativas.store');

// Fases da versão 2 que rodam no navegador: casos executáveis, restrições do Difícil e selo (404 fora das fases ativas).
Route::get('/tarefas/{tarefa}/casos', [CasosController::class, 'show'])
    ->middleware(['auth', 'throttle:60,1'])
    ->name('casos.show');

Route::post('/tarefas/{tarefa}/pistas', [PistaController::class, 'store'])
    ->middleware(['auth', 'throttle:pistas'])
    ->name('pistas.store');

Route::post('/tarefas/{tarefa}/solucao', [SolucaoController::class, 'store'])
    ->middleware(['auth', 'throttle:20,1'])
    ->name('solucao.store');

Route::get('/guias/{linguagem}', [GuiaController::class, 'show'])
    ->whereIn('linguagem', ['asm', 'sql', 'md', 'c', 'php', 'js'])
    ->middleware(['auth', 'throttle:60,1'])
    ->name('guias.show');

// O Passeio (docs/passeio.md): a trilha de leitura, com o código pronto e a explicação bloco a bloco.
// Visitante vale; fase inativa, id estranho e arquivo ausente ou fora do contrato são 404. Não grava tentativa nem ponto.
Route::middleware(['auth', 'throttle:'.LimitesDeUso::PASSEIO])->group(function () {
    Route::get('/passeio', [PasseioController::class, 'inicio'])->name('passeio');
    Route::get('/passeio/{tarefa}', [PasseioController::class, 'mostrar'])->where('tarefa', '[a-z]{1,5}-[0-9]{1,2}')->name('passeio.mostrar');
    Route::post('/passeio/{tarefa}/concluir', [PasseioController::class, 'concluir'])->where('tarefa', '[a-z]{1,5}-[0-9]{1,2}')->name('passeio.concluir');
});

// Marcos do escritório (cosméticos, em lote). A rota existe sempre; com HELLO_ESCRITORIO desligado o controlador responde 404.
Route::post('/escritorio/{fase}/marcos', [MarcosController::class, 'store'])
    ->whereNumber('fase')
    ->middleware(['auth', 'throttle:'.LimitesDeUso::MARCOS])
    ->name('escritorio.marcos');

// A página dos selos e lembranças do escritório (só leitura). Com HELLO_ESCRITORIO desligado o controlador responde 404.
Route::get('/conquistas', ConquistasController::class)
    ->middleware('throttle:60,1')
    ->name('conquistas');

// A mesa: papéis abertos, resposta opcional (muda só o tom) e o nome do jogador nas mensagens.
Route::post('/mensagens/lidas', [MensagensController::class, 'lidas'])
    ->middleware(['auth', 'throttle:120,1'])
    ->name('mensagens.lidas');
Route::post('/mensagens/{mensagem}/resposta', [MensagensController::class, 'responder'])
    ->where('mensagem', '[A-Za-z0-9_-]+')
    ->middleware(['auth', 'throttle:60,1'])
    ->name('mensagens.resposta');
// Nova jornada: zera só o avanço do jogador logado (visitante ou conta). Pede confirmação na tela e no pedido.
Route::post('/jornada/nova', NovaJornadaController::class)
    ->middleware(['auth', 'throttle:'.LimitesDeUso::NOVA_JORNADA])
    ->name('jornada.nova');
Route::patch('/jogador/nome', [NomeController::class, 'atualizar'])
    ->middleware(['auth', 'throttle:30,1'])
    ->name('jogador.nome');

Route::post('/roteiros/{roteiro}/progresso', [ProgressoController::class, 'store'])
    ->middleware(['auth', 'throttle:120,1'])
    ->name('roteiros.progresso');

// Partida do agente de IA (fase 6) em streaming. Cada partida ao vivo gasta cota do provedor: limite curto por minuto.
Route::get('/agentes/estado', [PartidaController::class, 'estado'])
    ->middleware(['auth', 'throttle:60,1'])
    ->name('agentes.estado');
Route::post('/agentes/partida', [PartidaController::class, 'store'])
    ->middleware(['auth', 'throttle:agentes'])
    ->name('agentes.partida');

// Ranking e perfis. A leitura é aberta a todos (só apelido e números); mudar o próprio perfil exige jogador.
Route::get('/ranking', [RankingController::class, 'ranking'])->middleware('throttle:60,1')->name('ranking');
Route::get('/jogador/{identificador}', [RankingController::class, 'perfil'])
    ->where('identificador', '[a-z0-9_-]{3,20}')
    ->middleware('throttle:60,1')
    ->name('jogador.perfil');
Route::get('/perfil', [RankingController::class, 'meu'])->middleware('throttle:60,1')->name('perfil');
Route::put('/perfil', [RankingController::class, 'atualizar'])->middleware(['auth', 'throttle:20,1'])->name('perfil.atualizar');
