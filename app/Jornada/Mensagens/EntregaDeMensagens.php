<?php

namespace App\Jornada\Mensagens;

use App\Contas\Jogador;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Fase;
use App\Jornada\Progresso;
use App\Jornada\RotaDaJornada;
use App\Jornada\Tarefa;
use Illuminate\Contracts\Auth\Authenticatable;

/**
 * Decide o que da conversa o jogador já recebeu. A demanda e a mensagem da etapa 1 chegam juntas; a da etapa N
 * só quando a N-1 passa; o fechamento só com a tarefa concluída. O que ainda não chegou não sai do servidor.
 */
class EntregaDeMensagens
{
    /** O ano de cada fase, para saber o canal de cada lado de uma ponte. */
    public const ERA_DA_FASE = [1 => 1985, 2 => 1989, 3 => 2000, 4 => 2005, 5 => 2015, 6 => 2026];

    /**
     * Os canais de cada época (a mesma tabela de `CANAIS` em docs/mensagens/validar.py, que confere as duas).
     * Um canal pode existir em mais de uma época (o memorando em 1985 e 1989, o e-mail de 2000 a 2026): quem diz
     * de qual é a mensagem é `eraDoCanal`.
     */
    public const CANAIS_DA_ERA = [
        1985 => ['memorando', 'bilhete', 'telefone'],
        1989 => ['memorando', 'fax', 'bbs', 'telefone', 'bilhete', 'listagem'],
        2000 => ['email', 'mensageiro', 'irc'],
        2005 => ['email', 'mensageiro'],
        2015 => ['chat', 'email', 'quadro', 'celular'],
        2026 => ['chat', 'celular', 'email', 'alerta'],
    ];

    public function __construct(
        private readonly CarregadorDeMensagens $mensagens,
        private readonly RotaDaJornada $rota,
        private readonly CatalogoDeTarefas $catalogo,
    ) {}

    /**
     * A conversa de uma tarefa até onde o jogador chegou.
     *
     * @param  int  $etapasVencidas  quantas etapas já passaram (a tarefa concluída entrega tudo)
     * @param  array<string, string>  $respostas  mensagem => resposta escolhida
     * @return list<array<string, mixed>>|null null se a tarefa não tem arquivo de mensagens
     */
    public function daTarefa(string $tarefa, int $etapasVencidas, bool $concluida, array $respostas = []): ?array
    {
        $lista = $this->mensagens->conversa($tarefa);
        if ($lista === null) {
            return null;
        }

        $entregues = [];
        $viuDemanda = false;
        foreach ($lista as $m) {
            if ($m['etapa'] === null) {
                // A primeira mensagem sem etapa é a demanda; as seguintes, o fechamento. A réplica a uma resposta
                // do jogador chega assim que ele escolhe (escolhida() abaixo).
                $eDemanda = ! $viuDemanda && ! isset($m['respondeA']);
                $viuDemanda = $viuDemanda || $eDemanda;
                // `respondeA` com tipo `conversa` é a réplica imediata; com outro tipo (elogio...) é a variante do
                // fechamento, que chega junto com ele e muda só o tom.
                $chegou = $eDemanda || $concluida || (isset($m['respondeA']) && $m['tipo'] === 'conversa');
            } else {
                $chegou = $concluida || $m['etapa'] <= min(3, $etapasVencidas + 1);
            }
            if ($chegou && $this->escolhida($m, $respostas)) {
                $entregues[] = $m;
            }
        }

        return $entregues;
    }

    /**
     * Qualquer conversa (tarefa, abertura ou ponte) até onde o jogador chegou. Abertura e ponte chegam inteiras.
     *
     * @param  array<string, string>  $respostas
     * @return list<array<string, mixed>>|null
     */
    public function daConversa(string $id, int $etapasVencidas, bool $concluida, array $respostas = []): ?array
    {
        if (preg_match('/^(abertura|ponte_)/', $id) === 1) {
            $lista = $this->mensagens->conversa($id);

            return $lista === null ? null : array_values(array_filter($lista, fn (array $m) => $this->escolhida($m, $respostas)));
        }

        return $this->daTarefa($id, $etapasVencidas, $concluida, $respostas);
    }

    /**
     * Abertura (na primeira fase) ou ponte (na chegada das demais), em grupos por época. Null se a fase não tem.
     * Quem chega sem ter feito a fase anterior ("Ir direto para uma época") não recebe a despedida dela: o lado de
     * lá da ponte fala de um trabalho que essa pessoa não fez.
     *
     * @param  array<string, string>  $respostas
     * @return list<array{id: string, era: int, mensagens: list<array<string, mixed>>}>|null
     */
    public function chegada(int $fase, array $respostas = [], bool $anteriorFeita = true): ?array
    {
        $ativas = $this->rota->ativas();
        $i = array_search($fase, $ativas, true);
        if ($i === false) {
            return null;
        }

        $destino = self::ERA_DA_FASE[$fase] ?? 0;
        if ($i === 0) {
            $id = 'abertura';
            $origem = $destino;
        } else {
            $anterior = $ativas[$i - 1];
            $id = (string) (config('hello.pontes')["{$anterior}-{$fase}"] ?? '');
            $origem = self::ERA_DA_FASE[$anterior] ?? 0;
        }

        $lista = $id === '' ? null : $this->mensagens->conversa($id);
        if ($lista === null) {
            return null;
        }

        $grupos = [];
        $era = $origem;
        foreach ($lista as $m) {
            if (! $this->escolhida($m, $respostas)) {
                continue;
            }
            $era = self::eraDoCanal((string) $m['canal'], $era, $destino);
            if ($i > 0 && ! $anteriorFeita && $era === $origem) {
                continue;
            }
            $ultimo = array_key_last($grupos);
            if ($ultimo === null || $grupos[$ultimo]['era'] !== $era) {
                $grupos[] = ['id' => $id, 'era' => $era, 'mensagens' => []];
                $ultimo = array_key_last($grupos);
            }
            $grupos[$ultimo]['mensagens'][] = $m;
        }

        return $grupos;
    }

    /**
     * A época de uma mensagem, pelo canal. Canal que só existe numa época decide sozinho (`fax` é de 1989). Canal que
     * existe em várias fica na época em que a conversa está (`atual`) se ela o tem; senão a conversa mudou de época
     * e vale a mais recente que não passa da chegada (`destino`): num salto de 1985 a 2005, o primeiro `mensageiro` já
     * é o de 2005. Canal desconhecido não muda a época.
     */
    public static function eraDoCanal(string $canal, int $atual, int $destino): int
    {
        $eras = array_keys(array_filter(self::CANAIS_DA_ERA, fn (array $canais) => in_array($canal, $canais, true)));
        if ($eras === [] || in_array($atual, $eras, true)) {
            return $atual;
        }
        $ate = array_filter($eras, fn (int $e) => $e <= $destino);

        return $ate === [] ? min($eras) : max($ate);
    }

    /**
     * O que a página da fase recebe sobre a mesa. `null` quando nenhuma conversa existe (a página usa o enunciado).
     *
     * @param  array<string, mixed>|null  $progresso  o retorno de ProgressoDaFase::de
     * @return array<string, mixed>|null
     */
    public function paraFase(Fase $fase, ?Authenticatable $jogador, ?array $progresso): ?array
    {
        $estados = $jogador === null
            ? collect()
            : EstadoDeMensagem::where('jogador_id', $jogador->getAuthIdentifier())->get();
        $lidas = $estados->whereNotNull('lida_em')->pluck('mensagem')->values()->all();
        $respostas = $estados->whereNotNull('resposta')->pluck('resposta', 'mensagem')->all();

        $tarefas = [];
        foreach ($fase->tarefas as $t) {
            $estado = $progresso['tarefas'][$t->id] ?? null;
            $conversa = $this->daTarefa($t->id, (int) ($estado['etapas'] ?? 0), (bool) ($estado['concluida'] ?? false), $respostas);
            if ($conversa !== null) {
                $tarefas[$t->id] = $conversa;
            }
        }

        $chegada = $this->chegada($fase->numero, $respostas, $this->fezAFaseAnterior($fase->numero, $jogador));
        if ($tarefas === [] && $chegada === null) {
            return null;
        }

        return [
            'nome' => $jogador instanceof Jogador ? $jogador->nome : null,
            'tarefas' => (object) $tarefas,
            'chegada' => $chegada,
            'lidas' => $lidas,
            'respostas' => (object) $respostas,
        ];
    }

    private function fezAFaseAnterior(int $fase, ?Authenticatable $jogador): bool
    {
        $ativas = $this->rota->ativas();
        $i = array_search($fase, $ativas, true);
        if ($i === false || $i === 0) {
            return true;
        }
        if ($jogador === null) {
            return false;
        }
        $ids = array_map(fn (Tarefa $t) => $t->id, $this->catalogo->fase($ativas[$i - 1])->tarefas ?? []);
        $feitas = Progresso::where('jogador_id', $jogador->getAuthIdentifier())->whereIn('tarefa', $ids)->whereNotNull('concluida_em')->count();

        return $ids !== [] && $feitas === count($ids);
    }

    /**
     * Mensagens de réplica (`respondeA`) só existem para quem escolheu aquela resposta.
     *
     * @param  array<string, mixed>  $m
     * @param  array<string, string>  $respostas
     */
    private function escolhida(array $m, array $respostas): bool
    {
        return ! isset($m['respondeA']) || in_array($m['respondeA'], $respostas, true);
    }

    /** A mensagem existe, chegou e tem essa resposta? Usado por quem grava a escolha. */
    public function podeResponder(Tarefa|string $tarefa, string $mensagem, string $resposta, int $etapasVencidas, bool $concluida): bool
    {
        $id = $tarefa instanceof Tarefa ? $tarefa->id : $tarefa;
        foreach ($this->daTarefa($id, $etapasVencidas, $concluida) ?? [] as $m) {
            if ($m['id'] === $mensagem) {
                return in_array($resposta, array_column($m['respostas'] ?? [], 'id'), true);
            }
        }

        return false;
    }
}
