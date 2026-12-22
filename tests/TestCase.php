<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Os testes não dependem do HELLO_TAREFAS_ARQUIVO do .env de quem roda.
        config(['hello.tarefas_arquivo' => base_path('docs/tarefas.v2.json')]);
    }
}
