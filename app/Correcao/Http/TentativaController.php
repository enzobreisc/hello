<?php

namespace App\Correcao\Http;

use App\BancoDescartavel\BancoDescartavelIndisponivel;
use App\Correcao\CodigoIncompleto;
use App\Correcao\CorretorComExemplo;
use App\Correcao\CorrigirTentativa;
use App\Correcao\Navegador\CorretorDoNavegador;
use App\Correcao\Navegador\SeloDoNavegador;
use App\Correcao\PistaPorEtapa;
use App\Correcao\RegistroDeCorretores;
use App\Correcao\SituacaoDaTentativa;
use App\Correcao\Tentativa;
use App\Dificuldade\ApresentadorDoModo;
use App\Dificuldade\CalculadoraDoEstado;
use App\Dificuldade\CarregadorDeDificuldade;
use App\Dificuldade\Modo;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Mensagens\EntregaDeMensagens;
use App\Jornada\Mensagens\EstadoDeMensagem;
use App\Jornada\Progresso;
use App\Jornada\ProgressoDaFase;
use App\Jornada\RotaDaJornada;
use App\Jornada\Tarefa;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class TentativaController
{
    public function store(Request $request, string $tarefa, CatalogoDeTarefas $catalogo, RegistroDeCorretores $corretores, RotaDaJornada $rota, ProgressoDaFase $progresso, CalculadoraDoEstado $estados, CarregadorDeDificuldade $conteudos, ApresentadorDoModo $apresentador, EntregaDeMensagens $mesa, SeloDoNavegador $selos): JsonResponse
    {
        $dados = $request->validate([
            'codigo' => ['required', 'string', 'max:20000'],
            'chave' => ['required', 'string', 'max:100'],
        ]);

        $definicao = $catalogo->tarefa($tarefa);
        abort_if($definicao === null || ! $rota->ativa($definicao->fase), 404);

        $jogador = $request->user();
        abort_if($jogador === null, 401);

        // Fase sem corretor (SQL e IA, por enquanto): nada é gravado e a tela mostra um aviso,
        // em vez de contar uma tentativa que ninguém corrigiu.
        if ($corretores->paraFase($definicao->fase) === null) {
            return response()->json([
                'situacao' => 'indisponivel',
                'mensagem' => 'A correção desta fase ainda não está disponível. Seu código não foi enviado e nada foi perdido.',
            ], 503);
        }

        $jogadorId = (int) $jogador->getAuthIdentifier();
        $preferencia = $jogador->modo;

        // O modo e a etapa valem os que o SERVIDOR calcula: nada que o navegador mande muda isto.
        $estado = $estados->de($jogadorId, $definicao, $preferencia);

        // Difícil com as tentativas da etapa esgotadas: nada é gravado (como no 503) e a tela explica a saída.
        // Um reenvio da mesma chave (rede que falhou) passa: ele devolve a tentativa já corrigida.
        if (! $estado->podeEnviar() && ! Tentativa::where('chave', $dados['chave'])->where('jogador_id', $jogadorId)->exists()) {
            return response()->json([
                'situacao' => 'sem_tentativas',
                'modo' => $estado->modo->value,
                'mensagem' => 'As tentativas desta etapa acabaram. Troque para o modo Normal ou Fácil (no seletor de modo) para continuar daqui.',
                'tentativas' => ['usadas' => $estado->tentativasNaEtapa, 'limite' => $estado->limiteDeTentativas, 'restantes' => 0],
            ], 422);
        }

        // Fases que rodam no navegador (JavaScript, versão 2): o navegador manda o resultado de cada teste e o selo que
        // recebeu com os casos. O servidor confere a forma e o selo; o resultado vale como progresso, nunca como ranking.
        $extras = [];
        if ($corretores->paraFase($definicao->fase) instanceof CorretorDoNavegador) {
            $enviado = $request->validate([
                'selo' => ['required', 'string', 'max:600'],
                'resultados' => ['required', 'array', 'max:60'],
                'resultados.*.id' => ['required', 'string', 'max:60'],
                'resultados.*.passou' => ['required', 'boolean'],
                'resultados.*.mensagem' => ['nullable', 'string', 'max:300'],
                'desafio' => ['nullable', 'array'],
                'desafio.passou' => ['required_with:desafio', 'boolean'],
                'desafio.mensagens' => ['nullable', 'array', 'max:20'],
                'desafio.mensagens.*' => ['string', 'max:300'],
            ]);
            $selo = $selos->validar($enviado['selo'], (int) $jogador->getAuthIdentifier(), $definicao->id, $definicao->versao);
            // Selo falso, vencido ou de outra tarefa; ou Difícil sem o selo do Difícil (as restrições não foram carregadas).
            if ($selo === null || ($estado->modo === Modo::Dificil && $selo['m'] !== Modo::Dificil->value)) {
                return response()->json([
                    'situacao' => 'selo_invalido',
                    'mensagem' => 'Esta tentativa não tem um selo válido. Recarregue a página e tente de novo.',
                ], 422);
            }
            $extras = [
                'origem' => 'navegador',
                'resultados_navegador' => [
                    'resultados' => array_map(fn (array $r) => ['id' => $r['id'], 'passou' => (bool) $r['passou'], 'mensagem' => $r['mensagem'] ?? null], $enviado['resultados']),
                    'desafio' => $enviado['desafio'] ?? null,
                ],
            ];
        }

        // Reenvio com a mesma chave (clique duplo, ou duas requisições ao mesmo tempo) devolve a tentativa já criada.
        $tentativa = Tentativa::createOrFirst(
            ['chave' => $dados['chave']],
            [
                'jogador_id' => $jogador->getAuthIdentifier(),
                'tarefa' => $definicao->id,
                'tarefa_versao' => $definicao->versao,
                'codigo' => $dados['codigo'],
                'situacao' => SituacaoDaTentativa::Pendente,
                'modo' => $estado->modo,
                'etapa' => $estado->etapa,
                ...$extras,
            ],
        );

        // Chave de outro jogador ou de outra tarefa: não revela nem reaproveita.
        abort_if(
            $tentativa->jogador_id !== $jogador->getAuthIdentifier() || $tentativa->tarefa !== $definicao->id,
            409,
            'Chave de envio já usada.',
        );

        if ($tentativa->wasRecentlyCreated) {
            try {
                CorrigirTentativa::dispatchSync($tentativa);
            } catch (CodigoIncompleto $e) {
                // Lacuna ____ sem preencher: nenhum teste rodou, então nada é gravado nem conta como falha ou tentativa.
                $tentativa->resultados()->delete();
                $tentativa->delete();

                return response()->json([
                    'situacao' => 'incompleto',
                    'mensagem' => $e->getMessage().' Preencha as lacunas e execute de novo: esta tentativa não foi contada.',
                ], 422);
            } catch (BancoDescartavelIndisponivel $e) {
                // O banco de correção está fora do ar: a tentativa não foi corrigida, então não fica registrada
                // (o jogador reenvia com a mesma chave ou outra, sem perder nada) e a tela mostra o aviso (503).
                report($e);
                $tentativa->resultados()->delete();
                $tentativa->delete();

                return response()->json([
                    'situacao' => 'indisponivel',
                    'mensagem' => 'A correção desta fase está fora do ar agora. Seu código não foi enviado e nada foi perdido; tente de novo daqui a pouco.',
                ], 503);
            }
            $tentativa->refresh();
        }

        $resultados = $tentativa->resultados()->orderBy('id')->get();

        $etapa = $definicao->etapasConcluidas($resultados->pluck('passou')->map(fn ($p) => (bool) $p)->all());

        // O exemplo visível é o código do próprio jogador rodando nos dados dele; não vai nenhum teste escondido.
        $restricoes = $tentativa->modo === Modo::Dificil ? $conteudos->tarefa($definicao->id)?->restricoes() : null;
        $corretor = $corretores->paraFase($definicao->fase, $restricoes);
        $exemplo = null;
        if ($corretor instanceof CorretorComExemplo) {
            try {
                $exemplo = $corretor->exemplo($tentativa, $definicao);
            } catch (Throwable $e) {
                report($e);
            }
        }

        $fase = $catalogo->fase($definicao->fase);
        $total = count($definicao->etapas);
        // A etapa em que o jogador estava ao enviar, ou a última que este envio venceu: as seguintes ficam bloqueadas
        // (só a contagem), em vez de aparecerem como testes reprovados antes de ele chegar nelas (R2-1).
        $visivel = max((int) $tentativa->etapa, min($total, $etapa));
        $proximaEtapa = $definicao->etapas[$etapa] ?? null;
        $aprovada = $tentativa->situacao === SituacaoDaTentativa::Aprovada;

        // A resposta é moldada pelo modo em que ESTE envio foi corrigido.
        $modo = $tentativa->modo;
        $conteudo = $conteudos->tarefa($definicao->id);
        $lista = $resultados->map(fn ($r) => ['nome' => $r->nome, 'passou' => (bool) $r->passou, 'mensagem' => $r->mensagem])->all();
        $depois = $progresso->daTarefa($jogadorId, $definicao, $preferencia);
        // As pistas liberadas saem recortadas até a etapa do jogador: o texto das etapas seguintes não vai ao navegador.
        $depois['dicas']['liberadas'] = PistaPorEtapa::recortarLiberadas((array) $depois['dicas']['liberadas'], (int) $depois['etapa'], $total, $aprovada || (bool) $depois['concluida']);
        $linha = Progresso::where('jogador_id', $jogadorId)->where('tarefa', $definicao->id)->whereNotNull('concluida_em')->first();

        return response()->json([
            'tarefa' => $definicao->id,
            'situacao' => $tentativa->situacao->value,
            'modo' => $modo->value,
            'concluida' => $aprovada,
            'etapas_total' => $total,
            // A etapa que vem agora: só título e objetivo, que a página já mostra.
            'proxima_etapa' => $aprovada || $proximaEtapa === null ? null : [
                'n' => (int) ($proximaEtapa['n'] ?? $etapa + 1),
                'titulo' => (string) ($proximaEtapa['titulo'] ?? ''),
                'objetivo' => (string) ($proximaEtapa['objetivo'] ?? ''),
            ],
            'fase_concluida' => $aprovada && $fase !== null && $progresso->faseConcluida($jogadorId, $fase),
            'duracao_ms' => $tentativa->duracao_ms,
            // Só os testes da etapa em que o jogador estava (e das anteriores): os das etapas futuras não aparecem como
            // falha nem entregam o que vem depois; chegam só como contagem em `etapas_bloqueadas`.
            'resultados' => array_slice($apresentador->resultados($definicao, $modo, $conteudo, $lista), 0, $this->testesVisiveis($definicao, $visivel)),
            'etapas_bloqueadas' => $this->etapasBloqueadas($definicao, $visivel),
            'etapas_concluidas' => $etapa,
            'exemplo' => $apresentador->exemplo($exemplo, $modo),
            // Fácil: o erro explicado que vem só do exemplo (ex.: o programa não montou). Nos outros modos, null.
            'didatico_geral' => $modo === Modo::Facil && ! $aprovada ? $apresentador->didaticoDoExemplo($conteudo, $exemplo) : null,
            // Tentativas, solução, pontos e travas: o que a tela precisa para o modo, já decidido aqui.
            'estado' => $depois,
            // O que da conversa da tarefa já chegou (a próxima etapa, o fechamento): null se a tarefa não tem mensagens.
            'mensagens' => $mesa->daTarefa(
                $definicao->id,
                (int) $depois['etapas'],
                (bool) $depois['concluida'],
                EstadoDeMensagem::where('jogador_id', $jogadorId)->whereNotNull('resposta')->pluck('resposta', 'mensagem')->all(),
            ),
            // Resumo da tarefa só quando ela está concluída.
            'resumo' => $linha === null ? null : [
                'modo' => $linha->modo->value,
                'pontos' => $linha->pontos,
                'com_ajuda' => $linha->com_ajuda,
                'custo_dicas' => $depois['dicas']['gasto'],
                'tentativas' => Tentativa::where('jogador_id', $jogadorId)->where('tarefa', $definicao->id)->count(),
                'multiplicador' => $linha->modo->multiplicador(),
            ],
        ], $tentativa->wasRecentlyCreated ? 201 : 200);
    }

    /** Quantos testes (a contar do primeiro) o jogador pode ver: os das etapas até a dele, em ordem. */
    private function testesVisiveis(Tarefa $tarefa, int $etapa): int
    {
        $total = 0;
        foreach (array_slice($tarefa->etapas, 0, max(1, $etapa)) as $e) {
            $total += count((array) ($e['testes'] ?? []));
        }

        return $total;
    }

    /**
     * As etapas depois da do jogador: só o número e quantos testes têm (nada de nome nem de enunciado).
     *
     * @return list<array{n: int, testes: int}>
     */
    private function etapasBloqueadas(Tarefa $tarefa, int $etapa): array
    {
        $bloqueadas = [];
        foreach (array_slice($tarefa->etapas, max(1, $etapa), null, true) as $i => $e) {
            $bloqueadas[] = ['n' => (int) ($e['n'] ?? $i + 1), 'testes' => count((array) ($e['testes'] ?? []))];
        }

        return $bloqueadas;
    }
}
