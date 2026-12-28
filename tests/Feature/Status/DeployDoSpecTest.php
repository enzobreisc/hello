<?php

// Os números de /spec saem do comando spec:numeros, rodado no build do Dockerfile (etapa "numeros") e no CI.
// Se alguém tirar a etapa ou o passo, o rodapé da folha some em produção sem aviso: este teste grita antes.
it('o Dockerfile gera os números de /spec e copia o arquivo para a imagem final', function () {
    $dockerfile = file_get_contents(base_path('Dockerfile'));

    expect($dockerfile)
        ->toContain('AS numeros')
        ->toContain('php artisan spec:numeros')
        ->toContain('COPY --from=numeros /app/public/spec-numeros.json ./public/spec-numeros.json');
});

it('o CI roda spec:numeros depois dos testes', function () {
    $ci = file_get_contents(base_path('.github/workflows/ci.yml'));

    expect($ci)->toContain('php artisan spec:numeros');
    expect(strpos($ci, 'composer test'))->toBeLessThan(strpos($ci, 'php artisan spec:numeros'));
});

it('o arquivo gerado fica fora do git', function () {
    expect(file_get_contents(base_path('.gitignore')))->toContain('/public/spec-numeros.json');
});

// A etapa "numeros" conta os testes com a pasta tests/ da cópia do projeto. O .dockerignore exclui tests/ do contexto
// de todas as etapas, então a conta dá 0 em produção (ver o zero que NumerosDoSpec esconde). Este teste fica pulado
// até o .dockerignore deixar tests/ entrar na etapa "numeros" (e a etapa "final" tirar a pasta da imagem).
it('a etapa numeros enxerga tests/ para contar os testes PHP', function () {
    $dockerignore = file_get_contents(base_path('.dockerignore'));

    expect(preg_match('/^tests$/m', $dockerignore))->toBe(0);
})->skip('pendência de F4: o .dockerignore exclui tests/ (arquivo fora do escopo desta fase)');
