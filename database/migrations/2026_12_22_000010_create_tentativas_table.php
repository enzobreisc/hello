<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tentativas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('jogador_id')->constrained('jogadores')->cascadeOnDelete();
            $table->string('tarefa');
            $table->unsignedSmallInteger('tarefa_versao')->default(1);
            // Uma chave por envio: clique duplo não conta duas tentativas.
            $table->string('chave')->unique();
            $table->text('codigo');
            $table->string('situacao')->default('pendente');
            $table->unsignedInteger('duracao_ms')->nullable();
            $table->timestamp('criado_em')->nullable();
            $table->timestamp('atualizado_em')->nullable();

            // Atende o histórico do jogador.
            $table->index(['jogador_id', 'tarefa', 'criado_em']);
        });

        Schema::create('resultados', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tentativa_id')->constrained('tentativas')->cascadeOnDelete();
            $table->string('nome');
            $table->boolean('passou');
            $table->text('mensagem')->nullable();
            $table->timestamp('criado_em')->nullable();
            $table->timestamp('atualizado_em')->nullable();
        });

        Schema::create('progressos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('jogador_id')->constrained('jogadores')->cascadeOnDelete();
            $table->string('tarefa');
            $table->foreignId('melhor_tentativa_id')->nullable()->constrained('tentativas')->nullOnDelete();
            $table->timestamp('concluida_em')->nullable();
            $table->timestamp('criado_em')->nullable();
            $table->timestamp('atualizado_em')->nullable();

            $table->unique(['jogador_id', 'tarefa']);
        });

        Schema::create('usos_ia', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tentativa_id')->constrained('tentativas')->cascadeOnDelete();
            $table->string('modelo');
            $table->unsignedInteger('tokens_entrada')->default(0);
            $table->unsignedInteger('tokens_saida')->default(0);
            $table->unsignedSmallInteger('passos')->default(0);
            $table->decimal('custo', 12, 6)->default(0);
            $table->timestamp('criado_em')->nullable();
            $table->timestamp('atualizado_em')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('usos_ia');
        Schema::dropIfExists('progressos');
        Schema::dropIfExists('resultados');
        Schema::dropIfExists('tentativas');
    }
};
