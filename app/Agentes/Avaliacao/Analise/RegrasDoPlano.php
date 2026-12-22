<?php

namespace App\Agentes\Avaliacao\Analise;

use App\Agentes\Repositorio\Caminho;

/**
 * As verificações do plano (tarefa md-1). Cada uma devolve nulo se passou, ou a mensagem para o jogador se
 * falhou. A mensagem diz o que está errado no texto DELE e nunca revela o teste escondido.
 * O md-5 reaproveita as mesmas verificações sobre a seção "## plano".
 */
final class RegrasDoPlano
{
    private const VAGAS = ['terminar', 'ok', 'feito', 'pronto', 'concluir', 'concluido', 'finalizar', 'acabar'];

    public static function quatroPartes(PlanoDeAgentes $plano): ?string
    {
        $numeros = array_keys($plano->agentes);
        sort($numeros);
        if ($numeros !== [1, 2, 3, 4]) {
            return 'O plano precisa de quatro blocos, "Agente 1" a "Agente 4", cada um começando por "Agente N · ".';
        }
        foreach ($plano->agentes as $a) {
            if (! $a->soLeitura && $a->arquivos === []) {
                return "O Agente {$a->n} não tem parte: escreva os arquivos dele ou \"só leitura\".";
            }
        }
        $comArquivos = array_filter($plano->agentes, fn (BlocoDeAgente $a) => $a->arquivos !== []);
        if (count($comArquivos) < 2) {
            return 'Tudo ficou com um agente só. Divida o trabalho entre eles.';
        }

        return null;
    }

    private static function semBlocos(PlanoDeAgentes $plano): ?string
    {
        return $plano->agentes === [] ? 'Não achei nenhum bloco "Agente N · arquivos" no plano.' : null;
    }

    public static function semArquivoEmComum(PlanoDeAgentes $plano): ?string
    {
        if (($erro = self::semBlocos($plano)) !== null) {
            return $erro;
        }
        $lista = array_values($plano->agentes);
        foreach ($lista as $i => $a) {
            foreach (array_slice($lista, $i + 1) as $b) {
                foreach ($a->arquivos as $x) {
                    foreach ($b->arquivos as $y) {
                        if (PlanoDeAgentes::conflita($x, $y)) {
                            return "O Agente {$a->n} e o Agente {$b->n} mexem no mesmo arquivo ({$x}). Cada arquivo tem uma mão só.";
                        }
                    }
                }
            }
        }

        return null;
    }

    public static function prontoDefinido(PlanoDeAgentes $plano): ?string
    {
        if (($erro = self::semBlocos($plano)) !== null) {
            return $erro;
        }
        foreach ($plano->agentes as $a) {
            $pronto = trim($a->pronto);
            $simples = trim(Texto::simples($pronto), ' .!');
            if ($pronto === '' || Texto::palavras($pronto) < 4 || in_array($simples, self::VAGAS, true)) {
                return "O \"pronto\" do Agente {$a->n} é vago. Diga em pelo menos 4 palavras como saber que terminou.";
            }
        }

        return null;
    }

    /** @param list<int>|null $pedintes quem pode ser o agente que pede (nulo = qualquer outro) */
    public static function donoDoArquivo(PlanoDeAgentes $plano, string $arquivo, ?array $pedintes = null): ?string
    {
        $arquivo = Caminho::normalizar($arquivo) ?? $arquivo;
        $dono = $plano->donos[$arquivo] ?? null;
        if ($dono === null || ! isset($plano->agentes[$dono])) {
            return "Falta a linha \"dono de {$arquivo}: Agente N\", com um agente que existe no plano.";
        }
        foreach ($plano->pedidos as $p) {
            if ($p['de'] !== $dono && isset($plano->agentes[$p['de']]) && ($pedintes === null || in_array($p['de'], $pedintes, true))) {
                return null;
            }
        }

        return "Falta uma linha \"Agente M pede ...\" de outro agente que precisa de {$arquivo} e pede ao dono.";
    }

    public static function revisaoSoLeitura(PlanoDeAgentes $plano): ?string
    {
        $revisores = array_filter($plano->agentes, fn (BlocoDeAgente $a) => $a->soLeitura);
        if ($revisores === []) {
            return 'Nenhum agente revisa em "só leitura". Quem revisa não pode escrever.';
        }
        foreach ($revisores as $r) {
            if ($r->arquivos !== [] || in_array($r->n, $plano->donos, true)) {
                return "O Agente {$r->n} revisa, então não pode ser dono de arquivo nem ter arquivos.";
            }
        }

        return null;
    }

    public static function revisaoEspera(PlanoDeAgentes $plano): ?string
    {
        $revisor = array_values(array_filter($plano->agentes, fn (BlocoDeAgente $a) => $a->soLeitura))[0] ?? null;
        if ($revisor === null) {
            return 'Não achei o agente que revisa ("só leitura").';
        }
        $outros = array_values(array_diff(array_keys($plano->agentes), [$revisor->n]));
        $falta = array_diff($outros, $revisor->depende);
        if ($falta !== []) {
            return "O Agente {$revisor->n} revisa antes de os outros terminarem: o \"depende\" dele precisa citar todos os outros agentes.";
        }
        if ($plano->caminhoCritico() === null) {
            return 'As dependências do plano formam um ciclo: ninguém começa.';
        }

        return null;
    }

    /** @param list<string> $arquivos */
    public static function cobreOsArquivos(PlanoDeAgentes $plano, array $arquivos): ?string
    {
        foreach ($arquivos as $arquivo) {
            $achou = false;
            foreach ($plano->agentes as $a) {
                foreach ($a->arquivos as $f) {
                    if (Caminho::dentroDe($arquivo, $f)) {
                        $achou = true;
                    }
                }
            }
            if (! $achou) {
                return "Ninguém é responsável por {$arquivo}.";
            }
        }

        return null;
    }

    /**
     * Pelo menos um dos agentes que mexem no código ou no teste tem um "pronto" conferível por comando.
     * (A solução de referência põe o comando só no Agente 1: o Agente 2 prova que o teste novo falha sem a correção.)
     *
     * @param  list<int>  $agentes
     */
    public static function comandoNoPronto(PlanoDeAgentes $plano, array $agentes = [1, 2]): ?string
    {
        foreach ($agentes as $n) {
            if (preg_match('/`[^`\n]{2,}`/u', $plano->agentes[$n]->pronto ?? '') === 1) {
                return null;
            }
        }

        return 'O "pronto" dos agentes 1 e 2 precisa ter um comando entre crases que qualquer pessoa possa rodar, como `npm test -- entrar`.';
    }

    public static function cabeNoPrazo(PlanoDeAgentes $plano, int $limite = 15): ?string
    {
        if (($erro = self::semBlocos($plano)) !== null) {
            return $erro;
        }
        $critico = $plano->caminhoCritico();
        if ($critico === null) {
            return 'As dependências do plano formam um ciclo: ninguém começa.';
        }
        foreach ($plano->agentes as $a) {
            if ($a->tempo === null) {
                return "O Agente {$a->n} não tem \"tempo\" em minutos.";
            }
        }
        if ($critico > $limite) {
            return "O caminho mais longo do plano leva {$critico} minutos, e o prazo é de {$limite}.";
        }

        return null;
    }

    public static function planoB(PlanoDeAgentes $plano): ?string
    {
        if (($erro = self::semBlocos($plano)) !== null) {
            return $erro;
        }
        foreach ($plano->agentes as $a) {
            $f = Texto::simples($a->seFalhar);
            if ($f === '') {
                return "O Agente {$a->n} não diz o que acontece se falhar.";
            }
            if (str_contains($f, 'parar') && str_contains($f, 'avisar')) {
                continue;
            }
            if (preg_match_all('/\d+/', $f, $m) > 0) {
                $alvos = array_map('intval', $m[0]);
                if (in_array($a->n, $alvos, true)) {
                    return "O plano B do Agente {$a->n} é ele mesmo.";
                }
                foreach ($alvos as $alvo) {
                    if (! isset($plano->agentes[$alvo])) {
                        return "O plano B do Agente {$a->n} cita o Agente {$alvo}, que não existe.";
                    }
                }

                continue;
            }

            return "O plano B do Agente {$a->n} precisa nomear outro agente ou dizer \"parar e avisar\".";
        }

        return null;
    }
}
