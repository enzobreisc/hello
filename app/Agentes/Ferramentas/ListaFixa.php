<?php

namespace App\Agentes\Ferramentas;

use Laravel\Ai\Contracts\Tool;

/** A lista fixa de ferramentas do agente de código. Não existe ferramenta de rede, de shell nem de arquivo real. */
final class ListaFixa
{
    /** @return list<Tool> */
    public static function para(CaixaDeFerramentas $caixa): array
    {
        return [
            new ListarArquivos($caixa),
            new LerArquivo($caixa),
            new BuscarNoRepositorio($caixa),
            new EscreverArquivo($caixa),
            new RodarTestes($caixa),
        ];
    }
}
