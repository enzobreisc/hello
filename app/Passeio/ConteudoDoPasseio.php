<?php

namespace App\Passeio;

/**
 * O Passeio de uma tarefa, já validado: o código pronto, os blocos explicados e o resultado de "Executar".
 * `paraNavegador()` é uma lista fixa de campos: campo novo no arquivo nunca chega ao navegador sem alguém decidir.
 */
final readonly class ConteudoDoPasseio
{
    /**
     * @param  list<array{linhas: array{int, int}, titulo: string, explica: string}>  $blocos
     * @param  list<array{termo: string, definicao: string}>  $glossario
     */
    public function __construct(
        public string $id,
        public string $titulo,
        public string $emUmaFrase,
        public string $codigo,
        public array $blocos,
        public string $saida,
        public string $oQueMudou,
        public array $glossario,
    ) {}

    /**
     * @return array{id: string, titulo: string, em_uma_frase: string, codigo: string, blocos: list<array{linhas: array{int, int}, titulo: string, explica: string}>, executar: array{saida: string, o_que_mudou: string}, glossario: list<array{termo: string, definicao: string}>}
     */
    public function paraNavegador(): array
    {
        return [
            'id' => $this->id,
            'titulo' => $this->titulo,
            'em_uma_frase' => $this->emUmaFrase,
            'codigo' => $this->codigo,
            'blocos' => $this->blocos,
            'executar' => ['saida' => $this->saida, 'o_que_mudou' => $this->oQueMudou],
            'glossario' => $this->glossario,
        ];
    }
}
