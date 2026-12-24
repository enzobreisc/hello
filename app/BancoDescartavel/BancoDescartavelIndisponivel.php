<?php

namespace App\BancoDescartavel;

use RuntimeException;

/**
 * O PostgreSQL descartável não aceitou a conexão de administração (fora do ar, porta errada, recusou o login).
 * Não é erro do código do jogador: a tentativa não é contada e a tela mostra "indisponível" (503).
 */
final class BancoDescartavelIndisponivel extends RuntimeException {}
