<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // As páginas não exigem o build do Vite nos testes de servidor.
        $this->withoutVite();

        // Os testes não dependem do HELLO_TAREFAS_ARQUIVO do .env de quem roda.
        config(['hello.tarefas_arquivo' => base_path('docs/tarefas.v2.json')]);

        // Nem do HELLO_FASES_ATIVAS: o padrão da config são as seis fases, mas os testes de servidor nasceram na versão 1
        // (Assembly, SQL e IA, com pontes). Quem testa a versão 2 liga as fases no próprio teste (config hello.fases_ativas).
        config(['hello.fases_ativas' => [1, 4, 6]]);

        // Nem do HELLO_ESCRITORIO: o escritório da versão 2 começa desligado; quem o testa liga no próprio teste.
        config(['hello.escritorio' => false]);
    }
}
