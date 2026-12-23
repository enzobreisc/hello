<?php

use App\Contas\Apelido;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        // O filtro de palavrões chegou: o que já estava gravado e cai nele volta ao código público.
        Apelido::limparOfensivos();
    }

    public function down(): void
    {
        // Nada a desfazer: o apelido antigo não volta.
    }
};
