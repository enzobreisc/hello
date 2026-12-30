<?php

use Symfony\Component\Yaml\Yaml;

/**
 * O CI é uma proteção da cadeia de suprimentos: se alguém apagar a auditoria de dependências ou a varredura de segredos
 * do workflow, a build local derruba (no estilo de TabelaDeSegurancaTest, que lê docs/seguranca.md).
 */
function workflowDoCi(): array
{
    return Yaml::parse((string) file_get_contents(base_path('.github/workflows/ci.yml')));
}

/** @return list<string> todos os comandos e ações de um job, em texto */
function etapasDoJob(array $workflow, string $job): array
{
    $saida = [];
    foreach ($workflow['jobs'][$job]['steps'] ?? [] as $etapa) {
        $saida[] = trim((string) ($etapa['run'] ?? '').' '.(string) ($etapa['uses'] ?? ''));
    }

    return $saida;
}

it('o CI roda composer audit e falha em gravidade alta (só ignora baixa e média)', function () {
    $etapas = implode("\n", etapasDoJob(workflowDoCi(), 'seguranca'));

    expect($etapas)->toContain('composer audit')->toContain('--locked')
        ->toContain('--ignore-severity=low')->toContain('--ignore-severity=medium')
        ->not->toContain('--ignore-severity=high')->not->toContain('--ignore-severity=critical')->not->toContain('|| true');
});

it('o CI roda npm audit com --audit-level=high (ou mais baixo)', function () {
    $etapas = implode("\n", etapasDoJob(workflowDoCi(), 'seguranca'));

    expect($etapas)->toMatch('/npm audit\s+--audit-level=(high|moderate|low)\b/')->not->toContain('|| true');
});

it('o CI varre segredos com gitleaks, no histórico inteiro', function () {
    $workflow = workflowDoCi();

    expect(implode("\n", etapasDoJob($workflow, 'seguranca')))->toContain('gitleaks/gitleaks-action');

    $checkout = collect($workflow['jobs']['seguranca']['steps'])->first(fn ($e) => str_starts_with((string) ($e['uses'] ?? ''), 'actions/checkout'));
    expect($checkout['with']['fetch-depth'] ?? null)->toBe(0);
});

it('nenhuma etapa de segurança aceita falha (continue-on-error)', function () {
    foreach (workflowDoCi()['jobs']['seguranca']['steps'] as $etapa) {
        expect($etapa['continue-on-error'] ?? false)->toBeFalse(json_encode($etapa));
    }
    expect(workflowDoCi()['jobs']['seguranca']['continue-on-error'] ?? false)->toBeFalse();
});

it('o workflow roda em todo pull request e em todo push na main', function () {
    $quando = workflowDoCi()['on'] ?? workflowDoCi()[true] ?? [];

    expect($quando)->toHaveKey('pull_request')->and($quando['push']['branches'])->toContain('main');
});

it('as regras do gitleaks só liberam arquivos de teste com chave falsa, nunca um padrão de texto', function () {
    $toml = (string) file_get_contents(base_path('.gitleaks.toml'));

    expect($toml)->toContain('useDefault = true');
    preg_match_all("/'''([^']+)'''/", $toml, $m);
    expect($m[1])->not->toBeEmpty();
    foreach ($m[1] as $caminho) {
        expect($caminho)->toStartWith('tests/');
    }
    expect($toml)->not->toContain('regexes')->not->toContain('stopwords');
});

it('o composer.lock não tem aviso de gravidade alta (o mesmo que o CI roda)', function () {
    $lock = json_decode((string) file_get_contents(base_path('composer.lock')), true);
    // egulias/email-validator <= 4.0.5 tem dois avisos de gravidade alta (E-mail com CRLF e CPU quadrática): precisa ser 4.0.6 ou mais.
    foreach ($lock['packages'] as $pacote) {
        if ($pacote['name'] === 'egulias/email-validator') {
            expect(version_compare(ltrim($pacote['version'], 'v'), '4.0.6', '>='))->toBeTrue();
        }
    }
});
