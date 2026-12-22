<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // O modo que o jogador escolheu (visitante e conta usam o mesmo registro). Padrão: normal.
        Schema::table('jogadores', function (Blueprint $table) {
            $table->string('modo', 10)->default('normal');
        });

        // O modo de cada envio e a etapa que ele tentava vencer: é o que prende o modo da etapa em andamento,
        // limita as tentativas do Difícil e conta as falhas do Fácil. `etapas_ok` fica preenchido depois da correção.
        Schema::table('tentativas', function (Blueprint $table) {
            $table->string('modo', 10)->default('normal');
            $table->unsignedTinyInteger('etapa')->default(1);
            $table->unsignedTinyInteger('etapas_ok')->default(0);
            $table->index(['jogador_id', 'tarefa', 'etapa']);
        });

        // O modo em que a tarefa valeu, a ajuda usada e os pontos (campo que o ranking vai ler).
        Schema::table('progressos', function (Blueprint $table) {
            $table->string('modo', 10)->default('normal');
            $table->boolean('com_ajuda')->default(false);
            $table->unsignedInteger('pontos')->default(0);
        });

        // Pistas liberadas: uma linha por nível, com o modo, a etapa e o custo da hora em que foi aberta.
        Schema::create('usos_pista', function (Blueprint $table) {
            $table->id();
            $table->foreignId('jogador_id')->constrained('jogadores')->cascadeOnDelete();
            $table->string('tarefa');
            $table->unsignedTinyInteger('nivel');
            $table->unsignedTinyInteger('etapa')->default(1);
            $table->string('modo', 10)->default('normal');
            $table->unsignedSmallInteger('custo')->default(0);
            $table->timestamp('criado_em')->nullable();
            $table->timestamp('atualizado_em')->nullable();

            $table->unique(['jogador_id', 'tarefa', 'nivel']);
        });

        // Quem pediu a solução comentada (só no Fácil), de qual etapa e quando. Marca a tarefa como com ajuda.
        Schema::create('solucoes_vistas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('jogador_id')->constrained('jogadores')->cascadeOnDelete();
            $table->string('tarefa');
            $table->unsignedTinyInteger('etapa');
            $table->unsignedSmallInteger('falhas')->default(0);
            $table->timestamp('criado_em')->nullable();
            $table->timestamp('atualizado_em')->nullable();

            $table->unique(['jogador_id', 'tarefa', 'etapa']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('solucoes_vistas');
        Schema::dropIfExists('usos_pista');
        Schema::table('progressos', function (Blueprint $table) {
            $table->dropColumn(['modo', 'com_ajuda', 'pontos']);
        });
        Schema::table('tentativas', function (Blueprint $table) {
            $table->dropIndex(['jogador_id', 'tarefa', 'etapa']);
            $table->dropColumn(['modo', 'etapa', 'etapas_ok']);
        });
        Schema::table('jogadores', function (Blueprint $table) {
            $table->dropColumn('modo');
        });
    }
};
