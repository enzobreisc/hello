<?php

use App\Contas\Apelido;
use App\Contas\FiltroDeApelidos;

describe('filtro de palavrões nos apelidos', function () {
    it('barra o óbvio, com número no lugar de letra, letra repetida, acento e separador', function (string $apelido) {
        expect(FiltroDeApelidos::ofensivo($apelido))->toBeTrue($apelido);
    })->with([
        'porra', 'PORRA', 'porrraaa', 'p0rr4', 'c4r4lh0', 'dev_caralho', 'xx-merda-xx', 'merdinha', 'fdp', 'f_d_p', 'foda-se',
        'arrombado', 'v1ad0', 'cu', 'dev_cu', 'cu-de-cana', 'puta', 'puta_dev', 'pqp', 'krl', 'pau-no-c', 'hitler88', 'otário',
    ]);

    it('não barra palavra inocente que contém uma curta', function (string $apelido) {
        expect(FiltroDeApelidos::ofensivo($apelido))->toBeFalse($apelido);
    })->with([
        'cuscuz', 'computador', 'picanha', 'carola', 'pauta', 'escuta', 'disputa', 'reputacao', 'curso', 'acucar', 'bichano',
        'pintor', 'ana', 'dev_maria', 'zilda1985', 'marlene', 'tania', 'gustavo', 'assembly', 'sql_ninja', 'cornucopia',
        'enviado', 'desviado', 'aviador', 'corporativo', 'temporada', 'temporario', 'porao', 'notario', 'pinto', 'joao_pinto',
        'vianna', 'deviado', 'otaria',
    ]);

    it('o apelido ofensivo leva a mesma mensagem neutra de um nome reservado', function () {
        expect(Apelido::erro('p0rr4'))->toBe(Apelido::erro('admin'))->toBe('Este apelido não pode ser usado. Escolha outro.');
    });
});
