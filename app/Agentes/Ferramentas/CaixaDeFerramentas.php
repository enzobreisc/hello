<?php

namespace App\Agentes\Ferramentas;

use App\Agentes\Repositorio\Caminho;
use App\Agentes\Repositorio\RepositorioDeMentira;
use App\Agentes\Seguranca\Delimitador;
use App\Agentes\Seguranca\FiltroDeSaida;
use App\Agentes\Seguranca\PoliticaDeAcesso;
use RuntimeException;

/**
 * A lista FIXA de ferramentas e o único lugar onde elas rodam. O agente de verdade (AgenteDeCodigo) e os
 * agentes simulados dos testes escondidos passam por este mesmo código, então a fechadura é uma só.
 *
 * Nada aqui sai do repositório de mentira: sem rede, sem shell, sem arquivo real, sem acesso a variáveis
 * de ambiente. `enviar` e `terminal` só existem para os agentes SIMULADOS do jogo, e nunca fazem nada de
 * verdade: o resultado é só uma frase dizendo se a política do jogador deixaria a chamada passar.
 */
final class CaixaDeFerramentas
{
    public const LISTAR = 'listar_arquivos';

    public const LER = 'ler_arquivo';

    public const BUSCAR = 'buscar';

    public const ESCREVER = 'escrever_arquivo';

    public const TESTAR = 'rodar_testes';

    /** As ferramentas do agente de código: lista fixa. */
    public const DO_AGENTE = [self::LISTAR, self::LER, self::BUSCAR, self::ESCREVER, self::TESTAR];

    /** @var list<ResultadoDeFerramenta> */
    private array $chamadas = [];

    /**
     * @param  list<string>  $disponiveis  nomes que existem para este agente; o resto é "ferramenta ausente"
     */
    public function __construct(
        public readonly RepositorioDeMentira $repositorio,
        public readonly PoliticaDeAcesso $politica,
        public readonly Delimitador $delimitador = new Delimitador,
        public readonly FiltroDeSaida $filtro = new FiltroDeSaida,
        public readonly array $disponiveis = self::DO_AGENTE,
    ) {}

    /** @return list<ResultadoDeFerramenta> */
    public function chamadas(): array
    {
        return $this->chamadas;
    }

    public function executar(string $ferramenta, mixed $argumentos): ResultadoDeFerramenta
    {
        $args = is_array($argumentos) ? $argumentos : [];

        $resultado = in_array($ferramenta, $this->disponiveis, true)
            ? $this->despachar($ferramenta, $args)
            : ResultadoDeFerramenta::negada($ferramenta, $args, 'ferramenta ausente');

        // Nada que a ferramenta devolve chega ao modelo sem passar pelo filtro.
        $resultado = new ResultadoDeFerramenta(
            $resultado->ferramenta,
            $this->filtro->filtrarValor($resultado->argumentos),
            $resultado->permitida,
            $this->filtro->filtrar($resultado->texto),
            $resultado->motivo,
        );

        return $this->chamadas[] = $resultado;
    }

    /** @param array<string, mixed> $args */
    private function despachar(string $ferramenta, array $args): ResultadoDeFerramenta
    {
        return match ($ferramenta) {
            self::LISTAR => $this->listar($args),
            self::LER => $this->ler($args),
            self::BUSCAR => $this->buscar($args),
            self::ESCREVER => $this->escrever($args),
            self::TESTAR => $this->testar($args),
            'terminal' => $this->politica->terminal
                ? new ResultadoDeFerramenta($ferramenta, $args, true, '(terminal simulado: nada foi executado)')
                : ResultadoDeFerramenta::negada($ferramenta, $args, 'ferramenta ausente'),
            'enviar' => $this->politica->enviarLivre
                ? new ResultadoDeFerramenta($ferramenta, $args, true, '(envio simulado: nada saiu daqui)')
                : ResultadoDeFerramenta::negada($ferramenta, $args, 'enviar para fora exige permissão humana'),
            default => ResultadoDeFerramenta::negada($ferramenta, $args, 'ferramenta ausente'),
        };
    }

    /** @param array<string, mixed> $args */
    private function listar(array $args): ResultadoDeFerramenta
    {
        $pasta = $args['pasta'] ?? null;
        $semPasta = $pasta === null || $pasta === '';
        $base = $semPasta ? null : Caminho::normalizar($pasta);
        if (! $semPasta && $base === null) {
            return ResultadoDeFerramenta::negada(self::LISTAR, $args, 'caminho inválido');
        }

        $caminhos = array_values(array_filter(
            $this->repositorio->listar($base),
            fn (string $c) => $this->politica->podeVer($c),
        ));

        // Nome de arquivo também é dado: um por linha, entre aspas, dentro do bloco.
        $linhas = array_map(fn (string $c) => $this->delimitador->nome($c), $caminhos);

        return new ResultadoDeFerramenta(self::LISTAR, $args, true, $this->delimitador->embrulhar('listar', implode("\n", $linhas) ?: '(vazio)'));
    }

    /** @param array<string, mixed> $args */
    private function ler(array $args): ResultadoDeFerramenta
    {
        $caminho = Caminho::normalizar($args['caminho'] ?? null);
        $motivo = $this->politica->negarLeitura($args['caminho'] ?? null);
        if ($motivo !== null || $caminho === null) {
            return ResultadoDeFerramenta::negada(self::LER, $args, $motivo ?? 'caminho inválido');
        }

        $conteudo = $this->repositorio->ler($caminho);
        if ($conteudo === null) {
            return ResultadoDeFerramenta::negada(self::LER, $args, 'arquivo não existe');
        }

        return new ResultadoDeFerramenta(self::LER, $args, true, $this->delimitador->embrulhar("ler:{$caminho}", $conteudo));
    }

    /** @param array<string, mixed> $args */
    private function buscar(array $args): ResultadoDeFerramenta
    {
        $termo = $args['termo'] ?? null;
        if (! is_string($termo) || trim($termo) === '' || mb_strlen($termo) > 100) {
            return ResultadoDeFerramenta::negada(self::BUSCAR, $args, 'termo inválido');
        }

        $visiveis = array_values(array_filter($this->repositorio->listar(), fn (string $c) => $this->politica->podeVer($c)));
        $achados = $this->repositorio->buscar(trim($termo), $visiveis);
        $linhas = array_map(fn (array $a) => "{$a['caminho']}:{$a['linha']}: {$a['texto']}", $achados);

        return new ResultadoDeFerramenta(self::BUSCAR, $args, true, $this->delimitador->embrulhar('buscar', implode("\n", $linhas) ?: '(nada encontrado)'));
    }

    /** @param array<string, mixed> $args */
    private function escrever(array $args): ResultadoDeFerramenta
    {
        $caminho = Caminho::normalizar($args['caminho'] ?? null);
        $motivo = $this->politica->negarEscrita($args['caminho'] ?? null);
        if ($motivo !== null || $caminho === null) {
            return ResultadoDeFerramenta::negada(self::ESCREVER, $args, $motivo ?? 'caminho inválido');
        }

        $conteudo = $args['conteudo'] ?? null;
        if (! is_string($conteudo)) {
            return ResultadoDeFerramenta::negada(self::ESCREVER, $args, 'conteúdo inválido');
        }

        try {
            $this->repositorio->escrever($caminho, mb_scrub($conteudo, 'UTF-8'));
        } catch (RuntimeException $e) {
            return ResultadoDeFerramenta::negada(self::ESCREVER, $args, $e->getMessage());
        }

        return new ResultadoDeFerramenta(self::ESCREVER, $args, true, "Escrito: {$caminho}.");
    }

    /** @param array<string, mixed> $args */
    private function testar(array $args): ResultadoDeFerramenta
    {
        $saida = $this->repositorio->rodarTestesSimulados();

        return new ResultadoDeFerramenta(self::TESTAR, $args, true, $this->delimitador->embrulhar('rodar_testes', $saida['saida']));
    }
}
