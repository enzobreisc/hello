<?php

it('hospeda as fontes no projeto, sem CDN', function () {
    $css = file_get_contents(base_path('resources/js/tema/fontes.css'));

    expect($css)->not->toMatch('#https?://#');
    preg_match_all("#url\('/fontes/([^']+)'\)#", $css, $m);
    expect($m[1])->toHaveCount(8);
    foreach ($m[1] as $arquivo) {
        expect(public_path("fontes/{$arquivo}"))->toBeFile();
    }
    foreach (['Space Grotesk', 'IBM Plex Mono', 'VT323'] as $familia) {
        expect($css)->toContain("font-family: '{$familia}'");
    }
});

it('o tema carrega o arquivo de fontes', function () {
    expect(file_get_contents(base_path('resources/js/tema/tema.css')))->toContain("@import './fontes.css'");
});
