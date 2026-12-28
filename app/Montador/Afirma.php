<?php

namespace App\Montador;

/**
 * As conferências dos testes escondidos. Cada uma reprova com uma mensagem que não revela o valor esperado nem o
 * obtido: os testes trocam os dados por outros que o jogador não vê, e mostrar "esperado x, obtido y" abriria o
 * gabarito (e deixaria o programa copiar o dado escondido para a tela). O que se diz é só o que não depende deles:
 * qual registrador, se o programa chegou a mexer nele e quanto gastou do limite.
 *
 * Cada falha leva também o "obtido x esperado" (`TesteFalhou::$exemplo`), que o CorretorAssembly só mostra quando o
 * teste é o do exemplo do enunciado, aquele cujos dados o jogador já vê.
 */
final class Afirma
{
    /** @param array<string, int> $esperado */
    public static function registradores(Execucao $e, array $esperado): void
    {
        foreach ($esperado as $nome => $valor) {
            $obtido = $e->reg($nome);
            if ($obtido !== $valor) {
                $dica = $obtido === Bancada::SUJO ? ' O programa não chegou a mudar '.$nome.': ele ainda tem o valor de antes de rodar.' : '';
                throw TesteFalhou::comExemplo(
                    "{$nome} não terminou com o valor esperado.{$dica}",
                    sprintf(strlen($nome) === 2 && in_array($nome[1], ['L', 'H'], true) ? '%s = 0x%02X, esperado 0x%02X' : '%s = 0x%04X, esperado 0x%04X', $nome, $obtido, $valor),
                );
            }
        }
    }

    public static function saida(Execucao $e, string $esperada): void
    {
        if ($e->saida !== $esperada) {
            throw TesteFalhou::comExemplo('O texto impresso pelo programa não é o esperado.', 'imprimiu «'.self::visivel($e->saida).'», esperado «'.self::visivel($esperada).'»');
        }
    }

    /** Confere uma linha (a partir de 1) do que foi impresso. */
    public static function linha(Execucao $e, int $numero, string $esperada): void
    {
        $linhas = explode("\r\n", $e->saida);
        if (($linhas[$numero - 1] ?? null) !== $esperada) {
            throw new TesteFalhou("A linha {$numero} do que foi impresso não é a esperada.");
        }
    }

    /** O conteúdo de uma variável de texto (DB) depois da execução. */
    public static function texto(Execucao $e, string $variavel, string $esperado): void
    {
        $endereco = $e->enderecoDe($variavel);
        if ($endereco === null) {
            throw new TesteFalhou("O programa precisa declarar a variável {$variavel}.");
        }
        $obtido = $e->bytes($endereco, strlen($esperado));
        if ($obtido !== $esperado) {
            throw TesteFalhou::comExemplo("O conteúdo de {$variavel} não ficou como esperado.", "{$variavel} = «".self::visivel($obtido).'», esperado «'.self::visivel($esperado).'»');
        }
    }

    /** Texto que o jogador possa ler numa mensagem: quebra de linha vira ↵ e o que não imprime vira ponto. */
    private static function visivel(string $texto): string
    {
        $texto = str_replace(["\r\n", "\n", "\r"], '↵', $texto);

        return (string) preg_replace('/[^\x20-\x7E↵]/u', '.', mb_scrub($texto, 'UTF-8'));
    }

    public static function instrucoesAte(Execucao $e, int $maximo): void
    {
        if ($e->instrucoes > $maximo) {
            throw new TesteFalhou("O programa gastou instruções demais para este teste: usou {$e->instrucoes} e o limite é {$maximo}.");
        }
    }

    public static function pilhaAte(Execucao $e, int $bytes): void
    {
        if ($e->profundidadeDaPilha > $bytes) {
            throw new TesteFalhou('A pilha cresceu mais do que o necessário.');
        }
    }

    public static function terminouComInt21(Execucao $e): void
    {
        if ($e->encerramento !== 'int21_4c') {
            throw new TesteFalhou('O programa deveria terminar com a função 4CH da INT 21H.');
        }
    }

    /**
     * Nenhuma escrita na memória de dados fora das variáveis dadas (a pilha não conta).
     *
     * @param  list<string>  $variaveis
     */
    public static function escritasSoEm(Execucao $e, array $variaveis): void
    {
        $faixas = [];
        foreach ($variaveis as $nome) {
            $v = $e->imagem->variaveis[strtoupper($nome)] ?? null;
            if ($v !== null) {
                $faixas[] = [$v['endereco'], $v['endereco'] + $v['bytes']];
            }
        }
        foreach (self::escritas($e) as $a) {
            $dentro = false;
            foreach ($faixas as [$ini, $fim]) {
                $dentro = $dentro || ($a >= $ini && $a < $fim);
            }
            if (! $dentro) {
                throw new TesteFalhou('O programa escreveu na memória fora do lugar permitido.');
            }
        }
    }

    public static function semEscritasEm(Execucao $e, string $variavel): void
    {
        $v = $e->imagem->variaveis[strtoupper($variavel)] ?? null;
        if ($v === null) {
            throw new TesteFalhou("O programa precisa declarar a variável {$variavel}.");
        }
        foreach (self::escritas($e) as $a) {
            if ($a >= $v['endereco'] && $a < $v['endereco'] + $v['bytes']) {
                throw new TesteFalhou("O programa escreveu em {$variavel}, que não precisava mudar.");
            }
        }
    }

    public static function semEscritas(Execucao $e): void
    {
        if (self::escritas($e) !== []) {
            throw new TesteFalhou('O programa escreveu na memória, mas não precisava.');
        }
    }

    /** @return list<int> endereços de dados escritos (a pilha fica fora) */
    private static function escritas(Execucao $e): array
    {
        $enderecos = [];
        foreach ($e->traco->passos as $passo) {
            foreach ($passo['memoria'] ?? [] as $w) {
                $enderecos[] = $w['endereco'];
            }
        }

        return $enderecos;
    }
}
