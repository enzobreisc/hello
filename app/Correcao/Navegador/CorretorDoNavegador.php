<?php

namespace App\Correcao\Navegador;

use App\Correcao\Corretor;
use App\Correcao\ResultadoDeTeste;
use App\Correcao\Tentativa;
use App\Dificuldade\Modo;
use App\Jornada\Tarefa;

/**
 * Corretor das fases que rodam no navegador (versão 2). Não executa código: confere e aceita o que o executor
 * do navegador mediu. Os nomes dos testes vêm da tarefa (nunca do navegador), teste que não veio conta como
 * reprovado e, no Difícil, um desafio não cumprido reprova o último teste. Vale como progresso, não como ranking.
 */
class CorretorDoNavegador implements Corretor
{
    public function corrigir(Tentativa $tentativa, Tarefa $tarefa): array
    {
        $enviado = is_array($tentativa->resultados_navegador) ? $tentativa->resultados_navegador : [];
        $porId = [];
        foreach ((array) ($enviado['resultados'] ?? []) as $r) {
            if (is_array($r) && isset($r['id']) && is_string($r['id'])) {
                $porId[$r['id']] = $r;
            }
        }

        $resultados = [];
        foreach ($tarefa->etapas as $etapa) {
            foreach ((array) ($etapa['testes'] ?? []) as $teste) {
                if (! is_array($teste)) {
                    continue;
                }
                $id = (string) ($teste['id'] ?? '');
                $r = $porId[$id] ?? null;
                $passou = $r !== null && ($r['passou'] ?? false) === true;
                $mensagem = $passou ? null : ($r === null ? 'O executor não mandou o resultado deste teste.' : $this->curta($r['mensagem'] ?? null));
                $resultados[] = new ResultadoDeTeste((string) ($teste['nome'] ?? $id), $passou, $mensagem);
            }
        }

        $desafio = $enviado['desafio'] ?? null;
        if ($tentativa->modo === Modo::Dificil && is_array($desafio) && ($desafio['passou'] ?? true) === false
            && $resultados !== [] && collect($resultados)->every(fn (ResultadoDeTeste $r) => $r->passou)) {
            $ultimo = array_pop($resultados);
            $motivos = collect((array) ($desafio['mensagens'] ?? []))->filter(fn ($m) => is_string($m))->take(3)->implode(' ');
            $resultados[] = new ResultadoDeTeste($ultimo->nome, false, $this->curta('Desafio do Difícil não cumprido. '.$motivos));
        }

        return $resultados;
    }

    private function curta(mixed $texto): ?string
    {
        return is_string($texto) && $texto !== '' ? mb_substr($texto, 0, 300) : null;
    }
}
