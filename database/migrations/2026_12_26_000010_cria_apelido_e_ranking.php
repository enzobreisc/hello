<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('jogadores', function (Blueprint $table) {
            // O nome público no ranking. Nunca o e-mail nem `nome` (que pode ser o nome verdadeiro).
            // Guardado sempre em minúsculas, então o índice único já compara sem diferenciar maiúsculas.
            $table->string('apelido', 20)->nullable()->unique();
            // Quem não escolheu apelido aparece como "dev-" + 6 caracteres sorteados. Nunca é o id sequencial.
            $table->string('codigo_publico', 10)->nullable()->unique();
            $table->boolean('fora_do_ranking')->default(false);
        });

        // Quem já existe também ganha um código público.
        foreach (DB::table('jogadores')->whereNull('codigo_publico')->pluck('id') as $id) {
            DB::table('jogadores')->where('id', $id)->update(['codigo_publico' => 'dev-'.Str::lower(Str::random(6))]);
        }
    }

    public function down(): void
    {
        Schema::table('jogadores', function (Blueprint $table) {
            $table->dropColumn(['apelido', 'codigo_publico', 'fora_do_ranking']);
        });
    }
};
