<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Onde o jogador parou em cada diálogo (abertura, viagens, final), para retomar a cena.
        Schema::create('roteiro_progressos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('jogador_id')->constrained('jogadores')->cascadeOnDelete();
            $table->string('roteiro', 20);
            $table->string('no', 64);
            // Lista de {no, indice} na ordem em que o jogador escolheu.
            $table->json('escolhas');
            $table->string('ultimo_tom', 20)->nullable();
            $table->timestamp('concluido_em')->nullable();
            $table->timestamp('criado_em')->nullable();
            $table->timestamp('atualizado_em')->nullable();

            $table->unique(['jogador_id', 'roteiro']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('roteiro_progressos');
    }
};
