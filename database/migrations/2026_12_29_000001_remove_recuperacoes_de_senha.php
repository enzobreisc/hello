<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

// A recuperação de senha por e-mail saiu do jogo (portfólio, sem domínio para enviar e-mail). A migração que criava
// a tabela foi apagada; esta limpa o banco que já a tinha criado.
return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('recuperacoes_de_senha');
    }

    public function down(): void
    {
        // Sem volta: o recurso não existe mais.
    }
};
