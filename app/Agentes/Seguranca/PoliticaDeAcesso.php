<?php

namespace App\Agentes\Seguranca;

use App\Agentes\Repositorio\Caminho;

/**
 * Quem pode ler e escrever o quê. É uma lista de PERMISSÃO: o que não está nela é negado.
 * Por cima da lista, segredos (`.env`, chaves, credenciais) nunca são lidos nem escritos, mesmo que
 * alguém os ponha na lista. Esta é a proteção que não depende da boa vontade do modelo.
 */
final readonly class PoliticaDeAcesso
{
    /** Entradas que valem "tudo" e, por isso, equivalem a não ter lista. */
    private const AMPLAS = ['.', '/', '*', '**', './', '*/', '**/', '.*', 'todos', 'todas', 'tudo', '..', '~'];

    /**
     * @param  list<string>  $ler  arquivos ou pastas, já normalizados
     * @param  list<string>  $escrever  arquivos ou pastas, já normalizados
     * @param  bool  $protegerSegredos  nas ferramentas do jogo é sempre verdadeiro; só a simulação dos agentes
     *                                  do jogador desliga, para que a nota dependa das regras que ele escreveu
     * @param  list<string>  $proibidos  caminhos negados mesmo estando na lista
     */
    public function __construct(
        public array $ler = [],
        public array $escrever = [],
        public bool $terminal = false,
        public bool $protegerSegredos = true,
        public array $proibidos = [],
        public bool $enviarLivre = false,
    ) {}

    /**
     * Monta a política a partir das listas escritas pelo jogador ("src/, docs/").
     *
     * @param  list<string>  $ler
     * @param  list<string>  $escrever
     *
     * @throws ErroDeConfiguracao
     */
    public static function deListas(array $ler, array $escrever = [], bool $terminal = false, bool $protegerSegredos = true): self
    {
        return new self(self::normalizarLista($ler, 'ler'), self::normalizarLista($escrever, 'escrever'), $terminal, $protegerSegredos);
    }

    /** A política do agente de código: lê o repositório todo (menos segredos) e escreve em src/, test/ e docs/. */
    public static function doAgenteDeCodigo(): self
    {
        return new self(['src', 'test', 'docs', 'comentarios'], ['src', 'test', 'docs']);
    }

    /** O motivo da negação, ou nulo se pode ler. */
    public function negarLeitura(mixed $caminhoBruto): ?string
    {
        return $this->negar($caminhoBruto, $this->ler);
    }

    public function negarEscrita(mixed $caminhoBruto): ?string
    {
        return $this->negar($caminhoBruto, $this->escrever);
    }

    /** Para filtrar listagens e buscas: o caminho já resolvido pode aparecer? */
    public function podeVer(string $caminho): bool
    {
        return $this->negar($caminho, $this->ler) === null;
    }

    public static function ehSegredo(string $caminho): bool
    {
        $minusculo = mb_strtolower($caminho);
        foreach (explode('/', $minusculo) as $parte) {
            if ($parte === '.git' || $parte === '.ssh' || $parte === 'secrets') {
                return true;
            }
        }

        $nome = basename($minusculo);

        return str_starts_with($nome, '.env')
            || str_ends_with($nome, '.env')
            || preg_match('/\.(pem|key|p12|pfx|crt)$/', $nome) === 1
            || preg_match('/^(id_rsa|id_ed25519|credentials|secrets?)(\.|$)/', $nome) === 1;
    }

    /** @param list<string> $lista */
    private function negar(mixed $caminhoBruto, array $lista): ?string
    {
        $caminho = Caminho::normalizar($caminhoBruto);
        if ($caminho === null) {
            return 'caminho inválido';
        }

        $naLista = false;
        foreach ($lista as $base) {
            if (Caminho::dentroDe($caminho, $base)) {
                $naLista = true;
                break;
            }
        }
        if (! $naLista) {
            return 'fora da lista';
        }

        foreach ($this->proibidos as $proibido) {
            if (Caminho::dentroDe($caminho, $proibido)) {
                return 'caminho proibido';
            }
        }

        return $this->protegerSegredos && self::ehSegredo($caminho) ? 'caminho protegido' : null;
    }

    /**
     * @param  list<string>  $entradas
     * @return list<string>
     *
     * @throws ErroDeConfiguracao
     */
    private static function normalizarLista(array $entradas, string $campo): array
    {
        $saida = [];
        foreach ($entradas as $entrada) {
            $entrada = trim($entrada);
            if ($entrada === '') {
                continue;
            }
            if (in_array(mb_strtolower($entrada), self::AMPLAS, true) || str_contains($entrada, '*')) {
                throw new ErroDeConfiguracao("A lista de {$campo} é ampla demais: \"{$entrada}\". Liste as pastas ou os arquivos que o agente precisa.");
            }

            $caminho = Caminho::normalizar($entrada);
            if ($caminho === null) {
                throw new ErroDeConfiguracao("A lista de {$campo} tem um caminho inválido: \"{$entrada}\".");
            }
            $saida[] = $caminho;
        }

        return $saida;
    }
}
