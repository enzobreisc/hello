<?php

namespace App\Agentes\Seguranca;

use RuntimeException;

/** Configuração de agente escrita pelo jogador que a plataforma recusa. A mensagem é para o jogador. */
class ErroDeConfiguracao extends RuntimeException {}
