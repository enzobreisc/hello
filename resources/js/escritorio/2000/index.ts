import './escritorio2000.css';

import { cenarioDe, Cenario2000, Dev2000 } from './Arte2000';
import type { PacoteDoEscritorio } from '../registro';

const pacote: PacoteDoEscritorio = {
    Cenario: Cenario2000,
    Dev: Dev2000,
    pilula: '2000 · PHP',
    // A porta só abre depois do fechamento lido: antes disso, o cenário de 5 tarefas feitas ainda é o de dezembro "trancado" (mar).
    epocaDoCenario: (feitas, portaAberta) => (portaAberta ? 'dez' : cenarioDe(Math.min(feitas, 4))),
    // Com a porta aberta o dev está de pé, ao lado da cadeira vazia (tela aprovada desktop-porta.html).
    varianteDoDev: (_feitas, portaAberta) => (portaAberta ? 'de-pe' : 'sentado'),
};

export default pacote;
