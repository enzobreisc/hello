<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Pedido de "esqueci a senha". O token que vai no e-mail nunca é guardado: só o SHA-256 dele.
        Schema::create('recuperacoes_de_senha', function (Blueprint $table) {
            $table->id();
            $table->foreignId('jogador_id')->constrained('jogadores')->cascadeOnDelete();
            $table->char('token_hash', 64)->unique();
            $table->timestamp('criado_em');
            $table->timestamp('expira_em')->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('recuperacoes_de_senha');
    }
};
