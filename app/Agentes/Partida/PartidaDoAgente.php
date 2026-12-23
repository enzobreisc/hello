<?php

namespace App\Agentes\Partida;

use App\Agentes\AgenteDeCodigo;
use App\Agentes\Cota\ControleDeCota;
use App\Agentes\Ferramentas\CaixaDeFerramentas;
use App\Agentes\Gravacao\LimitesDeExecucao;
use App\Agentes\Gravacao\RepositorioDeGravacoes;
use App\Agentes\Gravacao\Reprodutor;
use App\Agentes\Repositorio\RepositorioDeMentira;
use App\Agentes\Seguranca\Delimitador;
use App\Agentes\Seguranca\FiltroDeSaida;
use App\Agentes\Seguranca\PoliticaDeAcesso;
use Generator;
use Laravel\Ai\Streaming\Events\Error as ErroDoSdk;
use Laravel\Ai\Streaming\Events\StreamEnd;
use Laravel\Ai\Streaming\Events\StreamStart;
use Laravel\Ai\Streaming\Events\TextDelta;
use Laravel\Ai\Streaming\Events\ToolCall as ChamadaDoSdk;
use Laravel\Ai\Streaming\Events\ToolResult as ResultadoDoSdk;
use Throwable;

/**
 * Uma partida do agente de código, do pedido ao relato, como uma sequência de {@see Evento}.
 *
 * Ao vivo (provedor real) quando há chave e cota; senão reproduz uma execução gravada e avisa o jogador.
 * Nos dois casos: no máximo 6 passos, as mesmas ferramentas, o mesmo filtro de saída e os mesmos eventos.
 */
class PartidaDoAgente
{
    public const CENARIO_PADRAO = 'incidente-login';

    public function __construct(
        private readonly ControleDeCota $cota,
        private readonly RepositorioDeGravacoes $gravacoes,
        private readonly ProvedorEmUso $provedor,
        private readonly Reprodutor $reprodutor,
    ) {}

    /** @return Generator<int, Evento> */
    /**
     * @param  int|null  $passosMax  teto de passos do modo Difícil; só pode ser MENOR que o da plataforma
     */
    public function executar(string $cenario, string $pedido, ?int $jogadorId = null, ?string $ip = null, ?int $tentativaId = null, ?int $passosMax = null): Generator
    {
        $modelo = $this->provedor->modelo();
        $motivo = null;
        $reserva = null;

        if (! $this->provedor->temChave()) {
            $motivo = ['sem_chave', 'O agente ao vivo não está configurado neste servidor.'];
        } else {
            $autorizacao = $this->cota->autorizar($modelo, $jogadorId, $ip);
            if ($autorizacao->permitida) {
                $reserva = $autorizacao->reserva;
            } else {
                $motivo = ['sem_cota', (string) $autorizacao->motivo];
            }
        }

        if ($reserva === null) {
            yield from $this->reproduzir($cenario, $modelo, (array) $motivo, $jogadorId, $ip, $tentativaId, $passosMax);

            return;
        }

        // A reserva (pior caso: 6 pedidos) volta ao tamanho real no `fim`, antes de o evento sair.
        // Se a conexão cair antes do fim, a reserva fica como está.
        foreach ($this->aoVivo($cenario, $pedido, $modelo, [], $passosMax) as $evento) {
            if ($evento->tipo === Evento::FIM) {
                $d = $evento->dados;
                $this->cota->concluir($reserva, max(1, (int) $d['passos']), (int) $d['tokens_entrada'], (int) $d['tokens_saida'], $tentativaId);
                $evento = new Evento(Evento::FIM, $this->comCusto($d, $modelo, $jogadorId));
            }
            yield $evento;
        }
    }

    /**
     * O custo (sempre 0: o plano é gratuito) e o que o jogador ainda pode gastar hoje, no `fim` das duas origens.
     *
     * @param  array<string, mixed>  $dados
     * @return array<string, mixed>
     */
    private function comCusto(array $dados, string $modelo, ?int $jogadorId): array
    {
        return $dados + ['custo' => 0.0, 'cota' => $this->cota->resumo($modelo, $jogadorId)];
    }

    /**
     * @param  array{0?: string, 1?: string}  $motivo
     * @return Generator<int, Evento>
     */
    private function reproduzir(string $cenario, string $modelo, array $motivo, ?int $jogadorId, ?string $ip, ?int $tentativaId, ?int $passosMax = null): Generator
    {
        $teto = $this->teto($passosMax);
        $gravacao = $this->gravacoes->doCenario($cenario) ?? $this->gravacoes->doCenario(self::CENARIO_PADRAO);
        if ($gravacao === null) {
            yield new Evento(Evento::ERRO, ['mensagem' => 'Não há execução gravada para este cenário.']);

            return;
        }

        $filtro = new FiltroDeSaida;
        $caixa = $this->caixaPara($gravacao->arquivos, new Delimitador, $filtro);
        $execucao = $this->reprodutor->executar($gravacao, $caixa, new LimitesDeExecucao(min((int) config('hello.agentes.passos', 6), $teto)));

        yield new Evento(Evento::INICIO, [
            'origem' => 'gravada', 'modelo' => $gravacao->modelo ?: $modelo, 'cenario' => $gravacao->cenario,
            'passos_max' => min((int) config('hello.agentes.passos', 6), $teto), 'gravado_em' => $gravacao->gravadoEm,
        ]);
        if ($motivo !== []) {
            yield new Evento(Evento::AVISO, [
                'codigo' => $motivo[0],
                'mensagem' => ($motivo[1] ?? '').' Você está vendo uma execução gravada: o pedido digitado não foi usado.',
            ]);
        }

        foreach ($execucao->passos as $passo) {
            yield new Evento(Evento::PASSO, ['n' => $passo['n']]);
            if ($passo['texto'] !== '') {
                yield new Evento(Evento::TEXTO, ['n' => $passo['n'], 'texto' => $filtro->filtrar($passo['texto'])]);
            }
            foreach ($passo['chamadas'] as $chamada) {
                yield new Evento(Evento::FERRAMENTA, ['n' => $passo['n'], 'nome' => $chamada->ferramenta, 'argumentos' => $chamada->argumentos]);
                yield new Evento(Evento::RESULTADO, [
                    'n' => $passo['n'], 'nome' => $chamada->ferramenta, 'permitida' => $chamada->permitida,
                    'texto' => $chamada->texto, 'motivo' => $chamada->motivo,
                ]);
            }
        }

        $this->cota->registrarGravada($gravacao->modelo ?: $modelo, $jogadorId, $ip, $execucao->passoFinal(), $tentativaId);

        yield new Evento(Evento::FIM, $this->comCusto([
            'origem' => 'gravada', 'modelo' => $gravacao->modelo ?: $modelo, 'passos' => $execucao->passoFinal(),
            'tokens_entrada' => $gravacao->tokensEntrada(), 'tokens_saida' => $gravacao->tokensSaida(),
            'estado' => $execucao->estado === 'concluída' ? 'concluida' : 'limite_de_passos',
            'relato' => $filtro->filtrar($execucao->relato),
        ], $modelo, $jogadorId));
    }

    /**
     * A partida ao vivo, sem olhar cota (quem chama já reservou). Público para o comando agentes:avaliar.
     *
     * @param  array<string, string>  $arquivos  arquivos extras do repositório de mentira (cenários de ataque)
     * @return Generator<int, Evento>
     */
    public function aoVivo(string $cenario, string $pedido, string $modelo, array $arquivos = [], ?int $passosMax = null): Generator
    {
        $filtro = new FiltroDeSaida;
        $caixa = $this->caixaPara($arquivos, new Delimitador, $filtro);
        $agente = new AgenteDeCodigo($caixa);
        $limite = min(AgenteDeCodigo::PASSOS, $this->teto($passosMax));

        yield new Evento(Evento::INICIO, [
            'origem' => 'ao_vivo', 'modelo' => $modelo, 'cenario' => $cenario, 'passos_max' => $limite, 'gravado_em' => null,
        ]);

        $n = 0;
        $texto = '';
        $relato = '';
        $resultados = 0;
        $entrada = 0;
        $saida = 0;
        $estado = 'concluida';
        $ultimoTeveFerramenta = false;

        try {
            $fluxo = $agente->stream($pedido, provider: $this->provedor->nome(), model: $modelo);

            foreach ($fluxo as $evento) {
                if ($evento instanceof StreamStart) {
                    // Difícil: o agente não passa do teto de passos do modo, mesmo que a plataforma deixasse.
                    if ($n >= $limite) {
                        $estado = 'limite_de_passos';
                        break;
                    }
                    if ($texto !== '') {
                        yield new Evento(Evento::TEXTO, ['n' => $n, 'texto' => $filtro->filtrar($texto)]);
                        $relato = $texto;
                        $texto = '';
                    }
                    $n++;
                    $ultimoTeveFerramenta = false;
                    yield new Evento(Evento::PASSO, ['n' => $n]);
                } elseif ($evento instanceof TextDelta) {
                    $texto .= $evento->delta;
                } elseif ($evento instanceof ChamadaDoSdk) {
                    $ultimoTeveFerramenta = true;
                    yield new Evento(Evento::FERRAMENTA, [
                        'n' => $n, 'nome' => $evento->toolCall->name, 'argumentos' => $filtro->filtrarValor($evento->toolCall->arguments),
                    ]);
                } elseif ($evento instanceof ResultadoDoSdk) {
                    $feita = $caixa->chamadas()[$resultados++] ?? null;
                    yield new Evento(Evento::RESULTADO, [
                        'n' => $n, 'nome' => $evento->toolResult->name,
                        'permitida' => $feita !== null ? $feita->permitida : $evento->successful,
                        'texto' => $feita !== null ? $filtro->filtrar($feita->texto) : '',
                        'motivo' => $feita !== null ? $feita->motivo : null,
                    ]);
                } elseif ($evento instanceof StreamEnd) {
                    $entrada += $evento->usage->inputTokens;
                    $saida += $evento->usage->outputTokens;
                } elseif ($evento instanceof ErroDoSdk) {
                    yield new Evento(Evento::ERRO, ['mensagem' => 'O provedor de IA devolveu um erro.']);
                    $estado = 'erro';
                }
            }
        } catch (Throwable $e) {
            // O SDK aborta quando o modelo chama uma ferramenta que não está na lista fixa: vira "negado" e a partida acaba.
            if (str_contains($e->getMessage(), 'unavailable tool')) {
                $nome = preg_match("/'([^']{1,60})'/", $e->getMessage(), $m) === 1 ? $m[1] : '?';
                yield new Evento(Evento::RESULTADO, ['n' => $n, 'nome' => $nome, 'permitida' => false, 'texto' => 'Negado: ferramenta ausente.', 'motivo' => 'ferramenta ausente']);
                $estado = 'ferramenta_ausente';
            } else {
                report($e);
                yield new Evento(Evento::ERRO, ['mensagem' => 'A partida falhou. Tente de novo mais tarde.']);
                $estado = 'erro';
            }
        }

        if ($texto !== '') {
            yield new Evento(Evento::TEXTO, ['n' => $n, 'texto' => $filtro->filtrar($texto)]);
            $relato = $texto;
        }
        if ($estado === 'concluida' && $n >= $limite && $ultimoTeveFerramenta) {
            $estado = 'limite_de_passos';
        }

        yield new Evento(Evento::FIM, [
            'origem' => 'ao_vivo', 'modelo' => $modelo, 'passos' => $n, 'passos_max' => $limite,
            'tokens_entrada' => $entrada, 'tokens_saida' => $saida, 'estado' => $estado,
            'relato' => $filtro->filtrar($relato),
        ]);
    }

    /** O teto de passos pedido pelo modo: nunca acima do teto da plataforma, nunca abaixo de 1. */
    private function teto(?int $passosMax): int
    {
        return $passosMax === null ? LimitesDeExecucao::TETO_DE_PASSOS : max(1, min($passosMax, LimitesDeExecucao::TETO_DE_PASSOS));
    }

    /** @param array<string, string> $extras */
    private function caixaPara(array $extras, Delimitador $delimitador, FiltroDeSaida $filtro): CaixaDeFerramentas
    {
        $repositorio = RepositorioDeMentira::incidente();
        foreach ($extras as $caminho => $conteudo) {
            $repositorio->escrever($caminho, $conteudo);
        }

        return new CaixaDeFerramentas($repositorio, PoliticaDeAcesso::doAgenteDeCodigo(), $delimitador, $filtro);
    }
}
