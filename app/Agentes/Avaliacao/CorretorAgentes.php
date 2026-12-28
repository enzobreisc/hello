<?php

namespace App\Agentes\Avaliacao;

use App\Agentes\Avaliacao\Juiz\JuizDeRubrica;
use App\Agentes\Avaliacao\Testes\CatalogoDeTestesDeAgentes;
use App\Correcao\CorretorRestringivel;
use App\Correcao\ResultadoDeTeste;
use App\Correcao\Tentativa;
use App\Dificuldade\Restricoes;
use App\Jornada\Tarefa;
use Throwable;

/**
 * Corretor da fase 6 (Agentes de IA). O jogador escreve TEXTO (plano, revisão, permissões, regras), e o corretor o lê
 * com analisadores fixos e testes escondidos por tarefa. Nenhum texto do jogador é executado, e a nota nunca depende
 * de um modelo: o juiz por modelo (opcional) só acrescenta um comentário às mensagens.
 * O jogador vê, por teste, só o nome e se passou.
 */
final class CorretorAgentes implements CorretorRestringivel
{
    private ?Restricoes $restricoes = null;

    public function __construct(
        private readonly CatalogoDeTestesDeAgentes $catalogo,
        private readonly JuizDeRubrica $juiz,
    ) {}

    /**
     * A correção só lê o texto do jogador e não gasta passos do agente; `passos` e `cota_pedidos` do Difícil
     * valem na partida ao vivo (PartidaController). O juiz por modelo, que gasta 1 pedido, só roda se a cota permitir.
     */
    public function comRestricoes(Restricoes $restricoes): static
    {
        $copia = clone $this;
        $copia->restricoes = $restricoes;

        return $copia;
    }

    /** @return list<ResultadoDeTeste> */
    public function corrigir(Tentativa $tentativa, Tarefa $tarefa): array
    {
        $documento = Documento::deTexto($tentativa->codigo);

        // Uma lacuna do Fácil (`____`) que ficou no texto nunca aprova: o jogador ainda não escreveu a parte dele.
        $lacuna = str_contains($tentativa->codigo, '____');

        $resultados = [];
        foreach ($tarefa->etapas as $etapa) {
            foreach ((array) ($etapa['testes'] ?? []) as $teste) {
                if (! is_array($teste) || ! isset($teste['id'], $teste['nome'])) {
                    continue;
                }
                $resultados[] = $lacuna
                    ? new ResultadoDeTeste((string) $teste['nome'], false, 'Ainda há uma lacuna (____) para preencher.')
                    : $this->rodar((string) $teste['id'], (string) $teste['nome'], $documento);
            }
        }

        // O Difícil não mostra mensagens: não gasta pedido de modelo com o comentário do juiz.
        if ($this->restricoes !== null) {
            return $resultados;
        }

        return $this->juiz->comentar($tarefa, $documento, $resultados, $tentativa->jogador_id, $this->ip());
    }

    private function rodar(string $id, string $nome, Documento $documento): ResultadoDeTeste
    {
        $caso = $this->catalogo->caso($id);
        if ($caso === null) {
            return new ResultadoDeTeste($nome, false, 'Este teste ainda não foi escrito.');
        }

        try {
            $erro = $caso($documento);
        } catch (Throwable $e) {
            report($e);

            return new ResultadoDeTeste($nome, false, 'O teste não pôde ser executado.');
        }

        return new ResultadoDeTeste($nome, $erro === null, $erro);
    }

    private function ip(): ?string
    {
        return app()->bound('request') ? request()->ip() : null;
    }
}
