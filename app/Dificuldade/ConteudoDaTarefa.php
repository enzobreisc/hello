<?php

namespace App\Dificuldade;

/**
 * O que o arquivo docs/dificuldade/<id>.json diz de uma tarefa, já limpo.
 *
 * Duas portas de saída, de propósito: `paraFacil()` e `paraDificil()` montam do zero a lista do que o
 * navegador pode ver. Campo novo no arquivo não vaza sem alguém decidir isso. A solução comentada e as
 * restrições só saem pelos métodos próprios, usados pelo servidor.
 */
final readonly class ConteudoDaTarefa
{
    /**
     * @param  list<string>  $preRequisitos
     * @param  list<string>  $codigoInicialFacil
     * @param  list<array{etapa: int, titulo: string, explicacao: string, exemplo_minimo: string}>  $passos
     * @param  list<array{padrao: string, sintoma: string, causa: string, como_corrigir: string}>  $errosComuns
     * @param  list<array{termo: string, definicao: string}>  $glossario
     * @param  list<string>  $solucaoComentada
     * @param  array<string, string>  $testesExplicados
     * @param  list<string>  $codigoInicialDificil
     */
    public function __construct(
        public string $id,
        public bool $temFacil,
        public string $visaoGeral,
        public array $preRequisitos,
        public array $codigoInicialFacil,
        public array $passos,
        public array $errosComuns,
        public array $glossario,
        private array $solucaoComentada,
        public array $testesExplicados,
        public bool $temDificil,
        public array $codigoInicialDificil,
        public string $desafioExtra,
        private Restricoes $restricoes,
        public int $pontosExtra,
    ) {}

    /** Só o servidor chama. */
    public function restricoes(): Restricoes
    {
        return $this->restricoes;
    }

    /** Só o servidor chama, e só no pedido explícito da solução (etapa começa em 1). */
    public function solucaoDaEtapa(int $etapa): ?string
    {
        $codigo = $this->solucaoComentada[$etapa - 1] ?? null;

        return is_string($codigo) && trim($codigo) !== '' ? $codigo : null;
    }

    public function temSolucao(int $etapa): bool
    {
        return $this->solucaoDaEtapa($etapa) !== null;
    }

    /** Código inicial do modo para a etapa; null quando o arquivo não traz (cai para o código da tarefa). */
    public function codigoInicial(Modo $modo, int $etapa): ?string
    {
        $lista = match ($modo) {
            Modo::Facil => $this->temFacil ? $this->codigoInicialFacil : [],
            Modo::Dificil => $this->temDificil ? $this->codigoInicialDificil : [],
            Modo::Normal => [],
        };

        return array_key_exists($etapa - 1, $lista) ? $lista[$etapa - 1] : null;
    }

    /**
     * O que o Fácil mostra: visão geral, pré-requisitos, passos guiados e glossário. Nunca a solução nem os
     * padrões de erro (o servidor é quem casa o erro e manda só o texto didático).
     *
     * @return array<string, mixed>
     */
    public function paraFacil(): array
    {
        return [
            'visao_geral' => $this->visaoGeral,
            'pre_requisitos' => $this->preRequisitos,
            'passos' => $this->passos,
            'glossario' => $this->glossario,
        ];
    }

    /** @return array<string, mixed> */
    public function paraDificil(): array
    {
        return ['desafio_extra' => $this->desafioExtra];
    }
}
