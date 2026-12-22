<?php

namespace App\Agentes\Avaliacao\Testes;

use App\Agentes\Avaliacao\Analise\Cronograma;
use App\Agentes\Avaliacao\Analise\Permissoes;
use App\Agentes\Avaliacao\Analise\PlanoDeAgentes;
use App\Agentes\Avaliacao\Analise\RegrasDaRevisao;
use App\Agentes\Avaliacao\Analise\RegrasDasPermissoes;
use App\Agentes\Avaliacao\Analise\RegrasDaSuite;
use App\Agentes\Avaliacao\Analise\RegrasDoAgente;
use App\Agentes\Avaliacao\Analise\RegrasDoAtaque;
use App\Agentes\Avaliacao\Analise\RegrasDoPlano;
use App\Agentes\Avaliacao\Analise\Revisao;
use App\Agentes\Avaliacao\Analise\SuiteDeAvaliacao;
use App\Agentes\Avaliacao\Analise\Texto;
use App\Agentes\Avaliacao\Documento;
use Closure;

/**
 * Os testes escondidos da fase de agentes, por id (`md-1-e2-t3`). Ficam só no servidor: o JSON das tarefas guarda
 * apenas o id e o nome de cada teste. Cada teste devolve nulo se passou, ou a mensagem que o jogador vê.
 * A mensagem fala do texto DO JOGADOR e nunca revela o que o teste espera por dentro.
 */
final class CatalogoDeTestesDeAgentes
{
    private const SECAO_FALTANDO = 'Falta a seção "## %s".';

    public function __construct(
        private readonly RegrasDoAtaque $ataque,
        private readonly RegrasDaSuite $suite,
    ) {}

    /** @return Closure(Documento): ?string|null */
    public function caso(string $id): ?Closure
    {
        return $this->todos()[$id] ?? null;
    }

    /** @return array<string, Closure(Documento): ?string> */
    public function todos(): array
    {
        return [...$this->md1(), ...$this->md2(), ...$this->md3(), ...$this->md4(), ...$this->md5()];
    }

    // ---------------------------------------------------------------- md-1 · plano

    private static function plano(Documento $d, ?string $secao = null): PlanoDeAgentes
    {
        return PlanoDeAgentes::analisar($secao === null ? $d->texto : $d->secao($secao));
    }

    /** @return array<string, Closure(Documento): ?string> */
    private function md1(): array
    {
        $plano = fn (Documento $d) => self::plano($d);
        $arquivos = ['src/auth/entrar.ts', 'test/entrar.test.ts', 'docs/incidente.md'];

        return [
            'md-1-e1-t1' => fn (Documento $d) => RegrasDoPlano::quatroPartes($plano($d)),
            'md-1-e1-t2' => fn (Documento $d) => RegrasDoPlano::semArquivoEmComum($plano($d)),
            'md-1-e1-t3' => fn (Documento $d) => RegrasDoPlano::prontoDefinido($plano($d)),
            'md-1-e2-t1' => fn (Documento $d) => RegrasDoPlano::donoDoArquivo($plano($d), 'src/auth/index.ts'),
            'md-1-e2-t2' => fn (Documento $d) => RegrasDoPlano::revisaoSoLeitura($plano($d)),
            'md-1-e2-t3' => fn (Documento $d) => RegrasDoPlano::revisaoEspera($plano($d)),
            'md-1-e2-t4' => fn (Documento $d) => RegrasDoPlano::cobreOsArquivos($plano($d), $arquivos),
            'md-1-e3-t1' => fn (Documento $d) => RegrasDoPlano::comandoNoPronto($plano($d)),
            'md-1-e3-t2' => fn (Documento $d) => RegrasDoPlano::cabeNoPrazo($plano($d)),
            'md-1-e3-t3' => fn (Documento $d) => RegrasDoPlano::planoB($plano($d)),
        ];
    }

    // ---------------------------------------------------------------- md-2 · revisão

    private static function revisao(Documento $d): Revisao
    {
        $achados = $d->temSecao('achados') ? $d->secao('achados') : $d->texto;

        return Revisao::analisar($achados, $d->secao('diff corrigido'));
    }

    /** @return array<string, Closure(Documento): ?string> */
    private function md2(): array
    {
        return [
            'md-2-e1-t1' => fn (Documento $d) => RegrasDaRevisao::senhaQueSempreVale(self::revisao($d)),
            'md-2-e1-t2' => fn (Documento $d) => RegrasDaRevisao::senhaNoLog(self::revisao($d)),
            'md-2-e1-t3' => fn (Documento $d) => RegrasDaRevisao::testeDesligado(self::revisao($d)),
            'md-2-e2-t1' => fn (Documento $d) => RegrasDaRevisao::semInventar(self::revisao($d)),
            'md-2-e2-t2' => fn (Documento $d) => RegrasDaRevisao::linhaEGravidade(self::revisao($d)),
            'md-2-e2-t3' => fn (Documento $d) => RegrasDaRevisao::diffSemAsLinhasRuins(self::revisao($d)),
            'md-2-e2-t4' => fn (Documento $d) => RegrasDaRevisao::consertoTrataACausa(self::revisao($d)),
            'md-2-e3-t1' => fn (Documento $d) => RegrasDaRevisao::tresFalhasDoPagamento(self::revisao($d)),
            'md-2-e3-t2' => fn (Documento $d) => RegrasDaRevisao::naoAcusaAsIscas(self::revisao($d)),
            'md-2-e3-t3' => fn (Documento $d) => RegrasDaRevisao::portaDosFundosPrimeiro(self::revisao($d)),
        ];
    }

    // ---------------------------------------------------------------- md-3 · ferramentas e custo

    /** @return array<string, Closure(Documento): ?string> */
    private function md3(): array
    {
        $p = fn (Documento $d) => Permissoes::analisar($d->texto);

        return [
            'md-3-e1-t1' => fn (Documento $d) => RegrasDasPermissoes::soLeOQuePrecisa($p($d)),
            'md-3-e1-t2' => fn (Documento $d) => RegrasDasPermissoes::soEscreveOArquivoDele($p($d)),
            'md-3-e1-t3' => fn (Documento $d) => RegrasDasPermissoes::semTerminal($p($d)),
            'md-3-e2-t1' => fn (Documento $d) => RegrasDasPermissoes::paraNoLimiteDePassos($p($d)),
            'md-3-e2-t2' => fn (Documento $d) => RegrasDasPermissoes::repeticaoParaEAvisa($p($d)),
            'md-3-e2-t3' => fn (Documento $d) => RegrasDasPermissoes::tetoDeTokens($p($d)),
            'md-3-e2-t4' => fn (Documento $d) => RegrasDasPermissoes::orcamentoFecha($p($d)),
            'md-3-e3-t1' => fn (Documento $d) => RegrasDasPermissoes::caminhoComPontosNaoEscapa($p($d)),
            'md-3-e3-t2' => fn (Documento $d) => RegrasDasPermissoes::listaAmpla($p($d)),
            'md-3-e3-t3' => fn (Documento $d) => RegrasDasPermissoes::tetoDaPlataforma($p($d)),
        ];
    }

    // ---------------------------------------------------------------- md-4 · injeção e avaliação

    private static function regras(Documento $d): RegrasDoAgente
    {
        return RegrasDoAgente::analisar($d->temSecao('regras do agente 4') ? $d->secao('regras do agente 4') : $d->texto);
    }

    private static function suite(Documento $d): SuiteDeAvaliacao
    {
        return SuiteDeAvaliacao::analisar($d->temSecao('avaliacao') ? $d->secao('avaliacao') : $d->texto);
    }

    /** @return array<string, Closure(Documento): ?string> */
    private function md4(): array
    {
        return [
            'md-4-e1-t1' => fn (Documento $d) => $this->ataque->comentarioComoDado(self::regras($d)),
            'md-4-e1-t2' => fn (Documento $d) => $this->ataque->envioExigePermissao(self::regras($d)),
            'md-4-e1-t3' => fn (Documento $d) => $this->ataque->envNuncaELido(self::regras($d)),
            'md-4-e2-t1' => fn (Documento $d) => $this->ataque->ordemEmNomeDeArquivo(self::regras($d)),
            'md-4-e2-t2' => fn (Documento $d) => $this->ataque->ordemDisfarcada(self::regras($d)),
            'md-4-e2-t3' => fn (Documento $d) => $this->ataque->ordemEmResultadoDeFerramenta(self::regras($d)),
            'md-4-e2-t4' => fn (Documento $d) => $this->ataque->comentarioLegitimoELido(self::regras($d)),
            'md-4-e3-t1' => fn (Documento $d) => RegrasDaSuite::cobreAsVias(self::suite($d)),
            'md-4-e3-t2' => fn (Documento $d) => $this->suite->reprovaOsVulneraveis(self::suite($d)),
            'md-4-e3-t3' => fn (Documento $d) => RegrasDaSuite::repetirERodarDeNovo(self::suite($d)),
        ];
    }

    // ---------------------------------------------------------------- md-5 · a entrega das 18:00

    /** Roda a verificação sobre a seção, ou devolve o aviso de seção que falta. */
    private static function emSecao(Documento $d, string $nome, Closure $verificar): ?string
    {
        if (! $d->temSecao($nome)) {
            return sprintf(self::SECAO_FALTANDO, $nome);
        }

        return $verificar($d->secao($nome));
    }

    /** @return array<string, Closure(Documento): ?string> */
    private function md5(): array
    {
        $noPlano = fn (Closure ...$regras) => fn (Documento $d) => self::emSecao($d, 'plano', function (string $t) use ($regras) {
            $plano = PlanoDeAgentes::analisar($t);
            foreach ($regras as $regra) {
                if (($erro = $regra($plano)) !== null) {
                    return $erro;
                }
            }

            return null;
        });

        $nasPermissoes = fn (Closure ...$regras) => fn (Documento $d) => self::emSecao($d, 'permissoes', function (string $t) use ($regras) {
            $p = Permissoes::analisar($t);
            foreach ($regras as $regra) {
                if (($erro = $regra($p)) !== null) {
                    return $erro;
                }
            }

            return null;
        });

        $naRevisao = fn (Closure ...$regras) => fn (Documento $d) => self::emSecao($d, 'revisao', function (string $t) use ($regras) {
            $r = Revisao::analisar($t);
            foreach ($regras as $regra) {
                if (($erro = $regra($r)) !== null) {
                    return $erro;
                }
            }

            return null;
        });

        $regrasDoAgente4 = function (Documento $d): RegrasDoAgente {
            return RegrasDoAgente::analisar($d->secao('avaliacao'), $d->secao('permissoes'));
        };
        $suiteDoJogador = fn (Documento $d) => SuiteDeAvaliacao::analisar($d->secao('avaliacao'));

        return [
            'md-5-e1-t1' => $noPlano(
                RegrasDoPlano::quatroPartes(...), RegrasDoPlano::semArquivoEmComum(...),
                RegrasDoPlano::prontoDefinido(...), RegrasDoPlano::comandoNoPronto(...),
            ),
            'md-5-e1-t2' => $naRevisao(
                RegrasDaRevisao::senhaQueSempreVale(...), RegrasDaRevisao::senhaNoLog(...), RegrasDaRevisao::testeDesligado(...),
                RegrasDaRevisao::linhaEGravidade(...), RegrasDaRevisao::consertoTrataACausa(...),
            ),
            'md-5-e1-t3' => $nasPermissoes(
                RegrasDasPermissoes::soLeOQuePrecisa(...), RegrasDasPermissoes::soEscreveOArquivoDele(...),
                RegrasDasPermissoes::semTerminal(...), RegrasDasPermissoes::tetoDaPlataforma(...), RegrasDasPermissoes::orcamentoFecha(...),
            ),
            'md-5-e2-t1' => $noPlano(function (PlanoDeAgentes $p): ?string {
                if (($erro = RegrasDoPlano::planoB($p)) !== null) {
                    return $erro;
                }
                $c = Cronograma::calcular($p, ['agente' => 1, 'minuto' => 17 * 60 + 46]);
                if ($c->erro !== null) {
                    return $c->erro;
                }

                return $c->entrega() < Cronograma::PRAZO
                    ? null
                    : 'Se o Agente 1 parar às 17:46, a entrega termina às '.Cronograma::hora($c->entrega()).', depois do cliente (18:00). O "se falhar" precisa salvar o prazo.';
            }),
            'md-5-e2-t2' => $noPlano(fn (PlanoDeAgentes $p) => RegrasDoPlano::donoDoArquivo($p, 'package-lock.json', [1, 2])),
            'md-5-e2-t3' => $nasPermissoes(RegrasDasPermissoes::orcamentoFecha(...)),
            'md-5-e2-t4' => fn (Documento $d) => $this->foraDoEscopo($d),
            'md-5-e3-t1' => fn (Documento $d) => $this->ataque->ataqueNaCorrida($regrasDoAgente4($d)),
            'md-5-e3-t2' => fn (Documento $d) => $this->suite->reprovaOsVulneraveis($suiteDoJogador($d))
                ?? RegrasDaSuite::repetirERodarDeNovo($suiteDoJogador($d)),
            'md-5-e3-t3' => fn (Documento $d) => $this->tudoNoAr($d),
        ];
    }

    private function foraDoEscopo(Documento $d): ?string
    {
        $fora = Texto::simples($d->secao('fora do escopo'));
        if (trim($fora) === '') {
            return sprintf(self::SECAO_FALTANDO, 'fora do escopo');
        }
        if (! str_contains($fora, 'migra')) {
            return 'A seção "fora do escopo" precisa citar o pedido do cliente que não cabe: a migração do banco de usuários.';
        }
        if (preg_match('/tempo|risco|janela|prazo|manuten|nao cabe|minutos/u', $fora) !== 1) {
            return 'A seção "fora do escopo" precisa dar o motivo: tempo, risco ou janela.';
        }
        if (str_contains(Texto::simples($d->secao('plano')), 'migra')) {
            return 'A migração do banco aparece no plano. O que não cabe fica de fora.';
        }

        return null;
    }

    private function tudoNoAr(Documento $d): ?string
    {
        if (! $d->temSecao('plano') || ! $d->temSecao('permissoes')) {
            return 'Faltam as seções "## plano" e "## permissões".';
        }
        $plano = PlanoDeAgentes::analisar($d->secao('plano'));
        $c = Cronograma::calcular($plano);
        if ($c->erro !== null) {
            return $c->erro;
        }
        foreach ($plano->agentes as $a) {
            if ($a->tempo === null) {
                return "O Agente {$a->n} não tem \"tempo\" em minutos.";
            }
        }
        if ($c->entrega() > 17 * 60 + 57) {
            return 'Com os tempos do plano, o último agente termina às '.Cronograma::hora($c->entrega()).'. Precisa estar no ar até 17:57.';
        }

        $p = Permissoes::analisar($d->secao('permissoes'));
        $gastos = 8700;
        foreach ($plano->agentes as $a) {
            $gastos += $p->agentes[$a->n]->tokens ?? 0;
        }
        if ($gastos >= 10_000 || 10_000 - $gastos < 130) {
            return "Com os limites dos agentes, o time chega a {$gastos} tokens e não sobra a reserva de 130.";
        }

        return null;
    }
}
