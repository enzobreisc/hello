<?php

namespace App\Status\Http;

use App\Status\Spec\FolhaDeSpec;
use App\Status\Spec\NumerosDoSpec;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Folha de especificações (`/spec`): leitura pública, sem login e sem sessão. A tabela de riscos é fixa no código
 * (ver FolhaDeSpec); só o rodapé de números vem de um arquivo gerado por `spec:numeros`, e some se ele não existir.
 */
final class SpecController
{
    public function __invoke(NumerosDoSpec $numeros): Response
    {
        return Inertia::render('Spec', FolhaDeSpec::dados($numeros->ler()));
    }
}
