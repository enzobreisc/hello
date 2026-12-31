<?php

namespace App\Dificuldade\Http;

use App\Contas\Jogador;
use App\Dificuldade\CalculadoraDoEstado;
use App\Dificuldade\Modo;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\OndeContinuar;
use App\Jornada\RotaDaJornada;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ModoController
{
    /** A tela de escolha, logo depois da introdução e antes da abertura. */
    public function mostrar(Request $request, RotaDaJornada $rota, OndeContinuar $continuar): Response
    {
        $jogador = $request->user();
        // Rede de segurança para conta criada antes da pergunta: quem já tem avanço guardado já passou por aqui.
        $comecou = $jogador instanceof Jogador && $continuar->de($jogador)['comecou'];

        return Inertia::render('Modo', [
            'modos' => array_map(fn (Modo $m) => $m->cartao(), Modo::cases()),
            'atual' => ($jogador instanceof Jogador ? $jogador->modo : Modo::daTexto($request->session()->get('modo_escolhido')))->value,
            'primeiraFase' => $rota->primeira(),
            // Para onde a escolha leva: a abertura de 1985 na primeira vez; quem já começou a jogar volta à fase.
            'proximo' => $comecou ? '/fase/'.$rota->primeira() : '/abertura',
            // A pergunta "Você já programou?" é só da primeira vez: quem já guardou um modo vê os cartões direto.
            // A resposta fica na conta (`modo_escolhido_em`), não só na sessão, para valer em outro aparelho.
            // O Passeio sugere o Fácil (`/modo?sugerido=facil`): só pré-marca o cartão, quem decide é o jogador.
            'sugerido' => $request->query('sugerido') === Modo::Facil->value ? Modo::Facil->value : null,
            'jaEscolheu' => $request->session()->has('modo_escolhido') || ($jogador instanceof Jogador && ($jogador->modo_escolhido_em !== null || $jogador->modo !== Modo::Normal || $comecou)),
        ]);
    }

    /**
     * Guarda o modo. Visitante e conta usam o mesmo registro; quem ainda não entrou deixa a escolha na sessão,
     * e ela vale quando o visitante for criado. Com `tarefa`, recusa (409) se a etapa dela já foi iniciada:
     * a regra é do servidor, o botão desligado da tela é só cortesia.
     */
    public function atualizar(Request $request, CatalogoDeTarefas $catalogo, RotaDaJornada $rota, CalculadoraDoEstado $estados): JsonResponse
    {
        $dados = $request->validate([
            'modo' => ['required', 'string', Rule::in(array_map(fn (Modo $m) => $m->value, Modo::cases()))],
            'tarefa' => ['sometimes', 'nullable', 'string', 'max:20'],
        ]);
        $modo = Modo::from($dados['modo']);

        $jogador = $request->user();
        if (! $jogador instanceof Jogador) {
            $request->session()->put('modo_escolhido', $modo->value);

            return response()->json(['modo' => $modo->value, 'guardado' => 'sessao']);
        }

        $id = $dados['tarefa'] ?? null;
        if (is_string($id) && $id !== '') {
            $tarefa = $catalogo->tarefa($id);
            abort_if($tarefa === null || ! $rota->ativa($tarefa->fase), 404);

            $estado = $estados->de((int) $jogador->getAuthIdentifier(), $tarefa, $jogador->modo);
            if ($estado->travado && $estado->modo !== $modo) {
                return response()->json([
                    'erro' => 'travado',
                    'modo' => $estado->modo->value,
                    'mensagem' => 'Esta etapa já foi iniciada no modo '.$estado->modo->rotulo().'. Vença a etapa para poder trocar de modo.',
                ], 409);
            }
        }

        $jogador->forceFill(['modo' => $modo, 'modo_escolhido_em' => $jogador->modo_escolhido_em ?? now()])->save();
        // Marca que já houve escolha, para a tela /modo não repetir a pergunta "Você já programou?".
        $request->session()->put('modo_escolhido', $modo->value);

        return response()->json(['modo' => $modo->value, 'guardado' => 'jogador']);
    }
}
