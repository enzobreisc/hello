<?php

namespace App\Correcao\Http;

use App\Correcao\CorretorComExemplo;
use App\Correcao\CorrigirTentativa;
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
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class TentativaController
{
    public function store(Request $request, string $tarefa, CatalogoDeTarefas $catalogo, RegistroDeCorretores $corretores, RotaDaJornada $rota, ProgressoDaFase $progresso, CalculadoraDoEstado $estados, CarregadorDeDificuldade $conteudos, ApresentadorDoModo $apresentador, EntregaDeMensagens $mesa): JsonResponse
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
            ],
        );

        // Chave de outro jogador ou de outra tarefa: não revela nem reaproveita.
        abort_if(
            $tentativa->jogador_id !== $jogador->getAuthIdentifier() || $tentativa->tarefa !== $definicao->id,
            409,
            'Chave de envio já usada.',
        );

        if ($tentativa->wasRecentlyCreated) {
            CorrigirTentativa::dispatchSync($tentativa);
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
        $proximaEtapa = $definicao->etapas[$etapa] ?? null;
        $aprovada = $tentativa->situacao === SituacaoDaTentativa::Aprovada;

        // A resposta é moldada pelo modo em que ESTE envio foi corrigido.
        $modo = $tentativa->modo;
        $conteudo = $conteudos->tarefa($definicao->id);
        $lista = $resultados->map(fn ($r) => ['nome' => $r->nome, 'passou' => (bool) $r->passou, 'mensagem' => $r->mensagem])->all();
        $depois = $progresso->daTarefa($jogadorId, $definicao, $preferencia);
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
            'resultados' => $apresentador->resultados($definicao, $modo, $conteudo, $lista),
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
}
