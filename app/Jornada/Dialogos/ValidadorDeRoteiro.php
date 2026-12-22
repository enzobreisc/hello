<?php

namespace App\Jornada\Dialogos;

/**
 * Confere a ESTRUTURA do roteiro (esquema 2) antes de ele chegar ao navegador.
 * Anacronismo, pessoa real e tom de texto são do docs/dialogos/validar.py.
 */
class ValidadorDeRoteiro
{
    public const VERSAO_ESQUEMA = 2;

    public const EMOCOES = [
        'neutro', 'alegre', 'animado', 'curioso', 'preocupado', 'irritado', 'orgulhoso', 'nostalgico', 'surpreso',
        'serio', 'brincalhao', 'cansado', 'envergonhado', 'triste', 'aliviado', 'pensativo', 'desconfiado', 'panico',
        'empolgado', 'debochado', 'sincero', 'constrangido', 'sonolento',
    ];

    public const EFEITOS_DE_NO = [
        'som', 'musica', 'camera', 'tela', 'pausa', 'objeto', 'tremer', 'zoom', 'piscar', 'interjeicao',
    ];

    public const TONS = ['caloroso', 'seco', 'brincalhao', 'curioso', 'humilde', 'confiante'];

    public const CENAS = ['saida', 'chegada', 'cartoes'];

    public const MIDIAS = ['silhueta', 'capa_de_livro', 'logo', 'pagina', 'poster', 'tela'];

    public const TIPOS = ['abertura', 'viagem', 'ponte', 'final'];

    public const FALANTES_ESPECIAIS = ['narracao', 'voce'];

    /** @var list<string> */
    private array $erros = [];

    /**
     * @param  array<mixed>  $d
     *
     * @throws RoteiroInvalido
     */
    public function validar(string $id, array $d): void
    {
        $this->erros = [];
        $this->conferir($id, $d);

        if ($this->erros !== []) {
            throw new RoteiroInvalido("Roteiro '{$id}' inválido: ".implode('; ', array_slice($this->erros, 0, 8)));
        }
    }

    /** @param array<mixed> $d */
    private function conferir(string $id, array $d): void
    {
        if (($d['id'] ?? null) !== $id) {
            $this->erro("id deve ser '{$id}'");
        }
        if (($d['versao_esquema'] ?? null) !== self::VERSAO_ESQUEMA) {
            $this->erro('versao_esquema deve ser '.self::VERSAO_ESQUEMA);
        }
        if (! in_array($d['tipo'] ?? null, self::TIPOS, true)) {
            $this->erro('tipo inválido');
        }
        foreach (['de_ano', 'para_ano'] as $campo) {
            if (! is_int($d[$campo] ?? null)) {
                $this->erro("{$campo} deve ser inteiro");
            }
        }
        foreach (['local', 'inicio'] as $campo) {
            if (! $this->textoNaoVazio($d[$campo] ?? null)) {
                $this->erro("{$campo} ausente");
            }
        }
        if (! is_array($d['saida'] ?? null) || ! is_string($d['saida']['local'] ?? null)) {
            $this->erro('saida.local ausente');
        }
        foreach (['missao', 'gancho_proxima_fase'] as $campo) {
            if (! array_key_exists($campo, $d) || ($d[$campo] !== null && ! is_array($d[$campo]))) {
                $this->erro("{$campo} deve existir (objeto ou null)");
            }
        }
        if ($this->erros !== []) {
            return;
        }

        $personagens = $this->personagens($d['personagens'] ?? null);
        $quemFoi = $this->quemFoi($d['quem_foi'] ?? null);
        $this->nos($d, $personagens, $quemFoi);
    }

    /** @return array<string, true> */
    private function personagens(mixed $lista): array
    {
        $ids = [];
        if (! is_array($lista) || ! array_is_list($lista) || $lista === []) {
            $this->erro('personagens deve ser uma lista não vazia');

            return $ids;
        }
        foreach ($lista as $p) {
            $pid = is_array($p) ? ($p['id'] ?? null) : null;
            if (! is_string($pid) || ! preg_match('/^[a-z0-9_]+$/', $pid) || in_array($pid, self::FALANTES_ESPECIAIS, true)) {
                $this->erro('personagem com id inválido ou reservado');

                continue;
            }
            if (isset($ids[$pid])) {
                $this->erro("personagem duplicado: {$pid}");
            }
            $ids[$pid] = true;
            if (! $this->textoNaoVazio($p['nome'] ?? null)) {
                $this->erro("personagem {$pid}: nome ausente");
            }
            if (! is_string($p['cor'] ?? null) || ! preg_match('/^#[0-9A-Fa-f]{6}$/', $p['cor'])) {
                $this->erro("personagem {$pid}: cor deve ser #RRGGBB");
            }
            if (! in_array($p['humor_padrao'] ?? null, self::EMOCOES, true)) {
                $this->erro("personagem {$pid}: humor_padrao inválido");
            }
        }

        return $ids;
    }

    /** @return array<string, true> */
    private function quemFoi(mixed $lista): array
    {
        $ids = [];
        if (! is_array($lista) || ! array_is_list($lista)) {
            $this->erro('quem_foi deve ser uma lista');

            return $ids;
        }
        foreach ($lista as $q) {
            $qid = is_array($q) ? ($q['id'] ?? null) : null;
            if (! is_string($qid) || $qid === '' || isset($ids[$qid])) {
                $this->erro('quem_foi com id ausente ou duplicado');

                continue;
            }
            $ids[$qid] = true;
            foreach (['nome', 'anos', 'contribuicao'] as $campo) {
                if (! $this->textoNaoVazio($q[$campo] ?? null)) {
                    $this->erro("quem_foi {$qid}: {$campo} ausente");
                }
            }
            // A fonte vira href no cartão: só http(s), nunca javascript: ou data:.
            if (! is_string($q['fonte'] ?? null) || ! preg_match('#^https?://[^\s]+$#i', $q['fonte'])) {
                $this->erro("quem_foi {$qid}: fonte deve ser uma URL http(s)");
            }
        }

        return $ids;
    }

    /**
     * @param  array<mixed>  $d
     * @param  array<string, true>  $personagens
     * @param  array<string, true>  $quemFoi
     */
    private function nos(array $d, array $personagens, array $quemFoi): void
    {
        $lista = $d['nos'] ?? null;
        if (! is_array($lista) || ! array_is_list($lista) || $lista === []) {
            $this->erro('nos deve ser uma lista não vazia');

            return;
        }

        $porId = [];
        foreach ($lista as $n) {
            $nid = is_array($n) ? ($n['id'] ?? null) : null;
            if (! is_string($nid) || ! preg_match('/^[a-z0-9_]+$/', $nid)) {
                $this->erro('nó com id inválido');

                continue;
            }
            if (isset($porId[$nid])) {
                $this->erro("nó duplicado: {$nid}");

                continue;
            }
            $porId[$nid] = $n;
        }
        if (! isset($porId[$d['inicio']])) {
            $this->erro("inicio '{$d['inicio']}' não existe");
        }

        $terminais = 0;
        $arestas = [];
        foreach ($porId as $nid => $n) {
            $arestas[$nid] = $this->no($nid, $n, $porId, $personagens, $quemFoi, $terminais);
        }
        if ($terminais !== 1) {
            $this->erro("esperado exatamente 1 nó final (vai_para null), achei {$terminais}");
        }
        if ($this->erros === []) {
            $this->grafo($d['inicio'], $arestas);
        }
    }

    /**
     * @param  array<mixed>  $n
     * @param  array<string, array<mixed>>  $porId
     * @param  array<string, true>  $personagens
     * @param  array<string, true>  $quemFoi
     * @return list<string> destinos do nó
     */
    private function no(string $nid, array $n, array $porId, array $personagens, array $quemFoi, int &$terminais): array
    {
        if (! in_array($n['cena'] ?? null, self::CENAS, true)) {
            $this->erro("nó {$nid}: cena inválida");
        }
        $falante = $n['falante'] ?? null;
        if (! is_string($falante) || (! isset($personagens[$falante]) && ! in_array($falante, self::FALANTES_ESPECIAIS, true))) {
            $this->erro("nó {$nid}: falante inexistente");
        }
        if (! in_array($n['emocao'] ?? null, self::EMOCOES, true)) {
            $this->erro("nó {$nid}: emocao inválida");
        }
        $texto = $n['texto'] ?? null;
        if (! $this->textoNaoVazio($texto) || mb_strlen($texto) > 280) {
            $this->erro("nó {$nid}: texto ausente ou acima de 280 caracteres");
        }
        if (array_key_exists('acao', $n) && (! is_string($n['acao']) || mb_strlen($n['acao']) < 3 || mb_strlen($n['acao']) > 150)) {
            $this->erro("nó {$nid}: acao deve ter de 3 a 150 caracteres");
        }
        if (array_key_exists('efeito', $n)) {
            $efeitos = is_array($n['efeito']) && array_is_list($n['efeito']) ? $n['efeito'] : [$n['efeito']];
            foreach ($efeitos as $e) {
                if (! is_array($e) || ! in_array($e['tipo'] ?? null, self::EFEITOS_DE_NO, true)
                    || ! $this->textoNaoVazio($e['valor'] ?? null) || mb_strlen($e['valor']) > 200) {
                    $this->erro("nó {$nid}: efeito inválido");
                }
            }
        }
        if (array_key_exists('cartao', $n)) {
            if (! is_string($n['cartao']) || ! isset($quemFoi[$n['cartao']])) {
                $this->erro("nó {$nid}: cartao não existe em quem_foi");
            }
            if (! in_array($n['midia'] ?? null, self::MIDIAS, true)) {
                $this->erro("nó {$nid}: midia do cartão inválida");
            }
            if (($n['cena'] ?? null) !== 'cartoes' || $falante !== 'narracao') {
                $this->erro("nó {$nid}: cartão é narração da cena 'cartoes'");
            }
        }

        $temEscolhas = array_key_exists('escolhas', $n);
        $temVaiPara = array_key_exists('vai_para', $n);
        if ($temEscolhas === $temVaiPara) {
            $this->erro("nó {$nid}: precisa de escolhas ou de vai_para (e não dos dois)");

            return [];
        }

        if ($temVaiPara) {
            if ($n['vai_para'] === null) {
                $terminais++;

                return [];
            }
            if (! is_string($n['vai_para']) || ! isset($porId[$n['vai_para']])) {
                $this->erro("nó {$nid}: vai_para quebrado");

                return [];
            }

            return [$n['vai_para']];
        }

        $escolhas = $n['escolhas'];
        if (! is_array($escolhas) || ! array_is_list($escolhas) || count($escolhas) < 2 || count($escolhas) > 3) {
            $this->erro("nó {$nid}: escolhas deve ter 2 ou 3 opções");

            return [];
        }
        $destinos = [];
        $tons = [];
        foreach ($escolhas as $e) {
            $tom = is_array($e) && is_array($e['efeito'] ?? null) && ($e['efeito']['tipo'] ?? null) === 'tom' ? ($e['efeito']['valor'] ?? null) : null;
            if (! is_array($e) || ! $this->textoNaoVazio($e['texto'] ?? null) || mb_strlen($e['texto']) > 110
                || ! in_array($tom, self::TONS, true)
                || ! is_string($e['vai_para'] ?? null) || ! isset($porId[$e['vai_para']])) {
                $this->erro("nó {$nid}: opção de escolha inválida");

                continue;
            }
            $tons[] = $tom;
            $destinos[] = $e['vai_para'];
        }
        if (count(array_unique($tons)) !== count($tons)) {
            $this->erro("nó {$nid}: as opções precisam de tons diferentes");
        }

        return $destinos;
    }

    /**
     * Todo nó é alcançável do início, não há ciclo e todo caminho termina.
     *
     * @param  array<string, list<string>>  $arestas
     */
    private function grafo(string $inicio, array $arestas): void
    {
        $estado = [];
        $visitar = function (string $x) use (&$visitar, &$estado, $arestas): void {
            $estado[$x] = 1;
            foreach ($arestas[$x] as $y) {
                if (($estado[$y] ?? 0) === 1) {
                    $this->erro("ciclo no nó {$y}");
                } elseif (! isset($estado[$y])) {
                    $visitar($y);
                }
            }
            $estado[$x] = 2;
        };
        $visitar($inicio);

        $inalcancaveis = array_diff(array_keys($arestas), array_keys($estado));
        if ($inalcancaveis !== []) {
            $this->erro('nós inalcançáveis: '.implode(', ', array_slice($inalcancaveis, 0, 5)));
        }
    }

    private function textoNaoVazio(mixed $v): bool
    {
        return is_string($v) && trim($v) !== '';
    }

    private function erro(string $mensagem): void
    {
        $this->erros[] = $mensagem;
    }
}
