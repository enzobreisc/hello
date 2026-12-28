import { useCallback, useMemo, useState } from 'react';

import { efeitosDoPalco } from '../cutscenes/palco';
import type { CenaDoRoteiro, EventoDePalco, Palco } from '../cutscenes/palco';
import Dialogo from './Dialogo';
import type { EstadoParaSalvar } from './Dialogo';
import PalcoPadrao, { ContextoDaViagem } from './PalcoPadrao';
import type { CenaDeNo, ProgressoSalvo, Roteiro } from './tipos';
import { useProgresso } from './useProgresso';

/** Visitante não tem conta: o ponto onde parou fica na aba (sessionStorage), para recarregar não recomeçar a cena. */
const chaveDaAba = (id: string) => `hello.roteiro.${id}`;

function lerDaAba(id: string): ProgressoSalvo | null {
    try {
        const bruto = window.sessionStorage.getItem(chaveDaAba(id));
        const p = bruto ? (JSON.parse(bruto) as ProgressoSalvo) : null;
        return p && typeof p.no === 'string' && Array.isArray(p.escolhas) ? p : null;
    } catch {
        return null;
    }
}

function gravarNaAba(id: string, estado: EstadoParaSalvar) {
    try {
        if (estado.concluido) {
            window.sessionStorage.removeItem(chaveDaAba(id));
        } else {
            window.sessionStorage.setItem(chaveDaAba(id), JSON.stringify({ no: estado.no, escolhas: estado.escolhas, concluido: false }));
        }
    } catch {
        /* armazenamento bloqueado: segue sem lembrar */
    }
}

export interface CenaDeRoteiroProps {
    roteiro: Roteiro;
    /** Palco da viagem (cutscenes/cenas.ts). Sem ele, usa o palco provisório. */
    palco?: Palco;
    progresso?: ProgressoSalvo | null;
    reduzirMovimento: boolean;
    /** Só grava o progresso se houver jogador. */
    salvarProgresso: boolean;
    /** Texto do botão do último nó. */
    rotuloFinal?: string;
    /** Passa da saída para a chegada sem a animação de 'ida' (o Final fica no mesmo ano). */
    semIda?: boolean;
    /** O roteiro acabou (ou o jogador pulou): vá para a próxima fase. */
    onFim(): void;
}

/**
 * Sequência da viagem: 'saida' → 'ida' → 'chegada' → 'cartoes'.
 * Durante a 'ida' só o palco aparece, e é ele quem avisa que acabou (onIdaFim).
 * O Dialogo fica montado o tempo todo, escondido durante a 'ida', e guarda o histórico.
 */
export default function CenaDeRoteiro({
    roteiro,
    palco: Palco = PalcoPadrao,
    progresso,
    reduzirMovimento,
    salvarProgresso,
    rotuloFinal,
    semIda = false,
    onFim,
}: CenaDeRoteiroProps) {
    // useState com função: lê a aba uma vez, na montagem (o estado do diálogo também só nasce uma vez).
    const [daAba] = useState(() => (salvarProgresso || progresso ? null : lerDaAba(roteiro.id)));
    const origem = progresso ?? daAba;
    const retomar = origem && !origem.concluido ? origem : null;
    const [ida, setIda] = useState(false);
    const [evento, setEvento] = useState<EventoDePalco | null>(null);
    const { salvar, descarregar } = useProgresso(roteiro.id, salvarProgresso);

    const dados = useMemo(
        () => ({
            deAno: roteiro.de_ano,
            paraAno: roteiro.para_ano,
            saidaLocal: roteiro.saida.local,
            chegadaLocal: roteiro.local,
        }),
        [roteiro],
    );

    const aoMudarDeCena = useCallback(
        (de: CenaDeNo, para: CenaDeNo) => {
            if (de === 'saida' && para === 'chegada' && !semIda) {
                setIda(true);
            }
            descarregar();
        },
        [semIda, descarregar],
    );

    // Idempotente: um palco que chame onIdaFim duas vezes não faz nada na segunda.
    const aoTerminarIda = useCallback(() => setIda(false), []);

    // Quem desenha tremer, piscar, zoom e interjeição: o palco que os declara; o motor, o resto.
    const efeitosDoPalcoNaCena = useCallback((c: CenaDeNo) => efeitosDoPalco(Palco, c), [Palco]);

    const aoMudarEstado = useCallback(
        (estado: EstadoParaSalvar) => {
            if (salvarProgresso) {
                salvar(estado);
            } else {
                gravarNaAba(roteiro.id, estado);
            }
        },
        [salvar, salvarProgresso, roteiro.id],
    );

    const aoTerminar = useCallback(() => {
        descarregar();
        onFim();
    }, [descarregar, onFim]);

    // Antes do primeiro evento, a cena é a do nó em que o diálogo começa (início, ou onde o jogador parou).
    const cenaInicial = roteiro.nos.find((n) => n.id === (retomar?.no ?? roteiro.inicio))?.cena ?? 'saida';
    const cena: CenaDoRoteiro = ida ? 'ida' : (evento?.cena ?? cenaInicial);

    return (
        <ContextoDaViagem.Provider value={dados}>
            <Dialogo
                roteiro={roteiro}
                reduzirMovimento={reduzirMovimento}
                inicial={retomar}
                oculto={ida}
                rotuloFinal={rotuloFinal}
                efeitosDoPalco={efeitosDoPalcoNaCena}
                onNo={setEvento}
                onProgresso={aoMudarEstado}
                onMudancaDeCena={aoMudarDeCena}
                onFim={aoTerminar}
            >
                <Palco cena={cena} evento={ida ? null : evento} reduzirMovimento={reduzirMovimento} onIdaFim={aoTerminarIda} />
            </Dialogo>
        </ContextoDaViagem.Provider>
    );
}
