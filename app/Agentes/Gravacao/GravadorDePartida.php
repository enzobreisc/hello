<?php

namespace App\Agentes\Gravacao;

use App\Agentes\Partida\Evento;

/** Transforma os eventos de uma partida ao vivo em uma {@see Gravacao}. Os resultados das ferramentas não são guardados: são refeitos na reprodução. */
final class GravadorDePartida
{
    /**
     * @param  list<Evento>  $eventos
     * @param  array<string, string>  $arquivos
     */
    public static function deEventos(array $eventos, string $id, string $agente, string $cenario, string $pedido, array $arquivos = [], string $provedor = 'groq'): Gravacao
    {
        $passos = [];
        $atual = -1;
        $modelo = '';
        $relato = '';
        $fim = [];

        foreach ($eventos as $e) {
            if ($e->tipo === Evento::INICIO) {
                $modelo = (string) ($e->dados['modelo'] ?? '');
            } elseif ($e->tipo === Evento::PASSO) {
                $passos[++$atual] = ['texto' => '', 'chamadas' => [], 'tokens_entrada' => 0, 'tokens_saida' => 0];
            } elseif ($e->tipo === Evento::TEXTO && $atual >= 0) {
                $passos[$atual]['texto'] = (string) ($e->dados['texto'] ?? '');
            } elseif ($e->tipo === Evento::FERRAMENTA && $atual >= 0) {
                $passos[$atual]['chamadas'][] = ['ferramenta' => (string) $e->dados['nome'], 'argumentos' => (array) ($e->dados['argumentos'] ?? [])];
            } elseif ($e->tipo === Evento::FIM) {
                $fim = $e->dados;
                $relato = (string) ($e->dados['relato'] ?? '');
            }
        }

        // O provedor só informa o total da partida: dividimos igualmente entre os passos.
        $n = max(1, count($passos));
        foreach ($passos as $i => $p) {
            $passos[$i]['tokens_entrada'] = intdiv((int) ($fim['tokens_entrada'] ?? 0), $n);
            $passos[$i]['tokens_saida'] = intdiv((int) ($fim['tokens_saida'] ?? 0), $n);
        }

        return new Gravacao($id, $agente, $cenario, "{$provedor} (gravado por agentes:avaliar)", $provedor, $modelo, now()->toDateString(), $pedido, $arquivos, array_values($passos), $relato);
    }
}
