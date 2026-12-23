<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Mensagens da mesa (docs/mensagens): quais o jogador já abriu e a resposta opcional que escolheu.
        Schema::create('estado_de_mensagens', function (Blueprint $table) {
            $table->id();
            $table->foreignId('jogador_id')->constrained('jogadores')->cascadeOnDelete();
            // A conversa: o id da tarefa (asm-1), da abertura ou da ponte (ponte_asm_sql).
            $table->string('conversa', 40);
            $table->string('mensagem', 80);
            $table->timestamp('lida_em')->nullable();
            $table->string('resposta', 100)->nullable();
            $table->timestamp('criado_em')->nullable();
            $table->timestamp('atualizado_em')->nullable();

            $table->unique(['jogador_id', 'mensagem']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('estado_de_mensagens');
    }
};
