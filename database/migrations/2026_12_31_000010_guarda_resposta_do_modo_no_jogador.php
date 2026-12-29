<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Quando o jogador respondeu "Você já programou?". Fica na conta, não na sessão: outro aparelho não repete a pergunta.
        Schema::table('jogadores', function (Blueprint $table) {
            $table->timestamp('modo_escolhido_em')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('jogadores', function (Blueprint $table) {
            $table->dropColumn('modo_escolhido_em');
        });
    }
};
