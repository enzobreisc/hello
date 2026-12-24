<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Uma linha por correção feita pelo servidor, só com o que a página de status precisa: fase, tarefa, desfecho e
 * tempo. Sem jogador, IP, código nem texto de resultado, e sem chave estrangeira para a tentativa: a medição
 * sobrevive quando a tentativa ou o jogador é apagado.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('medicoes_de_correcao', function (Blueprint $table) {
            $table->id();
            $table->unsignedTinyInteger('fase')->nullable();
            $table->string('tarefa', 40)->nullable();
            // aprovada · reprovada · erro (a correção falhou) · indisponivel (banco de correção fora do ar)
            $table->string('desfecho', 20);
            $table->unsignedInteger('duracao_ms');
            $table->timestamp('criado_em')->nullable();

            $table->index(['fase', 'criado_em']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('medicoes_de_correcao');
    }
};
