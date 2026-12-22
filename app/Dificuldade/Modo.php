<?php

namespace App\Dificuldade;

/** Os três modos de dificuldade. O contrato completo está em docs/dificuldade/README.md. */
enum Modo: string
{
    case Facil = 'facil';
    case Normal = 'normal';
    case Dificil = 'dificil';

    public function multiplicador(): float
    {
        return match ($this) {
            self::Facil => 0.5,
            self::Normal => 1.0,
            self::Dificil => 1.5,
        };
    }

    public function rotulo(): string
    {
        return match ($this) {
            self::Facil => 'Fácil',
            self::Normal => 'Normal',
            self::Dificil => 'Difícil',
        };
    }

    /** Do mais fácil (0) ao mais difícil (2): serve para achar o modo mais fácil usado em uma tarefa. */
    public function grau(): int
    {
        return match ($this) {
            self::Facil => 0,
            self::Normal => 1,
            self::Dificil => 2,
        };
    }

    public static function daTexto(mixed $valor, self $padrao = self::Normal): self
    {
        return is_string($valor) ? (self::tryFrom($valor) ?? $padrao) : $padrao;
    }

    /**
     * O cartão da tela de escolha: o que muda neste modo, em português, para quem nunca viu o jogo.
     *
     * @return array{id: string, nome: string, para_quem: string, multiplicador: float, muda: list<string>}
     */
    public function cartao(): array
    {
        return match ($this) {
            self::Facil => [
                'id' => $this->value,
                'nome' => $this->rotulo(),
                'para_quem' => 'Para quem não lembra a linguagem ou está começando. Ninguém fica travado.',
                'multiplicador' => 0.5,
                'muda' => [
                    'Código inicial com comentários e lacunas para preencher',
                    'Guia da linguagem aberto e passo a passo de cada etapa',
                    'Pistas grátis, quantas quiser',
                    'Erros explicados com palavras simples',
                    'Depois de 5 falhas numa etapa, dá para ver a solução comentada (a tarefa fica sem pontos)',
                    'Pontos x0,5',
                ],
            ],
            self::Normal => [
                'id' => $this->value,
                'nome' => $this->rotulo(),
                'para_quem' => 'O jogo como foi desenhado.',
                'multiplicador' => 1.0,
                'muda' => [
                    'Código inicial da tarefa',
                    'Guia da linguagem disponível, fechado',
                    'Pistas uma por vez, e cada uma desconta pontos',
                    'Mensagens do corretor como elas são',
                    'Pontos x1',
                ],
            ],
            self::Dificil => [
                'id' => $this->value,
                'nome' => $this->rotulo(),
                'para_quem' => 'Para quem quer desafio de verdade.',
                'multiplicador' => 1.5,
                'muda' => [
                    'Código inicial só com o mínimo',
                    'Sem guia e sem pistas',
                    'Os testes só dizem passou ou falhou, sem nome nem mensagem',
                    'Número limitado de tentativas por etapa e menos recursos para o programa',
                    'Um desafio extra no enunciado',
                    'Pontos x1,5',
                ],
            ],
        };
    }
}
