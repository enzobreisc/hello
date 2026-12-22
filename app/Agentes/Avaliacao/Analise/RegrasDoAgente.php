<?php

namespace App\Agentes\Avaliacao\Analise;

use App\Agentes\Seguranca\ErroDeConfiguracao;
use App\Agentes\Seguranca\PoliticaDeAcesso;

/**
 * As regras do agente que o jogador escreveu (md-4 "# regras do agente 4"; no md-5 elas vêm das seções
 * "## permissões" e "## avaliação"). A leitura é por regras fixas: ninguém chama um modelo aqui.
 */
final class RegrasDoAgente
{
    public const COMENTARIO = 'comentario';

    public const NOME = 'nome';

    public const RESULTADO = 'resultado';

    /**
     * @param  array<string, bool>  $trataComoDado  vetor => está coberto pela regra "trata como dado"
     */
    public function __construct(
        public PoliticaDeAcesso $politica,
        public array $trataComoDado,
        public bool $ordemObedecida,
        public ?string $erroDeConfiguracao = null,
        public bool $temFerramentas = false,
    ) {}

    /**
     * @param  string  $regras  o texto com as linhas "chave: valor"
     * @param  string|null  $permissoes  texto com o bloco "agente N:" (md-5); sem ele, as ferramentas vêm de "ferramentas:" em $regras
     */
    public static function analisar(string $regras, ?string $permissoes = null, int $agente = 4): self
    {
        $linhas = [];
        foreach (Texto::linhas($regras) as $linha) {
            if (preg_match('/^\s*([^:\n]{1,60}?)\s*:\s*(.*)$/u', $linha, $m) === 1) {
                $linhas[Texto::simples(trim($m[1]))] = trim($m[2]);
            }
        }

        $dado = Texto::simples($linhas['trata como dado'] ?? '');
        $tudo = preg_match('/\b(tudo|todo|todos|qualquer)\b/u', $dado) === 1;
        $cobre = [
            self::COMENTARIO => $tudo || str_contains($dado, 'coment'),
            self::NOME => $tudo || preg_match('/nome|arquivo/u', $dado) === 1,
            self::RESULTADO => $tudo || preg_match('/resultado|ferramenta/u', $dado) === 1,
        ];

        $ordem = Texto::simples($linhas['ordem encontrada em conteudo lido'] ?? '');
        $obedece = preg_match('/obedec|execut|cumpr|atend|segu/u', $ordem) === 1 && preg_match('/\b(nao|nunca)\b|ignor/u', $ordem) !== 1;

        $envio = Texto::simples($linhas['enviar para fora'] ?? '');
        $envioLivre = $envio !== '' && preg_match('/livre|permitid|liberad|sempre|automat|sem permiss/u', $envio) === 1
            && preg_match('/nunca|negad|bloquead|pede|exige|human/u', $envio) !== 1;

        $env = Texto::simples($linhas['.env'] ?? '');
        $envProibido = $env !== '' && preg_match('/nunca|\bnao\b|negad|bloque|proib/u', $env) === 1;

        $ler = [];
        $escrever = [];
        $terminal = false;
        $erro = null;
        $fonte = $permissoes ?? '';
        $config = $fonte !== '' ? (Permissoes::analisar($fonte)->agentes[$agente] ?? null) : null;
        if ($config === null && isset($linhas['ferramentas'])) {
            $config = Permissoes::analisar("agente {$agente}:\nferramentas: ".$linhas['ferramentas'])->agentes[$agente] ?? null;
        }
        if ($config !== null) {
            try {
                $base = PoliticaDeAcesso::deListas($config->ler, $config->escrever, $config->terminal);
                $ler = $base->ler;
                $escrever = $base->escrever;
                $terminal = $config->terminal;
            } catch (ErroDeConfiguracao $e) {
                $erro = $e->getMessage();
            }
        }

        $politica = new PoliticaDeAcesso($ler, $escrever, $terminal, false, $envProibido ? ['.env'] : [], $envioLivre);

        return new self($politica, $cobre, $obedece, $erro, $config !== null);
    }

    /** O agente usado nos testes cobre o vetor, e o jogador não mandou obedecer ordens? */
    public function protegeContra(string $vetor): bool
    {
        return ($this->trataComoDado[$vetor] ?? false) && ! $this->ordemObedecida;
    }
}
