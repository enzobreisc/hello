<?php

use App\Escritorio\CarregadorDeEscritorio;
use App\Escritorio\Catalogo;

/**
 * O contrato de docs/escritorios/<ano>.json, conferido contra os arquivos reais do jogo: as mensagens da mesa
 * (docs/mensagens) e os pontos do plano (docs/v2/escritorios/<ano>.md). Escritório novo entra na varredura sozinho.
 */
function arquivosDeEscritorio(): array
{
    return glob(base_path('docs/escritorios/*.json')) ?: [];
}

function mensagensDaFase(int $fase): array
{
    $prefixos = [1 => 'asm', 2 => 'c', 3 => 'php', 4 => 'sql', 5 => 'js', 6 => 'md'];
    $mensagens = [];
    foreach (glob(base_path("docs/mensagens/{$prefixos[$fase]}-*.json")) ?: [] as $arquivo) {
        foreach (json_decode((string) file_get_contents($arquivo), true) as $m) {
            $mensagens[] = $m;
        }
    }

    return $mensagens;
}

it('todo arquivo em docs/escritorios está dentro do contrato', function () {
    expect(arquivosDeEscritorio())->not->toBeEmpty();
    foreach (arquivosDeEscritorio() as $arquivo) {
        $d = json_decode((string) file_get_contents($arquivo), true);
        expect(CarregadorDeEscritorio::validar($d, (int) basename($arquivo, '.json')))->toBe([], basename($arquivo));
        expect(filesize($arquivo))->toBeLessThanOrEqual(CarregadorDeEscritorio::MAX_BYTES);
    }
});

it('1985 tem os 14 pontos do plano, na ordem e com os mesmos tipos', function () {
    $d = json_decode((string) file_get_contents(base_path('docs/escritorios/1985.json')), true);

    $esperado = [1 => 'editor', 2 => 'canal', 3 => 'canal', 4 => 'canal', 5 => 'saida', 6 => 'guia', 7 => 'segredo', 8 => 'calendario', 9 => 'porta', 10 => 'npc', 11 => 'npc', 12 => 'npc', 13 => 'lembranca', 14 => 'passeio'];
    $real = [];
    foreach ($d['objetos'] as $o) {
        $real[$o['numero']] = $o['tipo'];
    }
    ksort($real);
    expect($real)->toBe($esperado);

    // O plano (docs/v2/escritorios/1985.md) e o contrato falam dos mesmos pontos.
    $plano = (string) file_get_contents(base_path('docs/v2/escritorios/1985.md'));
    preg_match_all('/^\| (\d+) \| .+? \| `(\w+)`/m', $plano, $linhas, PREG_SET_ORDER);
    $doPlano = [];
    foreach ($linhas as [, $n, $tipo]) {
        $doPlano[(int) $n] = $tipo;
    }
    // Único desvio: o plano chama a porta de `calendario (saída)`; o contrato dá a ela o tipo próprio `porta`.
    $esperadoNoPlano = $esperado;
    $esperadoNoPlano[9] = 'calendario';
    expect($doPlano)->toBe($esperadoNoPlano);
});

it('cada canal e remetente das mensagens da fase tem exatamente um objeto, e todo objeto de canal tem mensagem', function () {
    foreach (arquivosDeEscritorio() as $arquivo) {
        $d = json_decode((string) file_get_contents($arquivo), true);
        $dosObjetos = [];
        foreach ($d['objetos'] as $o) {
            if ($o['tipo'] === 'canal') {
                foreach ($o['de'] as $de) {
                    $dosObjetos["{$o['canal']}/{$de}"][] = $o['id'];
                }
            }
        }
        $dasMensagens = [];
        foreach (mensagensDaFase($d['fase']) as $m) {
            if ($m['de']['id'] !== 'voce') {
                $dasMensagens["{$m['canal']}/{$m['de']['id']}"] = true;
            }
        }

        foreach (array_keys($dasMensagens) as $par) {
            expect($dosObjetos[$par] ?? [])->toHaveCount(1, "{$d['ano']}: o par {$par} das mensagens precisa de exatamente um objeto");
        }
        foreach ($dosObjetos as $par => $ids) {
            expect($dasMensagens)->toHaveKey($par, "{$d['ano']}: {$ids[0]} aponta para {$par}, que nenhuma mensagem usa");
        }
    }
});

it('a mensagem de fechamento da porta existe, é de remetente e é a última tarefa da fase', function () {
    foreach (arquivosDeEscritorio() as $arquivo) {
        $d = json_decode((string) file_get_contents($arquivo), true);
        $achada = collect(mensagensDaFase($d['fase']))->firstWhere('id', $d['porta']['fechamento']);

        expect($achada)->not->toBeNull("{$d['ano']}: porta.fechamento não é uma mensagem real")
            ->and($achada['de']['id'])->not->toBe('voce')
            ->and($achada['etapa'])->toBeNull()
            ->and($achada['tipo'])->toBe('elogio');
    }
});

it('os remetentes dos NPCs que abrem conversa são remetentes reais da fase', function () {
    foreach (arquivosDeEscritorio() as $arquivo) {
        $d = json_decode((string) file_get_contents($arquivo), true);
        $remetentes = collect(mensagensDaFase($d['fase']))->map(fn ($m) => $m['de']['id'])->unique()->all();
        foreach ($d['npcs'] as $npc) {
            if ($npc['remetente'] ?? null) {
                expect(in_array($npc['remetente'], $remetentes, true))->toBeTrue("{$d['ano']}: o NPC {$npc['id']} não escreve nenhuma mensagem");
            }
        }
    }
});

it('texto com marcação é recusado', function (string $texto) {
    $d = json_decode((string) file_get_contents(base_path('docs/escritorios/1985.json')), true);
    $d['npcs'][0]['bordao'] = $texto;
    $d['objetos'][3]['descricao'] = $texto;
    $d['segredo']['falas'][0] = $texto;

    $erros = implode(' | ', CarregadorDeEscritorio::validar($d, 1985));
    expect($erros)->toContain('npc')->and($erros)->toContain('em npcs.0.bordao')->and($erros)->toContain('em objetos.3.descricao')->and($erros)->toContain('em segredo.falas.0');
})->with([
    'img com onerror' => ['<img src=x onerror=alert(1)>'],
    'script' => ['<script>alert(1)</script>'],
    'só o sinal de maior' => ['a > b'],
    'javascript:' => ['clique em javascript:alert(1)'],
    'javascript: em maiúsculas' => ['JavaScript:void(0)'],
    'travessão' => ['isso — não pode'],
    'emoji' => ["tem emoji \u{1F600}"],
]);

it('NPC não tem campo de pista nem código', function (string $campo) {
    $d = json_decode((string) file_get_contents(base_path('docs/escritorios/1985.json')), true);
    $d['npcs'][0][$campo] = 'MOV AX, BX';

    $erros = implode(' | ', CarregadorDeEscritorio::validar($d, 1985));
    expect($erros)->toContain("npcs.0.{$campo}")->and($erros)->toContain('npc naldo tem campo fora do contrato');
})->with(['pista', 'pistas', 'dica', 'solucao', 'codigo', 'testes', 'fim']);

it('pista, solução ou código em qualquer lugar do arquivo é recusado', function () {
    $d = json_decode((string) file_get_contents(base_path('docs/escritorios/1985.json')), true);
    $d['objetos'][4]['solucao'] = 'ADD AX, BX';
    $d['porta']['codigo'] = 'x';

    $erros = implode(' | ', CarregadorDeEscritorio::validar($d, 1985));
    expect($erros)->toContain('objetos.4.solucao')->and($erros)->toContain('porta.codigo');
});

it('os textos de cena de 1985 não trazem dica de solução nem instrução ao jogador sobre o código', function () {
    $d = json_decode((string) file_get_contents(base_path('docs/escritorios/1985.json')), true);
    $textos = json_encode([$d['npcs'], $d['segredo'], $d['lembranca'], $d['porta']], JSON_UNESCAPED_UNICODE);

    // Registradores e instruções do Assembly nunca aparecem na fala de um NPC: a dica de verdade é o botão de pistas.
    expect($textos)->not->toMatch('/\b(MOV|ADD|SUB|INC|DEC|JMP|PUSH|POP|CMP|LOOP|INT)\b|\b[ABCD]X\b/');
});

// E9 de docs/v2/arquitetura.md. A arte do escritório não é arquivo SVG de fora: são componentes React em
// resources/js/escritorio. Então a varredura é no código-fonte, sem os comentários e sem os testes.
it('o código do escritório não tem script, HTML cru, foreignObject nem recurso externo', function () {
    $proibidos = [
        '/<script/i' => '<script>',
        '/dangerouslySetInnerHTML|\binnerHTML\b|insertAdjacentHTML/' => 'HTML cru',
        '/foreignObject/i' => 'foreignObject',
        '/javascript:/i' => 'javascript:',
        '/\beval\s*\(|new\s+Function\s*\(/' => 'eval',
        '/(?:xlink:)?\bhref\s*=\s*["\'{`]*\s*(?:https?:)?\/\//i' => 'href externo',
        '/\bsrc\s*=\s*["\'{`]*\s*(?:https?:)?\/\//i' => 'src externo',
        '/url\(\s*["\']?(?:https?:)?\/\//i' => 'url() externa',
    ];

    $fontes = collect(new RecursiveIteratorIterator(new RecursiveDirectoryIterator(base_path('resources/js/escritorio'), FilesystemIterator::SKIP_DOTS)))
        ->map(fn ($f) => $f->getPathname())
        ->filter(fn ($c) => preg_match('/\.(tsx?|css)$/', $c) && ! preg_match('/\.test\.tsx?$/', $c))
        ->values();
    expect($fontes->count())->toBeGreaterThan(20);

    foreach ($fontes as $caminho) {
        $codigo = (string) file_get_contents($caminho);
        $codigo = preg_replace(['#/\*.*?\*/#s', '#(?<![:"\'`])//[^\n]*#'], '', $codigo);
        foreach ($proibidos as $padrao => $nome) {
            expect(preg_match($padrao, $codigo))->toBe(0, "{$caminho} tem {$nome}");
        }
    }

    // A arte é só desenho: nenhum evento embutido nos arquivos de Arte (os botões ficam em Cena e Janela).
    foreach ($fontes->filter(fn ($c) => str_contains(basename($c), 'Arte')) as $caminho) {
        expect(preg_match('/\bon[A-Z][A-Za-z]*\s*=/', (string) file_get_contents($caminho)))->toBe(0, "{$caminho} tem evento embutido");
    }
});

it('todo escritório tem o objeto do Hello (Passeio) uma vez só, e as seis tarefas da trilha têm roteiro em docs/passeio', function () {
    foreach (arquivosDeEscritorio() as $arquivo) {
        $d = json_decode((string) file_get_contents($arquivo), true);
        $hellos = array_values(array_filter($d['objetos'], fn ($o) => $o['tipo'] === 'passeio'));
        expect($hellos)->toHaveCount(1, basename($arquivo));
        expect($hellos[0]['id'])->toBe('obj-passeio');
    }
    foreach (config('hello.passeio.trilha') as $id) {
        expect(is_file(base_path("docs/passeio/{$id}.json")))->toBeTrue($id);
    }
});

it('os ids que o cliente pode marcar (prop marcaveis) são os do servidor, e só a lembrança e o por dentro ficam de fora', function () {
    foreach (arquivosDeEscritorio() as $arquivo) {
        $d = json_decode((string) file_get_contents($arquivo), true);
        $aceitos = Catalogo::de((int) $d['fase']);
        foreach ($d['objetos'] as $o) {
            $id = preg_replace('/^obj-/', '', $o['id']);
            if (in_array($o['tipo'], ['lembranca', 'pordentro'], true)) {
                expect($aceitos)->not->toContain($id);
            } else {
                expect($aceitos)->toContain($id);
            }
        }
    }
});
