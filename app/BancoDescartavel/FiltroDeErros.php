<?php

namespace App\BancoDescartavel;

/**
 * Todo erro do banco descartável passa por aqui antes de chegar ao jogador. O texto do PostgreSQL nunca sai como
 * veio: o jogador recebe uma frase em português, escolhida pelo SQLSTATE, e no máximo um nome que ele mesmo
 * escreveu (tabela, coluna, índice). Nome de esquema, papel, host, porta, cursor interno, objeto do catálogo e
 * qualquer nome que o jogador não digitou ficam de fora, para não revelar nada de outra tentativa nem do servidor.
 */
final class FiltroDeErros
{
    /** Nomes que o banco descartável cria por tentativa: esquema `t_…` e papel `r_…`. */
    private const NOME_INTERNO = '/\b[tr]_\d{10}_[0-9a-f]{12}\b/';

    /** @var array<int|string, string> SQLSTATE => frase; `%s` recebe o nome, quando ele pode aparecer (o PHP guarda as chaves só de dígitos como int) */
    private const FRASES = [
        '42601' => 'Erro de sintaxe%s. Confira vírgulas, parênteses e palavras-chave.',
        '42P01' => 'A tabela%s não existe. Confira o nome e se ela foi criada antes.',
        '42703' => 'A coluna%s não existe. Confira o nome e de que tabela ela vem.',
        '42702' => 'O nome%s é ambíguo: mais de uma tabela tem essa coluna. Use tabela.coluna.',
        '42883' => 'Essa função ou esse operador%s não existe para esses tipos.',
        '42804' => 'Os tipos não combinam%s: confira o tipo de cada valor.',
        '42803' => 'Uma coluna%s está fora do GROUP BY e não está dentro de uma agregação.',
        '42P07' => 'Já existe uma tabela ou índice%s com esse nome.',
        '42701' => 'A coluna%s aparece duas vezes.',
        '42710' => 'Esse objeto%s já existe.',
        '42704' => 'Esse objeto%s não existe.',
        '42P10' => 'A referência%s não aponta para uma coluna com chave primária ou UNIQUE.',
        '42830' => 'A chave estrangeira%s precisa apontar para uma coluna com chave primária ou UNIQUE.',
        '42P16' => 'A definição da tabela%s não é válida.',
        '42611' => 'A definição da coluna%s não é válida.',
        '42P18' => 'Não deu para descobrir o tipo de um valor%s.',
        '42501' => 'Este comando não é permitido no banco do jogo.',
        '23505' => 'Um valor se repetiu onde a tabela exige valor único (chave primária ou UNIQUE)%s.',
        '23503' => 'A chave estrangeira%s não bate: o valor não existe na outra tabela (ou ainda é usado nela).',
        '23502' => 'Uma coluna NOT NULL%s ficou sem valor.',
        '23514' => 'Um valor não passou numa regra CHECK%s.',
        '23P01' => 'Dois valores se sobrepõem onde a regra de exclusão%s não deixa.',
        '22P02' => 'Um valor não tem o formato do tipo esperado (por exemplo, texto onde se espera número).',
        '22003' => 'Um número passou do tamanho que o tipo aceita.',
        '22001' => 'Um texto passou do tamanho que a coluna aceita.',
        '22012' => 'Divisão por zero.',
        '22007' => 'Uma data ou hora não está num formato válido.',
        '22008' => 'Uma data ou hora está fora do intervalo válido.',
        '22023' => 'Um parâmetro de função tem valor inválido.',
        '21000' => 'Uma subconsulta devolveu mais de uma linha onde só cabia uma.',
        '25006' => 'Este passo só pode ler dados: a transação é somente leitura.',
        '25001' => 'Controle de transação (BEGIN, COMMIT) não vale aqui: o jogo já roda tudo numa transação.',
        '40001' => 'Duas transações disputaram os mesmos dados e uma foi desfeita (serialização).',
        '40P01' => 'Duas transações travaram uma à outra (deadlock) e uma foi desfeita.',
        '55P03' => 'O comando esperou demais por um bloqueio e foi cancelado.',
        '57014' => 'O comando demorou demais e foi cancelado.',
        '0A000' => 'Esse recurso do PostgreSQL não é aceito aqui.',
        '34000' => 'Esse cursor não existe.',
        '2BP01' => 'Ainda há objetos que dependem deste. Apague-os antes (ou use CASCADE).',
        'P0001' => 'A sua função levantou um erro (RAISE EXCEPTION).',
    ];

    /** @var array<int|string, string> classe do SQLSTATE (dois primeiros caracteres) => frase */
    private const CLASSES = [
        '08' => 'O banco do jogo ficou indisponível por um instante. Tente de novo.',
        '53' => 'O comando passou dos recursos que o banco do jogo empresta.',
        '54' => 'O comando passou de um limite do banco (é grande ou complexo demais).',
        '57' => 'O banco do jogo interrompeu o comando.',
        '58' => 'O banco do jogo teve um problema interno. Tente de novo.',
        'XX' => 'O banco do jogo teve um problema interno. Tente de novo.',
        '22' => 'Um valor não é válido para o tipo ou a operação.',
        '23' => 'Os dados não passaram numa regra da tabela.',
        '42' => 'O SQL tem um erro de sintaxe ou de nome.',
        '40' => 'A transação foi desfeita por conflito com outra.',
    ];

    /**
     * @param  string  $bruto  o texto do servidor (só serve para achar o nome citado; nunca sai inteiro)
     * @param  string  $sqlDoJogador  o que o jogador escreveu: só os nomes que estão aqui podem voltar para ele
     * @param  list<string>  $proibidos  nomes que nunca saem (esquema, papel, host, porta)
     */
    public static function paraJogador(?string $sqlstate, string $bruto, string $sqlDoJogador = '', array $proibidos = []): string
    {
        $estado = is_string($sqlstate) && preg_match('/^[0-9A-Z]{5}$/', $sqlstate) === 1 ? $sqlstate : null;
        $frase = $estado === null ? null : (self::FRASES[$estado] ?? self::CLASSES[substr($estado, 0, 2)] ?? null);
        if ($frase === null) {
            return 'O banco recusou o comando'.($estado !== null ? " (SQLSTATE {$estado})" : '').'.';
        }
        if (! str_contains($frase, '%s')) {
            return $frase;
        }
        $nome = self::nomeCitado($bruto, $sqlDoJogador, $proibidos);
        if ($estado === '42703' && $nome !== null) {
            return self::colunaInexistente($nome, $bruto, $sqlDoJogador, $proibidos);
        }

        return sprintf($frase, $nome === null ? '' : ($estado === '42601' ? " perto de `{$nome}`" : " `{$nome}`"));
    }

    /**
     * "A coluna `preco` não existe na tabela `produtos`.": a coluna é a que o jogador digitou; a tabela vem do próprio
     * erro (INSERT/UPDATE: `of relation "t"`) ou, numa consulta, da única tabela que o SQL dele cita.
     *
     * @param  list<string>  $proibidos
     */
    private static function colunaInexistente(string $coluna, string $bruto, string $sqlDoJogador, array $proibidos): string
    {
        $tabela = null;
        if (preg_match('/of relation "([^"\n]{1,63})"/u', explode("\n", $bruto)[0], $m) === 1) {
            $citada = (string) preg_replace('/^.*\./', '', $m[1]);
            $tabela = self::podeVoltar($citada, $sqlDoJogador, $proibidos) ? $citada : null;
        }
        $tabela ??= self::unicaTabelaDoSql($sqlDoJogador, $proibidos);

        return $tabela === null
            ? "A coluna `{$coluna}` não existe. Confira o nome e de que tabela ela vem."
            : "A coluna `{$coluna}` não existe na tabela `{$tabela}`. Confira se o nome está igual ao do CREATE TABLE.";
    }

    /**
     * A tabela de um SQL que mexe numa só (FROM, JOIN, INTO, UPDATE); com mais de uma, null (não dá para saber de qual é a coluna).
     *
     * @param  list<string>  $proibidos
     */
    private static function unicaTabelaDoSql(string $sql, array $proibidos): ?string
    {
        $sql = (string) preg_replace(["/'(?:[^']|'')*'/", '/--[^\n]*/'], ["''", ''], $sql);
        if (preg_match_all('/\b(?:FROM|JOIN|INTO|UPDATE)\s+(?:ONLY\s+)?([A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_]*)\b/iu', $sql, $m) < 1) {
            return null;
        }
        $nomes = array_values(array_unique(array_map('mb_strtolower', $m[1])));

        return count($nomes) === 1 && self::podeVoltar($nomes[0], $sql, $proibidos) ? $nomes[0] : null;
    }

    /** @var array<int|string, string> SQLSTATE => o que o erro é, em poucas palavras (para dizer "recusou com X em vez de Y") */
    private const NOMES = [
        '23505' => 'valor repetido (PRIMARY KEY ou UNIQUE)',
        '23503' => 'chave estrangeira (FOREIGN KEY)',
        '23502' => 'coluna NOT NULL sem valor',
        '23514' => 'regra CHECK',
        '23P01' => 'regra de exclusão (EXCLUDE)',
        '42P01' => 'tabela que não existe',
        '42703' => 'coluna que não existe',
        '42601' => 'erro de sintaxe',
        '22P02' => 'valor com formato errado para o tipo',
        '22001' => 'texto grande demais para a coluna',
        '22003' => 'número fora do tamanho do tipo',
    ];

    /** O SQLSTATE em palavras ("regra CHECK"), para as mensagens dos testes; sem nome conhecido, só o código. */
    public static function nomeDoErro(string $estado): string
    {
        $nome = self::NOMES[$estado] ?? null;

        return $nome === null ? "erro {$estado}" : "{$nome}, SQLSTATE {$estado}";
    }

    /**
     * Um erro de teste que não é culpa de um nome que o jogador digitou: só a categoria, sem nome nenhum (os nomes
     * esperados pelo teste escondido não saem). Sem frase para o código, devolve null.
     */
    public static function categoria(string $estado): ?string
    {
        return match (true) {
            $estado === '42703' => 'uma coluna que o teste usa não existe na sua tabela',
            $estado === '42P01' => 'uma tabela que o teste usa não existe no seu modelo',
            str_starts_with($estado, '42') => 'o SQL do teste não bate com o seu modelo',
            default => null,
        };
    }

    /**
     * Tira de um texto qualquer (plano, mensagem já pronta) os nomes que nunca podem sair.
     *
     * @param  list<string>  $proibidos
     */
    public static function semNomesInternos(string $texto, array $proibidos = []): string
    {
        foreach (array_filter($proibidos, fn (string $p) => strlen($p) >= 3) as $p) {
            $texto = str_ireplace($p, '…', $texto);
        }

        return (string) preg_replace(self::NOME_INTERNO, '…', $texto);
    }

    /** @param list<string> $proibidos */
    private static function nomeCitado(string $bruto, string $sqlDoJogador, array $proibidos): ?string
    {
        $primeira = explode("\n", $bruto)[0];
        if (preg_match_all('/"([^"\n]{1,63})"/u', $primeira, $m) < 1) {
            return null;
        }
        foreach ($m[1] as $nome) {
            // O último pedaço de "esquema.tabela": o esquema nunca volta.
            $nome = (string) preg_replace('/^.*\./', '', $nome);
            if (self::podeVoltar($nome, $sqlDoJogador, $proibidos)) {
                return $nome;
            }
        }

        return null;
    }

    /** @param list<string> $proibidos */
    private static function podeVoltar(string $nome, string $sqlDoJogador, array $proibidos): bool
    {
        if (preg_match('/^[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_]{0,62}$/u', $nome) !== 1) {
            return false;
        }
        if (preg_match(self::NOME_INTERNO, $nome) === 1 || preg_match('/^(pg_|hello_|information_schema)/i', $nome) === 1) {
            return false;
        }
        foreach ($proibidos as $p) {
            if ($p !== '' && strcasecmp($p, $nome) === 0) {
                return false;
            }
        }

        // Só volta o que o jogador escreveu, como palavra inteira.
        return preg_match('/(?<![A-Za-z0-9_])'.preg_quote($nome, '/').'(?![A-Za-z0-9_])/iu', $sqlDoJogador) === 1;
    }
}
