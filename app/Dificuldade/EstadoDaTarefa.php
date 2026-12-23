<?php

namespace App\Dificuldade;

/**
 * Onde o jogador está em uma tarefa e o que o modo permite agora. Calculado no servidor, a cada pedido:
 * o navegador nunca decide o modo, o limite nem a solução.
 */
final readonly class EstadoDaTarefa
{
    public function __construct(
        /** O modo que vale agora nesta tarefa (o da etapa em andamento, ou a preferência do jogador). */
        public Modo $modo,
        /** A preferência do jogador (o que o seletor mostra e o que vale nas próximas tarefas). */
        public Modo $preferencia,
        public bool $concluida,
        /** A etapa que o jogador tenta vencer agora (1 a N). */
        public int $etapa,
        public int $etapasTotal,
        public int $etapasOk,
        /** Já houve tentativa, pista ou solução nesta etapa: o modo não muda até vencê-la. */
        public bool $travado,
        /** Tentativas do Difícil nesta etapa. */
        public int $tentativasNaEtapa,
        /** Máximo de tentativas por etapa no Difícil; null fora dele. */
        public ?int $limiteDeTentativas,
        public bool $esgotada,
        /** Envios desta etapa que não a venceram, em qualquer modo. */
        public int $falhasNaEtapa,
        public bool $solucaoDisponivel,
        public bool $comAjuda,
        public int $custoDePistas,
    ) {}

    public function podeEnviar(): bool
    {
        return $this->concluida || ! ($this->modo === Modo::Dificil && $this->esgotada);
    }

    /** Quantas tentativas ainda restam nesta etapa; null fora do Difícil. */
    public function tentativasRestantes(): ?int
    {
        return $this->limiteDeTentativas === null ? null : max(0, $this->limiteDeTentativas - $this->tentativasNaEtapa);
    }
}
