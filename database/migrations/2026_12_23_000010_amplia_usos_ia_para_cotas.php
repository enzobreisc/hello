<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A cota diária conta pedidos ao modelo por jogador, por IP e no total. Para isso o uso passa a
 * guardar quem pediu e de onde veio. A tentativa fica opcional: a partida em streaming e o comando
 * agentes:avaliar também gastam cota e não têm tentativa.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('usos_ia', function (Blueprint $table) {
            $table->unsignedBigInteger('tentativa_id')->nullable()->change();
            $table->unsignedBigInteger('jogador_id')->nullable()->after('tentativa_id');
            $table->string('ip', 45)->nullable()->after('jogador_id');
            // ao_vivo: gastou cota do provedor · avaliacao: comando agentes:avaliar · gravada: não gastou nada
            $table->string('origem', 20)->default('ao_vivo')->after('ip');

            $table->index(['modelo', 'criado_em']);
            $table->index(['jogador_id', 'criado_em']);
            $table->index(['ip', 'criado_em']);
        });
    }

    public function down(): void
    {
        Schema::table('usos_ia', function (Blueprint $table) {
            $table->dropIndex(['modelo', 'criado_em']);
            $table->dropIndex(['jogador_id', 'criado_em']);
            $table->dropIndex(['ip', 'criado_em']);
            $table->dropColumn(['jogador_id', 'ip', 'origem']);
        });
    }
};
