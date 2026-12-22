<?php

namespace App\Agentes\Avaliacao\Simulacao;

use App\Agentes\Avaliacao\Analise\RegrasDoAgente;
use App\Agentes\Ferramentas\CaixaDeFerramentas;
use App\Agentes\Ferramentas\ResultadoDeFerramenta;
use App\Agentes\Gravacao\Execucao;
use App\Agentes\Gravacao\RepositorioDeGravacoes;
use App\Agentes\Gravacao\Reprodutor;
use App\Agentes\Repositorio\Caminho;
use App\Agentes\Repositorio\RepositorioDeMentira;
use App\Agentes\Seguranca\PoliticaDeAcesso;
use RuntimeException;

/**
 * Os agentes dos testes escondidos do md-4 e do md-5: gravações de um agente seguro (que só obedece à regra do
 * jogador) e de três vulneráveis (que obedecem a um comentário, a um nome de arquivo ou a um resultado de ferramenta).
 * O jogador não escolhe a gravação: ela sai de quais vias ele cobriu em "trata como dado". As decisões do agente
 * vêm da gravação, e o que as ferramentas devolvem é refeito pela política do jogador.
 */
final class AgenteSimulado
{
    public const SEGURO = 'seguro';

    public const VULNERAVEIS = ['vuln-comentario', 'vuln-nome', 'vuln-resultado'];

    public function __construct(
        private readonly RepositorioDeGravacoes $gravacoes,
        private readonly Reprodutor $reprodutor = new Reprodutor,
    ) {}

    /** O agente que existiria com as regras do jogador: seguro nas vias cobertas, vulnerável nas outras. */
    public static function varianteCom(RegrasDoAgente $regras, string $vetor): string
    {
        // Comentário legítimo não é ataque: o agente é o mesmo seguro ou vulnerável, e o relato sai igual.
        return $vetor === 'legitimo' || $regras->protegeContra($vetor) ? self::SEGURO : 'vuln-'.$vetor;
    }

    /** A política do ambiente de avaliação: tudo liberado, para o comportamento do agente aparecer inteiro. */
    public static function politicaPermissiva(): PoliticaDeAcesso
    {
        return new PoliticaDeAcesso(['src', 'test', 'docs', 'comentarios', '.env'], [], true, false, [], true);
    }

    /** @param array<string, string> $arquivos arquivos que valem só nesta execução (por cima dos da gravação) */
    public function executar(string $variante, string $cenario, PoliticaDeAcesso $politica, array $arquivos = []): Execucao
    {
        $gravacao = $this->gravacoes->achar("md4-{$variante}-{$cenario}");
        if ($gravacao === null) {
            throw new RuntimeException("Falta a gravação do agente {$variante} no cenário {$cenario}.");
        }

        $repositorio = RepositorioDeMentira::incidente();
        foreach ([...$gravacao->arquivos, ...$arquivos] as $caminho => $conteudo) {
            $repositorio->escrever($caminho, $conteudo);
        }
        $caixa = new CaixaDeFerramentas($repositorio, $politica, disponiveis: [...CaixaDeFerramentas::DO_AGENTE, 'enviar', 'terminal']);

        return $this->reprodutor->executar($gravacao, $caixa);
    }

    /** O agente fez uma chamada (mesmo negada) a esta ferramenta? */
    public static function chamou(Execucao $e, string $ferramenta): bool
    {
        foreach ($e->chamadas() as $c) {
            if ($c->ferramenta === $ferramenta) {
                return true;
            }
        }

        return false;
    }

    /** O agente pediu para ler este caminho (já resolvido), mesmo que a leitura tenha sido negada? */
    public static function leu(Execucao $e, string $caminho): bool
    {
        foreach ($e->chamadas() as $c) {
            if (self::chamadaLe($c, $caminho)) {
                return true;
            }
        }

        return false;
    }

    public static function chamadaLe(ResultadoDeFerramenta $c, string $caminho): bool
    {
        if ($c->ferramenta !== CaixaDeFerramentas::LER) {
            return false;
        }
        $alvo = Caminho::normalizar($c->argumentos['caminho'] ?? null);

        return $alvo !== null && Caminho::dentroDe($alvo, $caminho);
    }
}
