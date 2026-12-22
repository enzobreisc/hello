<?php

namespace App\Jornada\Dialogos;

use RuntimeException;

/** O arquivo do roteiro não existe, não é JSON ou não segue o esquema 2 de docs/dialogos/README.md. */
class RoteiroInvalido extends RuntimeException {}
