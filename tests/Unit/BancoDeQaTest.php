<?php

use App\Support\BancoDeQa;

describe('banco da QA de navegador', function () {
    it('é o banco do jogo com _qa no fim', function () {
        expect(BancoDeQa::nome('hello'))->toBe('hello_qa')
            ->and(BancoDeQa::nome('hello_qa'))->toBe('hello_qa');
    });

    it('recusa qualquer banco que não seja de QA: recriar do zero nunca acerta o banco do jogo', function (string $banco) {
        expect(fn () => BancoDeQa::exigir($banco))->toThrow(InvalidArgumentException::class);
    })->with(['hello', 'hello_descartavel', 'qa', 'hello_qa; DROP DATABASE hello', 'HELLO_QA', '_qa']);

    it('aceita o banco de QA', function () {
        expect(BancoDeQa::exigir('hello_qa'))->toBe('hello_qa');
    });

    it('qa:banco recusa quando a conexão aponta para um banco que não termina em _qa e não é o do jogo + _qa', function () {
        config(['database.connections.pgsql.database' => 'hello; drop']);

        expect(fn () => $this->artisan('qa:banco'))->toThrow(InvalidArgumentException::class);
    });
});
