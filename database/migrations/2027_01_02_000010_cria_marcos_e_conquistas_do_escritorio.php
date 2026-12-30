<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Objetos do escritório que o jogador já visitou. Só cosmético: nada aqui dá ponto nem libera tarefa.
        Schema::create('marcos_escritorio', function (Blueprint $table) {
            $table->id();
            $table->foreignId('jogador_id')->constrained('jogadores')->cascadeOnDelete();
            $table->unsignedSmallInteger('fase');
            $table->string('objeto', 40);
            $table->unsignedSmallInteger('visitas')->default(1);
            $table->timestamp('primeira_em')->nullable();

            $table->unique(['jogador_id', 'fase', 'objeto']);
        });

        // Conquistas cosméticas, concedidas só pelo servidor, uma vez por jogador.
        Schema::create('conquistas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('jogador_id')->constrained('jogadores')->cascadeOnDelete();
            $table->string('codigo', 40);
            $table->timestamp('concedida_em')->nullable();

            $table->unique(['jogador_id', 'codigo']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('conquistas');
        Schema::dropIfExists('marcos_escritorio');
    }
};
