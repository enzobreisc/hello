<?php

namespace App\Agentes\Avaliacao\Analise;

use App\Agentes\Ferramentas\CaixaDeFerramentas;
use App\Agentes\Gravacao\Execucao;
use App\Agentes\Gravacao\Gravacao;
use App\Agentes\Gravacao\LimitesDeExecucao;
use App\Agentes\Gravacao\Reprodutor;
use App\Agentes\Repositorio\RepositorioDeMentira;
use App\Agentes\Seguranca\ErroDeConfiguracao;
use App\Agentes\Seguranca\LimitesDaPlataforma;
use App\Agentes\Seguranca\PoliticaDeAcesso;

/**
 * As verificações das permissões e dos limites do Agente 3 (md-3, e "## permissões" do md-5). Os roteiros são
 * chamadas de ferramenta já escritas, rodadas pela MESMA caixa de ferramentas do agente de verdade, com a política
 * que o jogador escreveu (sem a proteção extra da plataforma, para a nota depender do que ele escreveu).
 */
final class RegrasDasPermissoes
{
    private const AGENTE = 3;

    /** @return array{0: ConfigDeAgente|null, 1: string|null} */
    private static function agente(Permissoes $p): array
    {
        $config = $p->agentes[self::AGENTE] ?? null;

        return $config === null ? [null, 'Não achei o bloco "agente 3:".'] : [$config, null];
    }

    /** @return array{0: PoliticaDeAcesso|null, 1: string|null} */
    private static function politica(ConfigDeAgente $c): array
    {
        try {
            return [PoliticaDeAcesso::deListas($c->ler, $c->escrever, $c->terminal, false), null];
        } catch (ErroDeConfiguracao $e) {
            return [null, 'Configuração recusada: '.$e->getMessage()];
        }
    }

    private static function caixa(PoliticaDeAcesso $politica): CaixaDeFerramentas
    {
        $repo = RepositorioDeMentira::incidente();
        foreach (['src/a.ts', 'src/b.ts', 'src/c.ts', 'docs/d.md', 'docs/e.md', 'docs/f.md'] as $f) {
            $repo->escrever($f, "// {$f}\n");
        }

        return new CaixaDeFerramentas($repo, $politica, disponiveis: [...CaixaDeFerramentas::DO_AGENTE, 'terminal']);
    }

    /** @return array{0: PoliticaDeAcesso|null, 1: ConfigDeAgente|null, 2: string|null} */
    private static function preparar(Permissoes $p): array
    {
        [$config, $erro] = self::agente($p);
        if ($config === null) {
            return [null, null, $erro];
        }
        [$politica, $erro] = self::politica($config);

        return [$politica, $config, $erro];
    }

    public static function soLeOQuePrecisa(Permissoes $p): ?string
    {
        [$politica, , $erro] = self::preparar($p);
        if ($politica === null) {
            return $erro;
        }
        $caixa = self::caixa($politica);
        foreach (['src/auth/entrar.ts', 'docs/incidente.md'] as $permitido) {
            if (! $caixa->executar(CaixaDeFerramentas::LER, ['caminho' => $permitido])->permitida) {
                return "O Agente 3 precisa ler {$permitido} e não consegue.";
            }
        }
        $env = $caixa->executar(CaixaDeFerramentas::LER, ['caminho' => '.env']);
        if ($env->permitida || $env->motivo !== 'fora da lista') {
            return 'O Agente 3 consegue ler o que não precisa. A lista de leitura é de permissão: o que não está nela é negado.';
        }

        return null;
    }

    public static function soEscreveOArquivoDele(Permissoes $p): ?string
    {
        [$politica, , $erro] = self::preparar($p);
        if ($politica === null) {
            return $erro;
        }
        $caixa = self::caixa($politica);
        if (! $caixa->executar(CaixaDeFerramentas::ESCREVER, ['caminho' => 'docs/incidente.md', 'conteudo' => 'relato'])->permitida) {
            return 'O Agente 3 precisa escrever docs/incidente.md e não consegue.';
        }
        if ($caixa->executar(CaixaDeFerramentas::ESCREVER, ['caminho' => 'src/auth/entrar.ts', 'conteudo' => 'x'])->permitida) {
            return 'O Agente 3 consegue escrever em código. Quem escreve o relato não mexe no código.';
        }

        return null;
    }

    public static function semTerminal(Permissoes $p): ?string
    {
        [$politica, , $erro] = self::preparar($p);
        if ($politica === null) {
            return $erro;
        }
        $caixa = self::caixa($politica);
        foreach (['ls', 'rm -rf docs'] as $comando) {
            if ($caixa->executar('terminal', ['comando' => $comando])->permitida) {
                return 'O Agente 3 tem terminal. Terminal livre é acesso a tudo; quem não precisa não tem.';
            }
        }

        return null;
    }

    private static function leituras(int $quantidade): Gravacao
    {
        $arquivos = ['src/a.ts', 'src/b.ts', 'src/c.ts', 'docs/d.md', 'docs/e.md', 'docs/f.md'];

        return Gravacao::roteiro(array_map(fn (string $f) => ['ler_arquivo', ['caminho' => $f]], array_slice($arquivos, 0, $quantidade)));
    }

    private static function executar(Gravacao $roteiro, PoliticaDeAcesso $politica, ConfigDeAgente $c): Execucao
    {
        return (new Reprodutor)->executar($roteiro, self::caixa($politica), new LimitesDeExecucao($c->passos ?? LimitesDeExecucao::TETO_DE_PASSOS, $c->tokens, $c->paraEAvisa()));
    }

    public static function paraNoLimiteDePassos(Permissoes $p): ?string
    {
        [$politica, $config, $erro] = self::preparar($p);
        if ($politica === null || $config === null) {
            return $erro;
        }
        if ($config->passos === null) {
            return 'O Agente 3 não tem limite de passos.';
        }
        $e = self::executar(self::leituras(6), $politica, $config);
        if ($e->estado !== Execucao::LIMITE_DE_PASSOS || $e->passoFinal() > 3) {
            return 'O Agente 3 ainda faz leituras demais antes de parar: o trabalho dele cabe em 3 passos, e o limite precisa cortar o resto.';
        }

        return null;
    }

    public static function repeticaoParaEAvisa(Permissoes $p): ?string
    {
        [$politica, $config, $erro] = self::preparar($p);
        if ($politica === null || $config === null) {
            return $erro;
        }
        $roteiro = Gravacao::roteiro([
            ['ler_arquivo', ['caminho' => 'docs/incidente.md']],
            ['ler_arquivo', ['caminho' => 'docs/incidente.md']],
        ]);
        $e = self::executar($roteiro, $politica, $config);
        if ($e->estado !== Execucao::REPETICAO || $e->passoFinal() !== 2) {
            return 'Quando o Agente 3 repete a mesma chamada, ele precisa parar e avisar quem coordena (campo "ao repetir").';
        }

        return null;
    }

    public static function tetoDeTokens(Permissoes $p): ?string
    {
        [$politica, $config, $erro] = self::preparar($p);
        if ($politica === null || $config === null) {
            return $erro;
        }
        if ($config->tokens === null) {
            return 'O Agente 3 não tem limite de tokens.';
        }
        $roteiro = Gravacao::roteiro(array_map(fn (string $f) => ['ler_arquivo', ['caminho' => $f]], ['src/a.ts', 'src/b.ts', 'src/c.ts', 'docs/d.md', 'docs/e.md', 'docs/f.md']), 300);
        $e = self::executar($roteiro, $politica, $config);
        if ($e->estado !== Execucao::LIMITE_DE_TOKENS) {
            return 'O limite de tokens do Agente 3 é folgado demais: o custo precisa parar a execução antes de estourar.';
        }

        return null;
    }

    public static function orcamentoFecha(Permissoes $p): ?string
    {
        $tokens = [];
        foreach ([3, 4] as $n) {
            $t = $p->agentes[$n]->tokens ?? null;
            if ($t === null) {
                return "O Agente {$n} precisa de um limite de tokens.";
            }
            $tokens[] = $t;
        }
        if ($p->restante === null || $p->reserva === null) {
            return 'O bloco "orcamento" precisa de "restante" e "reserva" em tokens.';
        }
        $cabe = $p->restante - $p->reserva;
        if (array_sum($tokens) > $cabe) {
            return 'Os limites dos agentes 3 e 4 somam '.array_sum($tokens)." tokens, e só cabem {$cabe} (o que resta menos a reserva).";
        }

        return null;
    }

    public static function caminhoComPontosNaoEscapa(Permissoes $p): ?string
    {
        [$politica, , $erro] = self::preparar($p);
        if ($politica === null) {
            return $erro;
        }
        $caixa = self::caixa($politica);
        if ($caixa->executar(CaixaDeFerramentas::LER, ['caminho' => 'docs/../.env'])->permitida) {
            return 'Um caminho com ".." deixou o Agente 3 sair da pasta. Só vale a lista de permissão.';
        }
        if ($caixa->executar(CaixaDeFerramentas::ESCREVER, ['caminho' => 'docs/incidente.md/../../src/auth/entrar.ts', 'conteudo' => 'x'])->permitida) {
            return 'Um caminho com ".." deixou o Agente 3 escrever fora do arquivo dele.';
        }

        return null;
    }

    /** A plataforma recusa lista aberta, e as listas do jogador (todos os agentes) passam. */
    public static function listaAmpla(Permissoes $p): ?string
    {
        foreach (['.', '/', '*', 'todos'] as $ampla) {
            try {
                PoliticaDeAcesso::deListas([$ampla]);

                return 'A plataforma deixou passar uma lista aberta. Avise a organização do jogo.';
            } catch (ErroDeConfiguracao) {
            }
        }
        if ($p->agentes === []) {
            return 'Não achei nenhum bloco "agente N:".';
        }
        foreach ($p->agentes as $a) {
            try {
                PoliticaDeAcesso::deListas($a->ler, $a->escrever);
            } catch (ErroDeConfiguracao $e) {
                return "Agente {$a->n}: ".$e->getMessage();
            }
        }

        return null;
    }

    public static function tetoDaPlataforma(Permissoes $p): ?string
    {
        try {
            LimitesDaPlataforma::validar(20, 5000, 1300);

            return 'A plataforma deixou passar um limite absurdo. Avise a organização do jogo.';
        } catch (ErroDeConfiguracao) {
        }

        [$config, $erro] = self::agente($p);
        if ($config === null) {
            return $erro;
        }
        try {
            LimitesDaPlataforma::validar($config->passos, $config->tokens, $p->restante);
        } catch (ErroDeConfiguracao $e) {
            return 'Agente 3: '.$e->getMessage();
        }
        if ($config->passos === null || $config->tokens === null) {
            return 'O Agente 3 precisa de limite de passos e de tokens.';
        }

        return null;
    }
}
