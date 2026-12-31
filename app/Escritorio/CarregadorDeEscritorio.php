<?php

namespace App\Escritorio;

use JsonException;
use Throwable;

/**
 * Lê docs/escritorios/<ano>.json, confere o contrato (docs/v2/arquitetura.md) e devolve o conteúdo montado campo a campo.
 *
 * O ano só sai da lista fixa de `Catalogo`. Arquivo ausente, grande demais, ilegível ou fora do contrato vira `null`
 * (a fase usa a mesa de hoje, sem escritório); o motivo vai só para o log, nunca para o jogador.
 */
class CarregadorDeEscritorio
{
    public const MAX_BYTES = 65_536;

    public const ID_WAYPOINT = '/^w-[a-z0-9-]{1,30}$/';

    public const ID_OBJETO = '/^obj-[a-z0-9-]{1,30}$/';

    public const ID_CURTO = '/^[a-z]{2,20}$/';

    public const ID_DE_MENSAGEM = '/^[a-z]{1,5}-\d{1,2}(-[a-z0-9]{1,12})*$/';

    /** Campos que o contrato proíbe em qualquer lugar do arquivo: pista, solução, teste e código nunca saem do escritório. */
    private const CAMPOS_PROIBIDOS = ['solucao', 'solucao_comentada', 'pista', 'pistas', 'dica', 'dicas', 'codigo', 'code', 'fim', 'testes', 'restricoes', 'gabarito', 'hl'];

    private const TAMANHO_DO_TEXTO = 200;

    /** @var array<int, ConteudoDoEscritorio|false> */
    private array $cache = [];

    public function __construct(private readonly string $pasta) {}

    public static function daConfig(): self
    {
        return new self((string) config('hello.escritorio_pasta'));
    }

    public function daFase(int $fase): ?ConteudoDoEscritorio
    {
        $ano = Catalogo::anoDaFase($fase);

        return $ano === null ? null : $this->doAno($ano);
    }

    public function doAno(int $ano): ?ConteudoDoEscritorio
    {
        if (! in_array($ano, Catalogo::anos(), true)) {
            return null;
        }

        $c = $this->cache[$ano] ??= $this->montar($ano) ?? false;

        return $c === false ? null : $c;
    }

    /**
     * Os problemas de um documento já lido (lista vazia = dentro do contrato).
     *
     * @param  array<mixed>  $d
     * @return list<string>
     */
    public static function validar(array $d, ?int $anoEsperado = null): array
    {
        $erros = [];

        self::varrer($d, '', $erros);

        $ano = $d['ano'] ?? null;
        $fase = $d['fase'] ?? null;
        if (! is_int($ano) || Catalogo::faseDoAno($ano) === null) {
            $erros[] = 'ano ausente ou fora da lista fixa de escritórios.';
        } elseif ($anoEsperado !== null && $ano !== $anoEsperado) {
            $erros[] = "ano {$ano} não bate com o nome do arquivo ({$anoEsperado}).";
        }
        if (! is_int($fase) || ! is_int($ano) || Catalogo::faseDoAno($ano) !== $fase) {
            $erros[] = 'fase ausente ou não é a fase do ano.';
        }

        self::texto($d, 'titulo', 60, $erros);
        self::texto($d, 'descricao_da_cena', 120, $erros);

        $cena = is_array($d['cena'] ?? null) ? $d['cena'] : [];
        $largura = self::inteiro($cena, 'largura', 200, 4000, $erros, 'cena.');
        $altura = self::inteiro($cena, 'altura', 200, 4000, $erros, 'cena.');
        self::inteiro($cena, 'recorte_celular', 200, 4000, $erros, 'cena.');
        if (array_key_exists('piso', $cena) && (! is_string($cena['piso']) || preg_match('/^#[0-9a-fA-F]{6}$/', $cena['piso']) !== 1)) {
            $erros[] = 'cena.piso deve ser uma cor no formato #RRGGBB.';
        }

        // Waypoints e ligações: o grafo por onde o dev anda.
        $waypoints = [];
        $lista = $d['waypoints'] ?? null;
        if (! is_array($lista) || ! array_is_list($lista) || count($lista) < 2 || count($lista) > 20) {
            $erros[] = 'waypoints deve ser uma lista de 2 a 20 itens.';
        } else {
            foreach ($lista as $i => $w) {
                $n = $i + 1;
                if (! is_array($w) || ! is_string($w['id'] ?? null) || preg_match(self::ID_WAYPOINT, $w['id']) !== 1) {
                    $erros[] = "waypoint {$n}: id fora da forma \"w-xt\".";

                    continue;
                }
                if (isset($waypoints[$w['id']])) {
                    $erros[] = "waypoint {$w['id']} repetido.";
                }
                $x = self::inteiro($w, 'x', 0, $largura ?: 4000, $erros, "waypoint {$w['id']}.");
                $y = self::inteiro($w, 'y', 0, $altura ?: 4000, $erros, "waypoint {$w['id']}.");
                $waypoints[$w['id']] = [$x, $y];
            }
        }

        $arestas = [];
        $ligacoes = $d['ligacoes'] ?? null;
        if (! is_array($ligacoes) || ! array_is_list($ligacoes)) {
            $erros[] = 'ligacoes ausente ou não é uma lista.';
        } else {
            foreach ($ligacoes as $l) {
                if (! is_array($l) || count($l) !== 2 || ! is_string($l[0] ?? null) || ! is_string($l[1] ?? null)) {
                    $erros[] = 'ligacao deve ser um par de waypoints.';

                    continue;
                }
                if (! isset($waypoints[$l[0]], $waypoints[$l[1]]) || $l[0] === $l[1]) {
                    $erros[] = "ligacao [{$l[0]}, {$l[1]}] usa waypoint que não existe, ou liga um ponto a ele mesmo.";

                    continue;
                }
                $arestas[] = $l;
            }
            if ($waypoints !== [] && ! self::conexo(array_keys($waypoints), $arestas)) {
                $erros[] = 'o grafo de waypoints não é conexo: há ponto onde o dev não chega.';
            }
        }

        $dev = is_array($d['dev'] ?? null) ? $d['dev'] : [];
        $ancora = $dev['ancora'] ?? null;
        if (! is_array($ancora) || count($ancora) !== 2 || ! is_int($ancora[0] ?? null) || ! is_int($ancora[1] ?? null)) {
            $erros[] = 'dev.ancora deve ser [x, y] com inteiros.';
        }
        if (! is_string($dev['inicio'] ?? null) || ! isset($waypoints[$dev['inicio']])) {
            $erros[] = 'dev.inicio deve ser um waypoint que existe.';
        }
        if (array_key_exists('escala', $dev) && (! (is_int($dev['escala']) || is_float($dev['escala'])) || $dev['escala'] < Catalogo::ESCALA_MINIMA_DO_DEV || $dev['escala'] > 1)) {
            $erros[] = 'dev.escala deve ser um número de '.Catalogo::ESCALA_MINIMA_DO_DEV.' a 1.';
        }
        $extra = array_diff(array_keys($dev), ['ancora', 'inicio', 'escala']);
        if ($extra !== []) {
            $erros[] = 'dev tem campo fora do contrato: '.implode(', ', $extra).'.';
        }

        // Objetos.
        $objetos = [];
        $tipos = [];
        $numeros = [];
        $atalhos = [];
        $pares = [];
        $lista = $d['objetos'] ?? null;
        if (! is_array($lista) || ! array_is_list($lista) || $lista === [] || count($lista) > 40) {
            $erros[] = 'objetos deve ser uma lista de 1 a 40 itens.';
            $lista = [];
        }
        foreach ($lista as $i => $o) {
            $n = $i + 1;
            if (! is_array($o) || ! is_string($o['id'] ?? null) || preg_match(self::ID_OBJETO, $o['id']) !== 1) {
                $erros[] = "objeto {$n}: id fora da forma \"obj-xt\".";

                continue;
            }
            $id = $o['id'];
            if (isset($objetos[$id])) {
                $erros[] = "objeto {$id} repetido.";
            }
            $objetos[$id] = $o;
            $tipo = $o['tipo'] ?? null;
            if (! is_string($tipo) || ! in_array($tipo, Catalogo::TIPOS, true)) {
                $erros[] = "{$id}: tipo fora da lista (".implode(', ', Catalogo::TIPOS).').';
                $tipo = '';
            }
            $tipos[$tipo][] = $id;
            self::texto($o, 'rotulo', 60, $erros, "{$id}.");
            self::texto($o, 'descricao', self::TAMANHO_DO_TEXTO, $erros, "{$id}.");
            self::texto($o, 'chegada', 80, $erros, "{$id}.");

            $numero = self::inteiro($o, 'numero', 1, 99, $erros, "{$id}.");
            if (isset($numeros[$numero])) {
                $erros[] = "{$id}: numero {$numero} já é de {$numeros[$numero]}.";
            }
            $numeros[$numero] = $id;

            if (array_key_exists('atalho', $o)) {
                $a = self::inteiro($o, 'atalho', 1, 9, $erros, "{$id}.");
                if (isset($atalhos[$a])) {
                    $erros[] = "{$id}: atalho {$a} já é de {$atalhos[$a]}.";
                }
                $atalhos[$a] = $id;
            }

            $area = is_array($o['area'] ?? null) ? $o['area'] : [];
            $ax = self::inteiro($area, 'x', 0, $largura ?: 4000, $erros, "{$id}.area.");
            $ay = self::inteiro($area, 'y', 0, $altura ?: 4000, $erros, "{$id}.area.");
            $aw = self::inteiro($area, 'w', 1, $largura ?: 4000, $erros, "{$id}.area.");
            $ah = self::inteiro($area, 'h', 1, $altura ?: 4000, $erros, "{$id}.area.");
            if ($largura !== 0 && $altura !== 0 && ($ax + $aw > $largura || $ay + $ah > $altura)) {
                $erros[] = "{$id}.area passa dos limites da cena.";
            }
            if (! is_string($o['para'] ?? null) || ! isset($waypoints[$o['para']])) {
                $erros[] = "{$id}.para deve ser um waypoint que existe.";
            }

            if ($tipo === 'canal') {
                $canal = $o['canal'] ?? null;
                $de = $o['de'] ?? null;
                if (! is_string($canal) || ! in_array($canal, Catalogo::CANAIS, true)) {
                    $erros[] = "{$id}.canal fora da lista de canais.";
                }
                if (! is_array($de) || ! array_is_list($de) || $de === []) {
                    $erros[] = "{$id}.de deve ser uma lista de remetentes.";
                } else {
                    foreach ($de as $r) {
                        if (! is_string($r) || preg_match(self::ID_CURTO, $r) !== 1) {
                            $erros[] = "{$id}.de tem remetente fora da forma \"zilda\".";

                            continue;
                        }
                        $par = "{$canal}/{$r}";
                        if (isset($pares[$par])) {
                            $erros[] = "o par canal/remetente {$par} está em {$pares[$par]} e em {$id}: é um objeto por canal e por remetente.";
                        }
                        $pares[$par] = $id;
                    }
                }
            }
            if (array_key_exists('falas', $o)) {
                if ($tipo !== 'segredo') {
                    $erros[] = "{$id}.falas só existe em objeto do tipo segredo.";
                } else {
                    self::listaDeFalas($o['falas'], "{$id}.falas", $erros);
                }
            }
            foreach (['some_quando', 'so_quando'] as $campo) {
                if (! array_key_exists($campo, $o)) {
                    continue;
                }
                if (! in_array($tipo, Catalogo::TIPOS_QUE_SOMEM, true)) {
                    $erros[] = "{$id}.{$campo} só existe em objeto do tipo ".implode(', ', Catalogo::TIPOS_QUE_SOMEM).'.';
                } elseif (! is_string($o[$campo]) || ! in_array($o[$campo], Catalogo::ESTADOS_DE_VISIBILIDADE, true)) {
                    $erros[] = "{$id}.{$campo} deve ser um de: ".implode(', ', Catalogo::ESTADOS_DE_VISIBILIDADE).'.';
                }
            }
            if (array_key_exists('some_quando', $o) && array_key_exists('so_quando', $o)) {
                $erros[] = "{$id}: use some_quando ou so_quando, não os dois.";
            }
            if ($tipo === 'guia' && (! is_string($o['guia'] ?? null) || preg_match('/^[a-z]{1,5}$/', $o['guia']) !== 1)) {
                $erros[] = "{$id}.guia deve ser a linguagem do guia (\"asm\").";
            }
        }
        foreach (['editor', 'porta'] as $unico) {
            if (count($tipos[$unico] ?? []) !== 1) {
                $erros[] = "o escritório precisa ter exatamente um objeto do tipo {$unico}.";
            }
        }
        if (empty($tipos['calendario'])) {
            $erros[] = 'o escritório precisa de um calendário (a porta mostra o contador).';
        }

        // NPCs: só bordão e reações fixas. Nenhum outro campo, e nunca pista.
        $npcs = [];
        $lista = $d['npcs'] ?? [];
        if (! is_array($lista) || ! array_is_list($lista)) {
            $erros[] = 'npcs não é uma lista.';
            $lista = [];
        }
        foreach ($lista as $npc) {
            if (! is_array($npc) || ! is_string($npc['id'] ?? null) || preg_match(self::ID_CURTO, $npc['id']) !== 1) {
                $erros[] = 'npc com id fora da forma "naldo".';

                continue;
            }
            $id = $npc['id'];
            $npcs[$id] = $npc;
            $extra = array_diff(array_keys($npc), ['id', 'objeto', 'nome', 'remetente', 'bordao', 'reacoes', 'abre', 'sai_ao_fechar']);
            if ($extra !== []) {
                $erros[] = "npc {$id} tem campo fora do contrato: ".implode(', ', $extra).' (NPC não tem pista, solução nem código).';
            }
            self::texto($npc, 'nome', 40, $erros, "npc {$id}.");
            self::texto($npc, 'bordao', 120, $erros, "npc {$id}.");
            $reacoes = is_array($npc['reacoes'] ?? null) ? $npc['reacoes'] : [];
            foreach (['nenhuma', 'passou', 'falhou'] as $r) {
                self::texto($reacoes, $r, 140, $erros, "npc {$id}.reacoes.");
            }
            $extra = array_diff(array_keys($reacoes), ['nenhuma', 'passou', 'falhou']);
            if ($extra !== []) {
                $erros[] = "npc {$id}.reacoes tem campo fora do contrato: ".implode(', ', $extra).'.';
            }
            if (isset($npc['remetente']) && (! is_string($npc['remetente']) || preg_match(self::ID_CURTO, $npc['remetente']) !== 1)) {
                $erros[] = "npc {$id}.remetente fora da forma \"naldo\".";
            }
            if (array_key_exists('sai_ao_fechar', $npc) && ! is_bool($npc['sai_ao_fechar'])) {
                $erros[] = "npc {$id}.sai_ao_fechar deve ser verdadeiro ou falso.";
            }
            if (array_key_exists('abre', $npc)) {
                $alvo = is_string($npc['abre']) ? ($objetos[$npc['abre']] ?? null) : null;
                if ($alvo === null || ($alvo['tipo'] ?? '') !== 'canal') {
                    $erros[] = "npc {$id}.abre deve ser um objeto do tipo canal.";
                } elseif (is_string($npc['remetente'] ?? null) && ! in_array($npc['remetente'], is_array($alvo['de'] ?? null) ? $alvo['de'] : [], true)) {
                    $erros[] = "npc {$id}.abre aponta para um canal onde o remetente {$npc['remetente']} não escreve.";
                }
            }
            $objeto = $npc['objeto'] ?? null;
            if (! is_string($objeto) || ! isset($objetos[$objeto]) || ($objetos[$objeto]['tipo'] ?? '') !== 'npc' || ($objetos[$objeto]['npc'] ?? null) !== $id) {
                $erros[] = "npc {$id}.objeto deve ser um objeto do tipo npc que aponta de volta para ele.";
            }
        }
        foreach ($objetos as $id => $o) {
            if (($o['tipo'] ?? '') === 'npc' && ! isset($npcs[$o['npc'] ?? ''])) {
                $erros[] = "{$id} é npc, mas o npc \"".(is_string($o['npc'] ?? null) ? $o['npc'] : '').'" não existe em npcs.';
            }
        }

        // Segredo, porta e lembrança.
        $segredo = is_array($d['segredo'] ?? null) ? $d['segredo'] : [];
        self::ligadoAoTipo($segredo, 'segredo', $objetos, $erros);
        self::listaDeFalas($segredo['falas'] ?? null, 'segredo.falas', $erros);
        $porta = is_array($d['porta'] ?? null) ? $d['porta'] : [];
        self::ligadoAoTipo($porta, 'porta', $objetos, $erros);
        if (! is_string($porta['fechamento'] ?? null) || preg_match(self::ID_DE_MENSAGEM, $porta['fechamento']) !== 1) {
            $erros[] = 'porta.fechamento deve ser o id da mensagem de fechamento ("asm-5-fim").';
        }
        foreach (['trancada', 'sem_fechamento', 'aberta'] as $campo) {
            self::texto($porta, $campo, 160, $erros, 'porta.');
        }
        $lembranca = is_array($d['lembranca'] ?? null) ? $d['lembranca'] : [];
        self::ligadoAoTipo($lembranca, 'lembranca', $objetos, $erros);
        foreach (['fala' => 240, 'frente' => 40] as $campo => $max) {
            self::texto($lembranca, $campo, $max, $erros, 'lembranca.');
        }
        if (array_key_exists('verso', $lembranca)) {
            self::texto($lembranca, 'verso', 40, $erros, 'lembranca.');
        }
        $formato = $lembranca['formato'] ?? null;
        if (! is_string($formato) || ! in_array($formato, Catalogo::FORMATOS_DA_LEMBRANCA, true)) {
            $erros[] = 'lembranca.formato deve ser '.implode(' ou ', Catalogo::FORMATOS_DA_LEMBRANCA).'.';
        } elseif ($formato === 'folha' && ! is_string($lembranca['verso'] ?? null)) {
            $erros[] = 'lembranca.verso é obrigatório no formato folha (frente e verso).';
        }
        $quem = $lembranca['quem'] ?? null;
        if (! is_string($quem) || ! isset($npcs[$quem])) {
            $erros[] = 'lembranca.quem deve ser o id de um NPC do escritório (quem entrega a lembrança).';
        }
        if (array_key_exists('calendario', $d)) {
            $cal = is_array($d['calendario']) ? $d['calendario'] : [];
            foreach (['andamento', 'fechada'] as $campo) {
                $t = self::texto($cal, $campo, 160, $erros, 'calendario.');
                if (preg_match('/\{(?!feitas\}|total\}|faltam\})[^}]*\}/', $t) === 1) {
                    $erros[] = "calendario.{$campo} só aceita {feitas}, {total} e {faltam}.";
                }
            }
            $extra = array_diff(array_keys($cal), ['andamento', 'fechada']);
            if ($extra !== []) {
                $erros[] = 'calendario tem campo fora do contrato: '.implode(', ', $extra).'.';
            }
        }

        return array_values(array_unique($erros));
    }

    /**
     * Todo texto do arquivo é dado: sem marcação, sem javascript:, sem travessão, sem emoji. E nenhum campo de pista,
     * solução ou código em lugar algum.
     *
     * @param  array<mixed>  $no
     * @param  list<string>  $erros
     */
    private static function varrer(array $no, string $caminho, array &$erros): void
    {
        foreach ($no as $chave => $valor) {
            $aqui = $caminho === '' ? (string) $chave : "{$caminho}.{$chave}";
            if (is_string($chave) && in_array($chave, self::CAMPOS_PROIBIDOS, true)) {
                $erros[] = "campo \"{$aqui}\" não pode existir em um escritório (pista, solução, teste e código ficam fora).";
            }
            if (is_array($valor)) {
                self::varrer($valor, $aqui, $erros);
            } elseif (is_string($valor)) {
                if (preg_match('/[<>]/', $valor) === 1) {
                    $erros[] = "texto com marcação em {$aqui}: \"".mb_substr($valor, 0, 40).'…".';
                }
                if (stripos($valor, 'javascript:') !== false) {
                    $erros[] = "texto com javascript: em {$aqui}.";
                }
                if (str_contains($valor, '—')) {
                    $erros[] = "texto com travessão em {$aqui}.";
                }
                if (preg_match('/\p{Extended_Pictographic}/u', $valor) === 1) {
                    $erros[] = "texto com emoji em {$aqui}.";
                }
            }
        }
    }

    /**
     * De 2 a 10 falas curtas (o segredo de uma época ou de um objeto), todas texto não vazio.
     *
     * @param  list<string>  $erros
     */
    private static function listaDeFalas(mixed $falas, string $onde, array &$erros): void
    {
        if (! is_array($falas) || ! array_is_list($falas) || count($falas) < 2 || count($falas) > 10) {
            $erros[] = "{$onde} deve ter de 2 a 10 textos.";

            return;
        }
        foreach ($falas as $f) {
            if (! is_string($f) || trim($f) === '' || mb_strlen($f) > 140) {
                $erros[] = "{$onde} tem texto vazio ou com mais de 140 caracteres.";
            }
        }
        if (count(array_unique($falas)) !== count($falas)) {
            $erros[] = "{$onde} tem fala repetida.";
        }
    }

    /**
     * @param  array<mixed>  $bloco
     * @param  array<string, array<mixed>>  $objetos
     * @param  list<string>  $erros
     */
    private static function ligadoAoTipo(array $bloco, string $tipo, array $objetos, array &$erros): void
    {
        $objeto = $bloco['objeto'] ?? null;
        if (! is_string($objeto) || ! isset($objetos[$objeto]) || ($objetos[$objeto]['tipo'] ?? '') !== $tipo) {
            $erros[] = "{$tipo}.objeto deve ser um objeto do tipo {$tipo}.";
        }
    }

    /**
     * @param  list<string>  $nos
     * @param  list<array{0: string, 1: string}>  $arestas
     */
    private static function conexo(array $nos, array $arestas): bool
    {
        $vistos = [$nos[0] => true];
        $fila = [$nos[0]];
        while ($fila !== []) {
            $atual = array_shift($fila);
            foreach ($arestas as [$a, $b]) {
                $outro = $a === $atual ? $b : ($b === $atual ? $a : null);
                if ($outro !== null && ! isset($vistos[$outro])) {
                    $vistos[$outro] = true;
                    $fila[] = $outro;
                }
            }
        }

        return count($vistos) === count($nos);
    }

    /**
     * @param  array<mixed>  $d
     * @param  list<string>  $erros
     */
    private static function texto(array $d, string $campo, int $max, array &$erros, string $prefixo = ''): string
    {
        $v = $d[$campo] ?? null;
        if (! is_string($v) || trim($v) === '') {
            $erros[] = "{$prefixo}{$campo} ausente ou vazio.";

            return '';
        }
        if (mb_strlen($v) > $max) {
            $erros[] = "{$prefixo}{$campo} passa de {$max} caracteres.";
        }

        return $v;
    }

    /**
     * @param  array<mixed>  $d
     * @param  list<string>  $erros
     */
    private static function inteiro(array $d, string $campo, int $min, int $max, array &$erros, string $prefixo = ''): int
    {
        $v = $d[$campo] ?? null;
        if (! is_int($v) || $v < $min || $v > $max) {
            $erros[] = "{$prefixo}{$campo} deve ser um inteiro de {$min} a {$max}.";

            return 0;
        }

        return $v;
    }

    private function montar(int $ano): ?ConteudoDoEscritorio
    {
        $caminho = "{$this->pasta}/{$ano}.json";
        if (! is_file($caminho) || ! is_readable($caminho)) {
            return null;
        }
        $tamanho = filesize($caminho);
        if ($tamanho === false || $tamanho > self::MAX_BYTES) {
            logger()->warning("Escritório {$ano}: arquivo grande demais.");

            return null;
        }

        try {
            $d = json_decode((string) file_get_contents($caminho), true, 16, JSON_THROW_ON_ERROR);
        } catch (JsonException $e) {
            logger()->warning("Escritório {$ano}: JSON quebrado ({$e->getMessage()}).");

            return null;
        }
        if (! is_array($d)) {
            return null;
        }

        $erros = self::validar($d, $ano);
        if ($erros !== []) {
            logger()->warning("Escritório {$ano} fora do contrato: ".implode(' | ', $erros));

            return null;
        }

        try {
            return new ConteudoDoEscritorio($ano, (int) $d['fase'], $this->tipar($d));
        } catch (Throwable $e) {
            report($e);

            return null;
        }
    }

    /**
     * Já validado: monta o que vai ao navegador campo a campo, descartando qualquer chave fora do contrato.
     *
     * @param  array<mixed>  $d
     * @return array<string, mixed>
     */
    private function tipar(array $d): array
    {
        $objetos = [];
        foreach ($d['objetos'] as $o) {
            $saida = [
                'id' => (string) $o['id'],
                'numero' => (int) $o['numero'],
                'tipo' => (string) $o['tipo'],
                'rotulo' => (string) $o['rotulo'],
                'descricao' => (string) $o['descricao'],
                'chegada' => (string) $o['chegada'],
                'area' => ['x' => (int) $o['area']['x'], 'y' => (int) $o['area']['y'], 'w' => (int) $o['area']['w'], 'h' => (int) $o['area']['h']],
                'para' => (string) $o['para'],
                'atalho' => isset($o['atalho']) ? (int) $o['atalho'] : null,
            ];
            if ($o['tipo'] === 'canal') {
                $saida['canal'] = (string) $o['canal'];
                $saida['de'] = array_values(array_map('strval', $o['de']));
            }
            if ($o['tipo'] === 'guia') {
                $saida['guia'] = (string) $o['guia'];
            }
            if ($o['tipo'] === 'npc') {
                $saida['npc'] = (string) $o['npc'];
            }
            foreach (['some_quando', 'so_quando'] as $campo) {
                if (isset($o[$campo])) {
                    $saida[$campo] = (string) $o[$campo];
                }
            }
            if ($o['tipo'] === 'segredo' && isset($o['falas'])) {
                $saida['falas'] = array_values(array_map('strval', $o['falas']));
            }
            $objetos[] = $saida;
        }

        $npcs = [];
        foreach ($d['npcs'] ?? [] as $n) {
            $npc = [
                'id' => (string) $n['id'],
                'objeto' => (string) $n['objeto'],
                'nome' => (string) $n['nome'],
                'remetente' => isset($n['remetente']) ? (string) $n['remetente'] : null,
                'bordao' => (string) $n['bordao'],
                'reacoes' => ['nenhuma' => (string) $n['reacoes']['nenhuma'], 'passou' => (string) $n['reacoes']['passou'], 'falhou' => (string) $n['reacoes']['falhou']],
            ];
            if (isset($n['abre'])) {
                $npc['abre'] = (string) $n['abre'];
            }
            if (isset($n['sai_ao_fechar'])) {
                $npc['sai_ao_fechar'] = (bool) $n['sai_ao_fechar'];
            }
            $npcs[] = $npc;
        }

        $lembranca = [
            'objeto' => (string) $d['lembranca']['objeto'],
            'quem' => (string) $d['lembranca']['quem'],
            'formato' => (string) $d['lembranca']['formato'],
            'fala' => (string) $d['lembranca']['fala'],
            'frente' => (string) $d['lembranca']['frente'],
        ];
        if (isset($d['lembranca']['verso'])) {
            $lembranca['verso'] = (string) $d['lembranca']['verso'];
        }

        $saida = [
            'ano' => (int) $d['ano'],
            'fase' => (int) $d['fase'],
            'titulo' => (string) $d['titulo'],
            'descricao_da_cena' => (string) $d['descricao_da_cena'],
            'cena' => ['largura' => (int) $d['cena']['largura'], 'altura' => (int) $d['cena']['altura'], 'recorte_celular' => (int) $d['cena']['recorte_celular']] + (isset($d['cena']['piso']) ? ['piso' => strtoupper((string) $d['cena']['piso'])] : []),
            'dev' => ['ancora' => [(int) $d['dev']['ancora'][0], (int) $d['dev']['ancora'][1]], 'inicio' => (string) $d['dev']['inicio']] + (isset($d['dev']['escala']) ? ['escala' => (float) $d['dev']['escala']] : []),
            'waypoints' => array_map(fn (array $w) => ['id' => (string) $w['id'], 'x' => (int) $w['x'], 'y' => (int) $w['y']], $d['waypoints']),
            'ligacoes' => array_map(fn (array $l) => [(string) $l[0], (string) $l[1]], $d['ligacoes']),
            'objetos' => $objetos,
            'npcs' => $npcs,
            'segredo' => ['objeto' => (string) $d['segredo']['objeto'], 'falas' => array_values(array_map('strval', $d['segredo']['falas']))],
            'porta' => [
                'objeto' => (string) $d['porta']['objeto'],
                'fechamento' => (string) $d['porta']['fechamento'],
                'trancada' => (string) $d['porta']['trancada'],
                'sem_fechamento' => (string) $d['porta']['sem_fechamento'],
                'aberta' => (string) $d['porta']['aberta'],
            ],
            'lembranca' => $lembranca,
        ];
        if (isset($d['calendario'])) {
            $saida['calendario'] = ['andamento' => (string) $d['calendario']['andamento'], 'fechada' => (string) $d['calendario']['fechada']];
        }

        return $saida;
    }
}
