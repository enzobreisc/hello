import './escritorio1989.css';

import { cenarioDe, Cenario1989, Dev1989 } from './Arte1989';
import type { PacoteDoEscritorio } from '../registro';

const pacote: PacoteDoEscritorio = {
    Cenario: Cenario1989,
    Dev: Dev1989,
    pilula: '1989 · C',
    // A porta só abre depois do fechamento lido: antes disso, o cenário de 5 tarefas feitas ainda é o de março.
    epocaDoCenario: (feitas, portaAberta) => (portaAberta ? 'dez' : cenarioDe(Math.min(feitas, 4))),
};

export default pacote;
