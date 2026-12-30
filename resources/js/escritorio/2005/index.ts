import './escritorio2005.css';

import { cenarioDe, Cenario2005, Dev2005 } from './Arte2005';
import type { PacoteDoEscritorio } from '../registro';

const pacote: PacoteDoEscritorio = {
    Cenario: Cenario2005,
    Dev: Dev2005,
    pilula: '2005 · SQL',
    // A porta só abre depois do fechamento lido: antes disso, o cenário de 5 tarefas feitas ainda é o de junho.
    epocaDoCenario: (feitas, portaAberta) => (portaAberta ? 'dez' : cenarioDe(Math.min(feitas, 4))),
};

export default pacote;
