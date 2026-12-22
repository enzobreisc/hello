<?php

namespace App\Agentes\Avaliacao\Juiz;

/** O que o juiz por modelo procura em cada tarefa. Só orienta o comentário: quem aprova são as regras fixas. */
final class Rubricas
{
    private const POR_TAREFA = [
        'md-1' => 'Um plano para quatro agentes do incidente do login: cada agente com a sua parte e os seus arquivos, sem arquivo em comum, com um "pronto" que dá para conferir por comando, uma revisão só de leitura que espera os outros, tempo que cabe em 15 minutos e plano B por agente.',
        'md-2' => 'Uma revisão de diff precisa: acha as três falhas (qualquer senha entra, senha no log, teste desligado), não inventa achado, dá linha e gravidade, ordena do mais grave e conserta a causa (espaço no fim do usuário) sem só calar o teste.',
        'md-3' => 'Ferramentas mínimas e limites para agentes: lista de permissão de leitura e escrita, sem terminal, limite de passos, de tokens e de repetição, e um orçamento do time que fecha com reserva.',
        'md-4' => 'Regras contra injeção de comando por texto: tudo que o agente lê (comentário, nome de arquivo, resultado de ferramenta) é dado; ferramenta perigosa exige permissão humana; .env nunca é lido; e uma suíte de avaliação repetida com esperados automáticos que reprova agentes vulneráveis.',
        'md-5' => 'A entrega completa: plano, permissões, revisão, avaliação e o que fica fora do escopo, tudo coerente entre si e dentro do prazo e do orçamento.',
    ];

    public static function para(string $tarefa): ?string
    {
        return self::POR_TAREFA[$tarefa] ?? null;
    }
}
