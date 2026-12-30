import './escritorio1985.css';

import { cenarioDe, Cenario1985, Dev1985 } from './Arte1985';
import type { PacoteDoEscritorio } from '../registro';

const pacote: PacoteDoEscritorio = {
    Cenario: Cenario1985,
    Dev: Dev1985,
    pilula: '1985 · Assembly',
    // A porta só abre depois do fechamento lido: antes disso, o cenário de 5 tarefas feitas ainda é o de março.
    epocaDoCenario: (feitas, portaAberta) => (portaAberta ? 'dez' : cenarioDe(Math.min(feitas, 4))),
};

export default pacote;
