<?php

it('tem um arquivo de cena registrado para cada viagem 1 a 5', function () {
    $registro = file_get_contents(base_path('resources/js/cutscenes/cenas.ts'));

    foreach (range(1, 5) as $n) {
        expect($registro)->toMatch("/^\s+{$n}: \w+,$/m");
    }
});
