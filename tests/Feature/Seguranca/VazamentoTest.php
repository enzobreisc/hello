<?php

require_once __DIR__.'/Ajudas.php';

use App\Contas\Jogador;
use App\Correcao\Corretor;
use App\Correcao\Tentativa;
use App\Escritorio\MarcoDoEscritorio;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;
use App\Jornada\Tarefa;
use App\Status\ServicosDoStatus;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Route;

/**
 * Nada de solução, `fim`, testes escondidos, restrições nem gabaritos nas respostas, nem nas de erro 500.
 * Os "segredos" saem dos arquivos reais do jogo (docs/tarefas.v2.json e docs/dificuldade), e não de uma lista
 * escrita à mão: tarefa nova entra na varredura sozinha.
 */
class SegCorretorQueQuebra implements Corretor
{
    public function corrigir(Tentativa $tentativa, Tarefa $tarefa): array
    {
        throw new QueryException('pgsql', 'select * from jogadores where senha = ?', ['SEGREDO-DE-BANCO'], new RuntimeException('SEGREDO-INTERNO-9981 em /app/Correcao/'));
    }
}

const CHAVES_PROIBIDAS = ['solucao', 'solucao_comentada', 'fim', 'terminal', 'testes_arquivo', 'esperado', 'restricoes', 'gabarito', 'testes_escondidos', 'max_instrucoes', 'cota_pedidos'];

/** @return list<string> trechos que só o servidor pode conhecer, de todas as tarefas da versão 1 */
function segredosDoJogo(bool $comSolucao = true): array
{
    $textos = [];
    $coletar = function (mixed $dado) use (&$coletar, &$textos): void {
        if (is_array($dado)) {
            array_walk($dado, fn ($v) => $coletar($v));
        } elseif (is_string($dado)) {
            foreach (preg_split('/\R/', $dado) ?: [] as $linha) {
                if (strlen(trim($linha)) >= 18) {
                    $textos[] = trim($linha);
                }
            }
        }
    };

    $catalogo = app(CatalogoDeTarefas::class);
    foreach (array_keys((array) config('hello.corretores')) as $fase) {
        foreach ($catalogo->fase($fase)->tarefas as $t) {
            if ($comSolucao) {
                $coletar($t->extras['solucao'] ?? '');
            }
            $coletar($t->extras['testes_arquivo'] ?? '');
            $coletar($t->fim['code'] ?? '');
            foreach ((array) ($t->fim['etapas'] ?? []) as $e) {
                $coletar($e['code'] ?? '');
            }
            foreach ($t->etapas as $e) {
                $coletar($e['terminal'] ?? '');
            }
        }
    }
    foreach (glob(base_path('docs/dificuldade/*-[0-9].json')) ?: [] as $arquivo) {
        $json = json_decode((string) file_get_contents($arquivo), true);
        $coletar($json['facil']['solucao_comentada'] ?? '');
        $coletar($json['dificil']['restricoes'] ?? []);
    }

    // O que a própria página já mostra de propósito (código inicial, enunciado, dicas da doc) não é segredo.
    $publico = '';
    foreach (array_keys((array) config('hello.corretores')) as $fase) {
        $publico .= json_encode($catalogo->fase($fase)->paraNavegador(), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        $publico .= json_encode($catalogo->fase($fase)->paraNavegador());
    }
    // As mensagens da mesa (docs/mensagens) também são texto público de propósito: o jogador as lê na tela.
    foreach (glob(base_path('docs/mensagens/*.json')) ?: [] as $arquivo) {
        $publico .= (string) file_get_contents($arquivo);
    }
    $textos = array_filter($textos, fn ($l) => ! str_contains($publico, $l) && ! str_contains($publico, trim((string) json_encode($l), '"')));

    return array_values(array_unique($textos));
}

function semSegredosNem(string $corpo, string $onde, bool $comSolucao = true): void
{
    static $cache = [];
    $segredos = $cache[(int) $comSolucao] ??= segredosDoJogo($comSolucao);
    foreach ($segredos as $s) {
        expect(str_contains($corpo, $s) || str_contains($corpo, trim((string) json_encode($s), '"')))->toBeFalse("{$onde} vazou: {$s}");
    }
}

/** Todas as chaves de uma estrutura. */
function chavesDe(mixed $dado): array
{
    $saida = [];
    if (is_array($dado)) {
        foreach ($dado as $k => $v) {
            $saida = [...$saida, ...(is_string($k) ? [$k] : []), ...chavesDe($v)];
        }
    }

    return $saida;
}

it('a varredura tem o que procurar (se ficar vazia, o teste não prova nada)', function () {
    expect(count(segredosDoJogo()))->toBeGreaterThan(40);
});

it('páginas, ranking e perfis não carregam segredo nem chave proibida', function () {
    $jogador = segJogador('ana');
    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'concluida_em' => now(), 'pontos' => 100]);
    fecharFases($jogador);
    segComo($jogador);

    foreach (['/fase/1', '/fase/4', '/fase/6', '/ranking', '/perfil', '/jogador/ana', '/modo', '/abertura', '/viagem/1', '/final', '/'] as $url) {
        $r = $this->get($url)->assertOk();
        semSegredosNem($r->getContent(), $url);
        expect(array_intersect(chavesDe($r->viewData('page')['props']), CHAVES_PROIBIDAS))->toBe([], "{$url} trouxe chave proibida");
    }
});

it('respostas de tentativa (reprovada e aprovada), pista e guia não carregam segredo', function () {
    segComo(segJogador('ana'));

    foreach (['asm-1', 'asm-2', 'asm-3'] as $id) {
        $r = $this->postJson("/tarefas/{$id}/tentativas", ['codigo' => 'NOP', 'chave' => "r-{$id}"])->assertCreated();
        semSegredosNem($r->getContent(), "tentativa reprovada {$id}");
        expect(array_intersect(chavesDe($r->json()), CHAVES_PROIBIDAS))->toBe([]);
    }
    $ok = $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => solucao('asm-1'), 'chave' => 'a-asm-1'])->assertCreated();
    expect($ok->json('concluida'))->toBeTrue();
    // A resposta devolve o código que o próprio jogador enviou (aqui, a solução): só o resto é conferido.
    semSegredosNem($ok->getContent(), 'tentativa aprovada', comSolucao: false);
    expect(array_intersect(chavesDe($ok->json()), CHAVES_PROIBIDAS))->toBe([]);

    $this->postJson('/tarefas/asm-2/pistas');
    $this->postJson('/tarefas/asm-2/pistas');
    $pista = $this->postJson('/tarefas/asm-2/pistas');
    expect(array_intersect(chavesDe($pista->json()), CHAVES_PROIBIDAS))->toBe([]);

    $guia = $this->getJson('/guias/asm');
    expect(array_intersect(chavesDe($guia->json()), CHAVES_PROIBIDAS))->toBe([]);
});

it('nem o erro 500 em JSON, na tentativa ou na página, traz a mensagem, o SQL, o caminho ou o segredo', function () {
    config(['app.debug' => false, 'hello.corretores' => [1 => SegCorretorQueQuebra::class]]);
    segComo(segJogador());

    $respostas = [
        $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'q1']),
        $this->withHeaders(['X-Inertia' => 'true'])->post('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'q2']),
    ];
    $this->flushHeaders();
    Route::get('/quebra-json', fn () => throw new QueryException('pgsql', 'select * from jogadores', [], new RuntimeException('SEGREDO-INTERNO-9981')));
    $respostas[] = $this->getJson('/quebra-json');
    $respostas[] = $this->get('/quebra-json');

    foreach ($respostas as $r) {
        $corpo = $r->getContent();
        foreach (['SEGREDO-INTERNO', 'SEGREDO-DE-BANCO', 'select *', 'jogadores', 'vendor/', '/app/', 'Stack trace', 'RuntimeException', 'QueryException', 'base_path', 'trace', 'file'] as $proibido) {
            expect(stripos($corpo, $proibido))->toBeFalse("o erro {$r->getStatusCode()} vazou '{$proibido}'");
        }
        semSegredosNem($corpo, 'erro '.$r->getStatusCode());
    }
    expect($respostas[0]->getStatusCode())->toBeIn([500, 201, 200]);
});

it('o ranking e o perfil nunca trazem e-mail, senha, nome verdadeiro, código enviado, solução nem fim', function () {
    $j = Jogador::create(['apelido' => 'ana', 'nome' => 'Ana Verdadeira', 'email' => 'ana@exemplo.com.br', 'password' => 'senha-forte-123']);
    Tentativa::create(['jogador_id' => $j->id, 'tarefa' => 'asm-1', 'chave' => 'z', 'codigo' => 'CODIGO-PRIVADO-55']);
    Progresso::create(['jogador_id' => $j->id, 'tarefa' => 'asm-1', 'concluida_em' => now(), 'pontos' => 100]);

    foreach (['/ranking', '/jogador/ana'] as $url) {
        $corpo = $this->get($url)->getContent();
        foreach (['ana@exemplo', 'Verdadeira', 'senha-forte', 'CODIGO-PRIVADO', 'password', 'email', 'remember_token'] as $proibido) {
            expect($corpo)->not->toContain($proibido);
        }
    }
});

it('a prop do escritório não carrega nada escondido', function () {
    // Marcadores únicos plantados num arquivo de escritório: campos fora do contrato nunca chegam ao navegador.
    $d = json_decode((string) file_get_contents(base_path('docs/escritorios/1985.json')), true);
    $d['anotacao_interna'] = 'MARCADOR-ESCRITORIO-TOPO-4242';
    $d['objetos'][0]['nota_do_autor'] = 'MARCADOR-ESCRITORIO-OBJETO-4242';
    $d['porta']['rascunho'] = 'MARCADOR-ESCRITORIO-PORTA-4242';
    $pasta = sys_get_temp_dir().'/escritorio-vazamento-'.uniqid();
    mkdir($pasta);
    file_put_contents("{$pasta}/1985.json", json_encode($d));
    register_shutdown_function(function () use ($pasta) {
        array_map('unlink', glob("{$pasta}/*") ?: []);
        @rmdir($pasta);
    });
    config(['hello.escritorio' => true, 'hello.escritorio_pasta' => $pasta]);

    $jogador = segJogador('ana');
    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'concluida_em' => now(), 'pontos' => 100]);
    segComo($jogador);

    $r = $this->get('/fase/1')->assertOk();
    $props = $r->viewData('page')['props'];
    expect($props['escritorio'])->not->toBeNull();

    $corpo = $r->getContent();
    expect($corpo)->not->toContain('MARCADOR-ESCRITORIO');
    semSegredosNem(json_encode($props['escritorio'], JSON_UNESCAPED_UNICODE), 'a prop escritorio');
    expect(array_intersect(chavesDe($props['escritorio']), CHAVES_PROIBIDAS))->toBe([]);
    // Nem a solução, nem o `fim`, nem os testes, nem as pistas: o escritório é cena e texto de cena.
    expect(array_intersect(chavesDe($props['escritorio']), ['solucao', 'solucao_comentada', 'pista', 'pistas', 'dica', 'dicas', 'codigo', 'code', 'fim', 'testes', 'restricoes', 'hl']))->toBe([]);
});

it('o /status ampliado do escritório não carrega jogador, objeto nem segredo', function () {
    config([
        'hello.escritorio' => true,
        'hello.fases_ativas' => [1, 2, 3, 4, 5, 6],
        'database.connections.pgsql.password' => 'senha-do-jogo-vazamento',
        'database.connections.descartavel.password' => 'senha-descartavel-vazamento',
    ]);
    app()->instance(ServicosDoStatus::class, new class extends ServicosDoStatus
    {
        protected function sondar(): bool
        {
            return false;
        }
    });

    // Seis jogadores com marcos na fase 6, para o número aparecer de verdade (abaixo de 5 ele sai nulo).
    $ids = [];
    foreach (range(1, 6) as $i) {
        $j = Jogador::create(['apelido' => "vazamento-nome-{$i}", 'email' => "vazamento-{$i}@exemplo.com.br", 'password' => 'senha-vazamento-xyz']);
        $ids[] = $j->id;
        foreach (['obj-neide-secreta', 'obj-pordentro'] as $objeto) {
            MarcoDoEscritorio::create(['jogador_id' => $j->id, 'fase' => 6, 'objeto' => $objeto, 'visitas' => 7, 'primeira_em' => now()]);
        }
    }

    $this->post('/visitante')->assertRedirect();
    $html = (string) $this->get('/status')->assertOk()->getContent();
    $pagina = $this->get('/status')->viewData('page');
    $props = $pagina['props'];
    // O mesmo conteúdo pelo caminho do Inertia (JSON), que é o que o navegador pede nas visitas seguintes.
    $json = $this->withHeaders(['X-Inertia' => 'true', 'X-Inertia-Version' => (string) $pagina['version']])->get('/status');

    foreach ([$html, (string) $json->getContent()] as $corpo) {
        foreach (['vazamento-nome-', 'vazamento-1@exemplo', 'senha-vazamento-xyz', 'obj-neide-secreta', 'obj-pordentro', 'senha-do-jogo-vazamento', 'senha-descartavel-vazamento', '"jogador_id"', '"objeto"'] as $proibido) {
            expect($corpo)->not->toContain($proibido);
        }
        if ((string) config('app.key') !== '') {
            expect($corpo)->not->toContain((string) config('app.key'));
        }
        semSegredosNem($corpo, '/status');
    }

    // A lista de chaves é fixa: o bloco novo só tem número da fase, ano, visitas e jogadores.
    expect($props['escritorio'])->toHaveKey('fases')->and(array_keys($props['escritorio']))->toBe(['fases']);
    foreach ($props['escritorio']['fases'] as $linha) {
        expect(array_keys($linha))->toBe(['numero', 'ano', 'visitas', 'jogadores']);
    }
    expect(collect($props['escritorio']['fases'])->firstWhere('numero', 6))->toBe(['numero' => 6, 'ano' => 2026, 'visitas' => 84, 'jogadores' => 6]);
    expect(array_intersect(chavesDe($props), [...CHAVES_PROIBIDAS, 'jogador_id', 'objeto', 'ip', 'email', 'apelido', 'password', 'codigo']))->toBe([]);
    foreach ($ids as $id) {
        expect(json_encode($props['escritorio']))->not->toContain("\"id\":{$id}");
    }
});
