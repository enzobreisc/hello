import './escritorio2026.css';

import { usePage } from '@inertiajs/react';

import type { PacoteDoEscritorio } from '../registro';
import { Cenario2026, cenarioDe, Dev2026 } from './Arte2026';
import type { EpocaDoCenario } from './Arte2026';
import { QuadroPorDentro2026 } from './QuadroPorDentro2026';

/** O que a prop `escritorio.estado` da página traz sobre as lembranças (app/Escritorio/EstadoDoEscritorio): só a fase de cada uma. */
type PropsComEstado = {
    escritorio?: { estado?: { lembrancas?: { fase: number }[] } } | null;
};

/**
 * As fases cujas lembranças o jogador ganhou, como o servidor as derivou de `progressos` (app/Escritorio/Lembrancas).
 * O cliente só lê: não grava lembrança, marco nem ponto. Fora de uma página do Inertia (testes da arte), é lista vazia.
 */
export function lembrancasDaPagina(props: PropsComEstado | undefined): number[] {
    const lista = props?.escritorio?.estado?.lembrancas;
    return Array.isArray(lista) ? lista.map((l) => l?.fase).filter((f): f is number => Number.isInteger(f)) : [];
}

function useLembrancasGanhas(): number[] {
    try {
        // eslint-disable-next-line react-hooks/rules-of-hooks
        return lembrancasDaPagina(usePage<PropsComEstado>().props);
    } catch {
        return [];
    }
}

/** O cenário de 2026: a arte pura, o quadro "Por dentro" e a parede de lembranças alimentada pelo que o servidor derivou. */
function Cenario({ epoca, feitas }: { epoca: EpocaDoCenario; feitas: number }) {
    return (
        <>
            <Cenario2026 epoca={epoca} feitas={feitas} lembrancas={useLembrancasGanhas()} />
            <QuadroPorDentro2026 />
        </>
    );
}

const pacote: PacoteDoEscritorio = {
    Cenario,
    Dev: Dev2026,
    pilula: '2026 · Agentes de IA',
    // A porta só abre depois do fechamento lido: antes disso, o cenário de 5 tarefas feitas ainda é o de março.
    epocaDoCenario: (feitas, portaAberta) => (portaAberta ? 'dez' : cenarioDe(Math.min(feitas, 4))),
};

export default pacote;
