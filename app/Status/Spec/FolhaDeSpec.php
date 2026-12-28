<?php

namespace App\Status\Spec;

/**
 * Conteúdo fixo da folha /spec. Os nove riscos são os da tabela "Segurança" de docs/estrutura.md, na mesma ordem.
 * Cada "teste" aponta para um teste que existe em tests/ com o título exato (SpecTest confere arquivo e título,
 * e confere que os títulos batem com docs/seguranca.md).
 */
final class FolhaDeSpec
{
    private const TABELA = 'tests/Feature/Seguranca/TabelaDeSegurancaTest.php';

    /**
     * @return list<array{linha: int, risco: string, regra: string, teste: array{arquivo: string, titulo: string}}>
     */
    public static function protecoes(): array
    {
        return [
            [
                'linha' => 1,
                'risco' => 'Laço infinito em Assembly',
                'regra' => 'parado em 10 mil instruções',
                'teste' => ['arquivo' => self::TABELA, 'titulo' => 'linha 1, laço infinito: um programa que nunca termina é parado em 10 mil instruções e a tentativa volta reprovada'],
            ],
            [
                'linha' => 2,
                'risco' => 'Consulta pesada',
                'regra' => 'cancelada em 5 s por outra conexão',
                'teste' => ['arquivo' => self::TABELA, 'titulo' => 'linha 2, consulta pesada: uma consulta de 60 s é cancelada em cerca de 5 s e não aprova'],
            ],
            [
                'linha' => 3,
                'risco' => 'Consulta que tenta ler outro jogador',
                'regra' => 'um usuário por tentativa, só o próprio esquema',
                'teste' => ['arquivo' => self::TABELA, 'titulo' => 'linha 3, ler outro jogador: o SQL do jogador não enxerga a tabela de jogadores nem os dados de outro esquema'],
            ],
            [
                'linha' => 4,
                'risco' => 'Banco descartável invadido',
                'regra' => 'outro projeto, outra senha, dados de mentira',
                'teste' => ['arquivo' => self::TABELA, 'titulo' => 'linha 4, banco descartável invadido: ele é outro banco, com outro usuário e outra senha, e o SQL do jogador não usa a conexão do jogo'],
            ],
            [
                'linha' => 5,
                'risco' => 'Restos de tentativas antigas',
                'regra' => 'esquemas com mais de 10 min são apagados',
                'teste' => ['arquivo' => self::TABELA, 'titulo' => 'linha 5, restos de tentativas antigas: uma tentativa nova pela rota apaga o esquema de 11 minutos atrás e o da própria tentativa some no fim'],
            ],
            [
                'linha' => 6,
                'risco' => 'JavaScript, C ou PHP hostil',
                'regra' => 'roda no navegador de quem escreveu',
                'teste' => ['arquivo' => self::TABELA, 'titulo' => 'linha 6, JavaScript, C ou PHP hostil: na versão 1 não há corretor para essas fases e o servidor não executa nem grava o código'],
            ],
            [
                'linha' => 7,
                'risco' => 'Texto que dá ordens ao agente',
                'regra' => 'ferramentas em lista fixa; texto lido é dado',
                'teste' => ['arquivo' => self::TABELA, 'titulo' => 'linha 7, texto que dá ordens ao agente: a lista de ferramentas é fixa e nenhuma lê arquivo real, rede ou shell'],
            ],
            [
                'linha' => 8,
                'risco' => 'Alguém gastando a cota de IA',
                'regra' => 'limite por jogador e por IP',
                'teste' => ['arquivo' => self::TABELA, 'titulo' => 'linha 8, abuso da cota de IA: o limite por minuto do agente é por jogador e por IP e o teto diário também'],
            ],
            [
                'linha' => 9,
                'risco' => 'Recuperar senha usada para descobrir ou tomar contas',
                'regra' => 'token de uso único, 30 min, só o hash guardado',
                'teste' => ['arquivo' => self::TABELA, 'titulo' => 'linha 9, recuperar senha: a resposta não diz se a conta existe, o banco só guarda o hash e o link serve uma vez'],
            ],
        ];
    }

    /** @return list<array{nome: string, valor: string}> */
    public static function camadas(): array
    {
        return [
            ['nome' => 'Servidor', 'valor' => 'Laravel 13'],
            ['nome' => 'Interface', 'valor' => 'Inertia · React · TypeScript'],
            ['nome' => 'Banco do jogo', 'valor' => 'PostgreSQL (Neon)'],
            ['nome' => 'Banco de correção', 'valor' => 'PostgreSQL, outro projeto'],
            ['nome' => 'IA', 'valor' => 'Groq, ferramentas em lista fixa'],
            ['nome' => 'Hospedagem', 'valor' => 'Render · GitHub Pages'],
            ['nome' => 'Custo', 'valor' => 'zero, sem cartão'],
        ];
    }

    /**
     * @param  array{testes_php?: int, testes_front?: int, checagens?: int}|null  $numeros
     * @return array<string, mixed>
     */
    public static function dados(?array $numeros): array
    {
        return [
            'protecoes' => self::protecoes(),
            'camadas' => self::camadas(),
            'numeros' => $numeros,
        ];
    }
}
