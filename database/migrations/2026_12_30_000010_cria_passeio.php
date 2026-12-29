<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Tarefas cujo Passeio o jogador abriu (o servidor entregou o código pronto). Quem resolve a tarefa depois
        // fica com ela `com_ajuda`: 0 ponto e fora do ranking, como quem viu a solução comentada.
        Schema::create('passeios_vistos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('jogador_id')->constrained('jogadores')->cascadeOnDelete();
            $table->string('tarefa');
            $table->timestamp('visto_em')->nullable();

            $table->unique(['jogador_id', 'tarefa']);
        });

        // Tarefas que o jogador leu até o fim no Passeio. Não é progresso do jogo: não pontua e não entra no ranking.
        Schema::create('passeio_progresso', function (Blueprint $table) {
            $table->id();
            $table->foreignId('jogador_id')->constrained('jogadores')->cascadeOnDelete();
            $table->string('tarefa');
            $table->timestamp('concluido_em')->nullable();

            $table->unique(['jogador_id', 'tarefa']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('passeio_progresso');
        Schema::dropIfExists('passeios_vistos');
    }
};
