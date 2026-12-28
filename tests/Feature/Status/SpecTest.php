<?php

use App\Status\Spec\FolhaDeSpec;
use App\Status\Spec\NumerosDoSpec;
use Inertia\Testing\AssertableInertia;

/** Aponta o arquivo de números para um temporário, para o teste não mexer em public/. */
function specNumerosEm(?string $conteudo): string
{
    $caminho = sys_get_temp_dir().'/spec-numeros-'.bin2hex(random_bytes(4)).'.json';
    if ($conteudo !== null) {
        file_put_contents($caminho, $conteudo);
    }
    app()->instance(NumerosDoSpec::class, new NumerosDoSpec($caminho));

    return $caminho;
}

afterEach(function () {
    foreach (glob(sys_get_temp_dir().'/spec-numeros-*.json') ?: [] as $arquivo) {
        @unlink($arquivo);
    }
});

it('abre sem login e sem jogador, com a página Spec', function () {
    specNumerosEm(null);

    $this->get('/spec')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $p) => $p->component('Spec'));

    $this->assertGuest();
});

it('lista as 9 linhas da tabela Segurança de docs/estrutura.md, com os mesmos riscos e na mesma ordem', function () {
    specNumerosEm(null);

    $estrutura = file_get_contents(base_path('docs/estrutura.md'));
    preg_match('/## Segurança\n(.*?)\n## /s', $estrutura, $secao);
    preg_match_all('/^\| (?!Risco|---)(.+?) \| /m', $secao[1], $riscos);

    $this->get('/spec')->assertInertia(fn (AssertableInertia $p) => $p
        ->has('protecoes', 9)
        ->where('protecoes', collect($riscos[1])->values()->map(fn ($risco, $i) => [
            'linha' => $i + 1,
            'risco' => $risco,
            'regra' => FolhaDeSpec::protecoes()[$i]['regra'],
            'teste' => FolhaDeSpec::protecoes()[$i]['teste'],
        ])->all()));
});

it('cada teste citado existe: o arquivo está em tests/ e tem o título exato', function () {
    specNumerosEm(null);

    foreach (FolhaDeSpec::protecoes() as $protecao) {
        $arquivo = base_path($protecao['teste']['arquivo']);
        expect(is_file($arquivo))->toBeTrue("{$protecao['teste']['arquivo']} não existe");
        expect(str_contains(file_get_contents($arquivo), "'{$protecao['teste']['titulo']}'"))
            ->toBeTrue("o teste da linha {$protecao['linha']} não existe em {$protecao['teste']['arquivo']}");
    }
});

it('os títulos citados na folha são os mesmos que docs/seguranca.md aponta para a linha', function () {
    $doc = file_get_contents(base_path('docs/seguranca.md'));

    foreach (FolhaDeSpec::protecoes() as $protecao) {
        expect($doc)->toContain("`{$protecao['teste']['arquivo']}` › «{$protecao['teste']['titulo']}»");
    }
});

it('o rodapé de números vem do arquivo gerado; sem arquivo, a folha sai sem ele', function () {
    specNumerosEm(json_encode(['testes_php' => 12, 'testes_front' => 34, 'checagens' => 2]));

    $this->get('/spec')->assertInertia(fn (AssertableInertia $p) => $p
        ->where('numeros', ['testes_php' => 12, 'testes_front' => 34, 'checagens' => 2]));

    specNumerosEm(null);

    $this->get('/spec')->assertInertia(fn (AssertableInertia $p) => $p->where('numeros', null));
});

it('zero testes não vira número na folha: a conta some e as checagens ficam', function () {
    specNumerosEm(json_encode(['testes_php' => 0, 'testes_front' => 0, 'checagens' => 3]));

    $this->get('/spec')->assertInertia(fn (AssertableInertia $p) => $p
        ->where('numeros', ['checagens' => 3]));
});

it('arquivo de números torto ou com valor errado é ignorado, sem quebrar a página', function (?string $conteudo) {
    specNumerosEm($conteudo);

    $this->get('/spec')->assertOk()->assertInertia(fn (AssertableInertia $p) => $p->where('numeros', null));
})->with([
    'JSON quebrado' => ['{não é json'],
    'lista em vez de objeto' => ['[1, 2, 3]'],
    'valor que não é número' => ['{"testes_php": "muitos"}'],
    'número negativo' => ['{"testes_php": -4}'],
]);

it('limite de pedidos: a folha para no 31º pedido do minuto do mesmo IP, com 429, como o status', function () {
    specNumerosEm(null);
    $ip = ['REMOTE_ADDR' => '198.51.100.44'];

    for ($i = 0; $i < 30; $i++) {
        $this->withServerVariables($ip)->get('/spec')->assertOk();
    }

    $this->withServerVariables($ip)->get('/spec')->assertStatus(429);
});
