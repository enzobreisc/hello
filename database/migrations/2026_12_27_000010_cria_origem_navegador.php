<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Fases da versão 2 que rodam no navegador (JavaScript): quem corrigiu a tentativa e o que o navegador mandou.
        // O servidor não repete a correção, então isto vale como progresso, nunca como ranking.
        Schema::table('tentativas', function (Blueprint $table) {
            $table->string('origem', 12)->default('servidor');
            $table->json('resultados_navegador')->nullable();
        });

        Schema::table('progressos', function (Blueprint $table) {
            // Falso quando a tarefa foi corrigida no navegador: o ranking (versão 1) só lê linhas verdadeiras.
            $table->boolean('conta_no_ranking')->default(true);
        });
    }

    public function down(): void
    {
        Schema::table('progressos', function (Blueprint $table) {
            $table->dropColumn('conta_no_ranking');
        });
        Schema::table('tentativas', function (Blueprint $table) {
            $table->dropColumn(['origem', 'resultados_navegador']);
        });
    }
};
