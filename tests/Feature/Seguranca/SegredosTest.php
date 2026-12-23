<?php

use Symfony\Component\Finder\Finder;

/**
 * Nenhum segredo no repositório: nem chave de API, nem chave privada, nem senha em endereço de banco, nem arquivo
 * `.env` rastreado. Os arquivos de teste que escrevem chaves FALSAS de propósito (para provar que o filtro de saída
 * do agente as esconde) ficam em uma lista pequena e explícita: qualquer outro arquivo com cara de chave falha.
 */
const PADROES_DE_SEGREDO = [
    'chave do Groq' => '/\bgsk_[A-Za-z0-9]{20,}/',
    'chave de API estilo sk-' => '/\bsk-[A-Za-z0-9_-]{20,}/',
    'token do GitHub' => '/\b(ghp|gho|ghs|ghu)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{20,}/',
    'chave da AWS' => '/\bAKIA[0-9A-Z]{16}\b/',
    'chave do Google' => '/\bAIza[0-9A-Za-z_-]{30,}/',
    'token do Slack' => '/\bxox[bpas]-[0-9A-Za-z-]{10,}/',
    'chave privada' => '/-----BEGIN [A-Z ]*PRIVATE KEY-----\s*[A-Za-z0-9+\/=]{20,}/',
    'APP_KEY preenchida' => '/^\s*APP_KEY=base64:[A-Za-z0-9+\/=]{20,}/m',
    'chave de API preenchida no .env' => '/^\s*(GROQ_API_KEY|OPENAI_API_KEY|ANTHROPIC_API_KEY|AI_API_KEY)=\S{8,}/m',
    'senha em endereço de banco' => '/\b(postgres(ql)?|mysql|redis):\/\/[^:\s\/@]+:[^@\s]{3,}@/',
];

/** Arquivos que contêm chaves falsas de propósito (testes do filtro de saída do agente). */
const ARQUIVOS_COM_CHAVE_FALSA = [
    'tests/Unit/Agentes/FerramentasTest.php',
    'tests/Feature/Seguranca/SegredosTest.php',
];

/** @return list<string> */
function arquivosDoRepositorio(): array
{
    $achados = (new Finder)->in(base_path())->files()->ignoreDotFiles(false)->ignoreVCSIgnored(true)
        ->exclude(['vendor', 'node_modules', 'storage', 'bootstrap/cache', 'public/build'])
        ->notPath('.git')->notName('*.woff2')->notName('*.png')->notName('*.jpg')->notName('*.ico')->notName('*.lock')->notName('package-lock.json')
        ->size('< 2M');

    $lista = [];
    foreach ($achados as $arquivo) {
        $lista[] = $arquivo->getRelativePathname();
    }

    return $lista;
}

it('a varredura enxerga o repositório (se não achar arquivos, não prova nada)', function () {
    $arquivos = arquivosDoRepositorio();

    expect(count($arquivos))->toBeGreaterThan(200)->and($arquivos)->toContain('composer.json', 'routes/web.php', '.env.example');
});

it('nenhum arquivo do repositório tem cara de chave, token, senha de banco ou chave privada', function () {
    foreach (arquivosDoRepositorio() as $relativo) {
        if (in_array($relativo, ARQUIVOS_COM_CHAVE_FALSA, true)) {
            continue;
        }
        $texto = (string) file_get_contents(base_path($relativo));
        foreach (PADROES_DE_SEGREDO as $nome => $padrao) {
            expect(preg_match($padrao, $texto))->toBe(0, "{$relativo} parece ter um segredo ({$nome})");
        }
    }
});

it('o detector funciona: reconhece chaves de verdade e ignora texto comum', function () {
    $falsas = [
        'chave do Groq' => 'x = "gsk_'.str_repeat('a1B2', 8).'"',
        'chave da AWS' => 'AKIA'.str_repeat('A1', 8),
        'chave privada' => "-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEAxxxxxxxxxxxxxxxxxxxx",
        'APP_KEY preenchida' => 'APP_KEY=base64:'.str_repeat('Ab3d', 11),
        'senha em endereço de banco' => 'DATABASE_URL=postgres://admin:umasenhaboa@db.exemplo.com/jogo',
        'chave de API preenchida no .env' => "GROQ_API_KEY=abcdefghijkl\n",
    ];
    foreach ($falsas as $nome => $texto) {
        expect(preg_match(PADROES_DE_SEGREDO[$nome], $texto))->toBe(1, "o detector não achou: {$nome}");
    }
    foreach (['GROQ_API_KEY=', 'APP_KEY=', 'a chave de acesso fica no .env (nunca no git)', 'postgres://localhost/hello'] as $limpo) {
        foreach (PADROES_DE_SEGREDO as $nome => $padrao) {
            expect(preg_match($padrao, $limpo))->toBe(0, "falso alarme em '{$limpo}' ({$nome})");
        }
    }
});

it('o .gitignore protege .env, chaves e credenciais, e o .env.example continua versionado', function () {
    $linhas = array_map('trim', file(base_path('.gitignore'), FILE_IGNORE_NEW_LINES));

    foreach (['.env', '.env.*', '!.env.example', '*.pem', '*.key', '*.p12', 'auth.json', '*.sqlite'] as $regra) {
        expect(in_array($regra, $linhas, true))->toBeTrue(".gitignore sem a regra {$regra}");
    }
});

it('o .env.example não traz chave nenhuma preenchida', function () {
    $texto = (string) file_get_contents(base_path('.env.example'));

    foreach (['APP_KEY', 'GROQ_API_KEY', 'AI_API_KEY'] as $chave) {
        expect(preg_match('/^'.$chave.'=\S+/m', $texto))->toBe(0, "{$chave} está preenchida no .env.example");
    }
});

it('nenhum .env, chave ou credencial está rastreado pelo git', function () {
    if (! is_dir(base_path('.git')) && ! is_file(base_path('.git'))) {
        $this->markTestSkipped('sem repositório git aqui');
    }
    $rastreados = array_filter(explode("\n", (string) shell_exec('cd '.escapeshellarg(base_path()).' && git ls-files 2>/dev/null')));
    if ($rastreados === []) {
        $this->markTestSkipped('git indisponível');
    }

    $perigosos = array_filter($rastreados, fn ($a) => preg_match('/(^|\/)\.env($|\.(?!example$))|\.(pem|key|p12|pfx|sqlite)$|(^|\/)(id_rsa|id_ed25519|auth\.json|credentials\.json)$/', $a) === 1);

    expect(array_values($perigosos))->toBe([]);
});
