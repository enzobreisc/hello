import './escritorio2015.css';

import { cenarioDe, Cenario2015, Dev2015 } from './Arte2015';
import type { PacoteDoEscritorio } from '../registro';

const pacote: PacoteDoEscritorio = {
    Cenario: Cenario2015,
    Dev: Dev2015,
    pilula: '2015 · JavaScript',
    // A porta só abre depois do fechamento lido: antes disso, o cenário de 5 tarefas feitas ainda é o de setembro.
    epocaDoCenario: (feitas, portaAberta) => (portaAberta ? 'dez' : cenarioDe(Math.min(feitas, 4))),
};

export default pacote;
