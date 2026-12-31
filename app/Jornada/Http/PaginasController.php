<?php

namespace App\Jornada\Http;

use App\Contas\Jogador;
use App\Dificuldade\PreparadorDaFase;
use App\Escritorio\CarregadorDeEscritorio;
use App\Escritorio\Catalogo;
use App\Escritorio\EstadoDoEscritorio;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Dialogos\ProgressoDoRoteiro;
use App\Jornada\Dialogos\RepositorioDeRoteiros;
use App\Jornada\Mensagens\EntregaDeMensagens;
use App\Jornada\OndeContinuar;
use App\Jornada\PortaDasCenas;
use App\Jornada\RotaDaJornada;
use App\Passeio\PasseioConcluido;
use App\Passeio\TrilhaDoPasseio;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PaginasController
{
    public function inicio(Request $request, RotaDaJornada $rota, OndeContinuar $continuar): Response
    {
        $jogador = $request->user();

        return Inertia::render('Inicio', [
            'fasesAtivas' => $rota->ativas(),
            // Quem já tem jogador: se já começou e para onde "Continuar a jornada" leva.
            'jornada' => $jogador instanceof Jogador ? $continuar->de($jogador) : null,
        ]);
    }

    /**
     * A introdução é só do primeiro acesso: quem já tem conta, ou já começou a jogar, segue para o ponto atual da
     * jornada. Visitante recém-criado e quem ainda não tem jogador veem a cena (ela não pede sessão).
     */
    public function introducao(Request $request, OndeContinuar $continuar): Response|RedirectResponse
    {
        $jogador = $request->user();
        if ($jogador instanceof Jogador) {
            $jornada = $continuar->de($jogador);
            if (! $jogador->ehVisitante() || $jornada['comecou']) {
                return redirect($jornada['destino']);
            }
        }

        return Inertia::render('Introducao');
    }

    public function abertura(Request $request, RepositorioDeRoteiros $roteiros, RotaDaJornada $rota): Response
    {
        return Inertia::render('Abertura', [
            ...$this->roteiro($request, $roteiros, 'abertura'),
            'primeiraFase' => $rota->primeira(),
        ]);
    }

    public function fase(Request $request, int $n, CatalogoDeTarefas $catalogo, RotaDaJornada $rota, PreparadorDaFase $preparador, EntregaDeMensagens $mesa, EstadoDoEscritorio $estado): Response
    {
        $fase = $catalogo->fase($n);
        abort_if($fase === null || ! $rota->ativa($n), 404);

        // A fase já sai moldada pelo modo de cada tarefa. Sem jogador, a tela deixa jogar como visitante antes do primeiro envio.
        $pagina = $preparador->preparar($fase, $request->user());

        return Inertia::render('Fase', [
            'fase' => $pagina['fase'],
            'progresso' => $pagina['progresso'],
            'dificuldade' => $pagina['dificuldade'],
            // A mesa do dev: o que já chegou da conversa de cada tarefa (nada de etapa futura) e o que ele já leu.
            'mesa' => $mesa->paraFase($fase, $request->user(), $pagina['progresso']),
            'limites' => ['tentativas_por_minuto' => 30],
            // Para onde "Fechar a fase" leva: a viagem (ou ponte) desta fase, ou o final.
            'proxima' => $rota->proximaDe($n) === null ? '/final' : "/viagem/{$n}",
            // O escritório da versão 2 (docs/v2/): só com o flag ligado e se a época tem arquivo válido. Nulo = a fase de hoje.
            'escritorio' => $this->escritorio($n, $request, $estado),
        ]);
    }

    /**
     * A prop do escritório, montada por lista fixa de campos (ConteudoDoEscritorio::paraNavegador). Só o cenário e os
     * textos de cena: nada de solução, teste, pista nem código passa por aqui.
     *
     * @return array<string, mixed>|null
     */
    private function escritorio(int $fase, Request $request, EstadoDoEscritorio $estado): ?array
    {
        if (! config('hello.escritorio')) {
            return null;
        }
        $conteudo = CarregadorDeEscritorio::daConfig()->daFase($fase);
        if ($conteudo === null) {
            return null;
        }

        return $conteudo->paraNavegador() + [
            // Marcos, conquistas e lembranças do jogador (só lê; quem grava é o POST de marcos).
            'estado' => $estado->paraFase($fase, $request->user()),
            // As tarefas que têm Passeio: o objeto do Hello só se oferece nelas.
            'passeio_tarefas' => array_values(array_map('strval', (array) config('hello.passeio.trilha'))),
            // Os ids que o POST de marcos aceita nesta fase (sem o prefixo `obj-` do JSON): o cliente só manda destes.
            'marcaveis' => Catalogo::de($fase),
        ];
    }

    /** {n} é a fase de onde se sai; o roteiro é viagemN ou a ponte configurada, conforme as fases ativas. */
    public function viagem(Request $request, int $n, RepositorioDeRoteiros $roteiros, RotaDaJornada $rota, CatalogoDeTarefas $catalogo, PortaDasCenas $porta): Response|RedirectResponse
    {
        $id = $rota->roteiroDaViagem($n);
        abort_if($id === null, 404);

        // Cena de uma época que o jogador ainda não fechou: de volta ao ponto atual, sem estragar a surpresa.
        if (! $porta->viagemLiberada($request->user(), $n)) {
            return redirect($porta->pontoAtual($request->user()));
        }

        $destino = $rota->proximaDe($n);

        return Inertia::render('Viagem', [
            'numero' => $n,
            'proxima' => ['fase' => $destino, 'linguagem' => $catalogo->fase($destino)?->linguagem],
            // Vindo do Passeio (?passeio=1), a cena devolve à trilha, não à fase.
            'passeio' => $request->boolean('passeio'),
            ...$this->roteiro($request, $roteiros, $id),
        ]);
    }

    public function final(Request $request, RepositorioDeRoteiros $roteiros, PortaDasCenas $porta, TrilhaDoPasseio $trilha): Response|RedirectResponse
    {
        if (! $porta->finalLiberado($request->user())) {
            return redirect($porta->pontoAtual($request->user()));
        }

        return Inertia::render('Final', $this->roteiro($request, $roteiros, 'final') + [
            'passeio' => $this->fimDoPasseio($request, $trilha),
        ]);
    }

    /**
     * A ponte do Passeio para o jogo (docs/passeio.md): só com `?passeio=1` e só para quem leu ao menos uma tarefa da
     * trilha. É só texto e um link: não grava nada, e o Passeio continua como estava (a trilha de volta fica à mão).
     *
     * @return array{primeira: string|null}|null
     */
    private function fimDoPasseio(Request $request, TrilhaDoPasseio $trilha): ?array
    {
        $jogador = $request->user();
        if ($request->query('passeio') !== '1' || ! $jogador instanceof Jogador) {
            return null;
        }
        if (! PasseioConcluido::where('jogador_id', $jogador->id)->exists()) {
            return null;
        }

        return ['primeira' => $trilha->ids()[0] ?? null];
    }

    /**
     * O roteiro validado no servidor e, se houver jogador e o nó salvo ainda
     * existir neste roteiro, onde ele parou.
     *
     * @return array{roteiro: array<string, mixed>, progresso: array<string, mixed>|null}
     */
    private function roteiro(Request $request, RepositorioDeRoteiros $roteiros, string $id): array
    {
        $roteiro = $roteiros->paraNavegador($id);
        $progresso = null;

        $jogador = $request->user();
        if ($jogador !== null) {
            $salvo = ProgressoDoRoteiro::where('jogador_id', $jogador->getAuthIdentifier())->where('roteiro', $id)->first();
            $nos = $roteiros->nos($id);
            if ($salvo !== null && isset($nos[$salvo->no])) {
                $validas = array_values(array_filter(
                    $salvo->escolhas,
                    fn (array $e) => isset($nos[$e['no']]['escolhas'][$e['indice']]),
                ));
                $progresso = [
                    'no' => $salvo->no,
                    'escolhas' => $validas,
                    'concluido' => $salvo->concluido_em !== null,
                ];
            }
        }

        return ['roteiro' => $roteiro, 'progresso' => $progresso];
    }
}
