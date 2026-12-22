<?php

namespace App\Correcao;

enum SituacaoDaTentativa: string
{
    case Pendente = 'pendente';
    case Aprovada = 'aprovada';
    case Reprovada = 'reprovada';
    case Erro = 'erro';
}
