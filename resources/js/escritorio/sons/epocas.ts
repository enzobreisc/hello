/**
 * O timbre de cada época. Cada entrada tem o `selo` (o texto do aviso visual) e `tocar`, que desenha o som.
 * `curto` é verdadeiro com `prefers-reduced-motion`: um toque só, sem repetição.
 * Os textos aqui são do jogo e vão para a tela como texto (nunca como marcação).
 */
import { notas, sopro, tom } from './sintese';
import type { AnoDoEscritorio, EventoDeSom } from './tipos';

export interface Timbre {
    selo: string;
    tocar: (curto: boolean) => void;
}

type Epoca = Record<EventoDeSom, Timbre>;

/** Telefone de disco: dois toques longos de campainha (trinado rápido) e uma pausa. */
function campainha(curto: boolean) {
    const toques = curto ? 1 : 2;
    for (let i = 0; i < toques; i++) {
        const base = i * 1.1;
        for (let k = 0; k < 14; k++) {
            tom(k % 2 ? 480 : 440, 0.034, 'square', 0.07, base + k * 0.035);
        }
    }
}

/** Fax: tom de chamada, a negociação em dois tons e a agulha da matricial. */
function fax(curto: boolean) {
    tom(1100, 0.35, 'sine', 0.08);
    tom(2100, 0.3, 'sine', 0.07, 0.45);
    tom(1650, 0.18, 'sine', 0.07, 0.85);
    tom(1850, 0.18, 'sine', 0.07, 1.05);
    if (curto) return;
    for (let i = 0; i < 18; i++) sopro(0.03, 0.07, 4200, 1.3 + i * 0.05, 'bandpass');
}

/** Modem discando: tons DTMF seguidos do chiado de conexão. */
function modem(curto: boolean) {
    notas([697, 770, 852, 941], 0.09, 0.07, 'sine', 0.07);
    tom(1300, 0.25, 'sine', 0.06, 0.45);
    tom(2250, 0.25, 'sine', 0.06, 0.72);
    if (curto) return;
    sopro(0.9, 0.05, 2600, 1.0, 'bandpass');
    tom(1200, 0.5, 'sawtooth', 0.025, 1.0, 2400);
}

/** Teclas, da mecânica ao silêncio do notebook. */
const teclaMecanica = () => sopro(0.035, 0.14, 2800, 0, 'bandpass');
const teclaMatricial = () => {
    sopro(0.028, 0.1, 3600, 0, 'bandpass');
    tom(160, 0.02, 'square', 0.04);
};
const teclaMembrana = () => sopro(0.022, 0.07, 1800, 0, 'bandpass');
const teclaNotebook = () => sopro(0.018, 0.05, 2200, 0, 'bandpass');
const teclaTela = () => tom(1500, 0.012, 'sine', 0.025);

const sinoDaPorta = () => notas([784, 988, 1175], 0.11, 0.2, 'triangle', 0.09);
const campainhaDaPorta = () => notas([660, 523], 0.22, 0.34, 'sine', 0.1);

export const EPOCAS: Record<AnoDoEscritorio, Epoca> = {
    1985: {
        aviso: { selo: 'Telefone tocando', tocar: campainha },
        tecla: { selo: 'Teclado mecânico', tocar: teclaMecanica },
        porta: { selo: 'Campainha da porta', tocar: campainhaDaPorta },
    },
    1989: {
        aviso: { selo: 'Fax chegando', tocar: fax },
        tecla: { selo: 'Matricial batendo', tocar: teclaMatricial },
        porta: { selo: 'Campainha da porta', tocar: campainhaDaPorta },
    },
    2000: {
        aviso: { selo: 'Modem discando', tocar: modem },
        tecla: { selo: 'Teclado de membrana', tocar: teclaMembrana },
        porta: { selo: 'Sininho da porta', tocar: sinoDaPorta },
    },
    2005: {
        aviso: {
            selo: 'Mensagem nova no mensageiro',
            tocar: (curto) => {
                notas([1175, 1568], 0.12, 0.16, 'sine', 0.1);
                if (!curto) notas([1175, 1568], 0.12, 0.16, 'sine', 0.07, 0.7);
            },
        },
        tecla: { selo: 'Teclado do desktop', tocar: teclaMembrana },
        porta: { selo: 'Sininho da porta', tocar: sinoDaPorta },
    },
    2015: {
        aviso: { selo: 'Notificação no chat', tocar: () => notas([880, 1320], 0.09, 0.14, 'sine', 0.09) },
        tecla: { selo: 'Teclado do notebook', tocar: teclaNotebook },
        porta: { selo: 'Campainha do coworking', tocar: campainhaDaPorta },
    },
    2026: {
        aviso: {
            selo: 'Alerta no painel',
            tocar: (curto) => {
                tom(740, 0.12, 'triangle', 0.09);
                tom(740, 0.12, 'triangle', 0.09, 0.2);
                if (!curto) tom(988, 0.2, 'triangle', 0.09, 0.4);
            },
        },
        tecla: { selo: 'Toque na tela', tocar: teclaTela },
        porta: { selo: 'Porta da sala', tocar: () => notas([523, 659], 0.1, 0.16, 'sine', 0.08) },
    },
};

export function timbreDe(ano: number, evento: EventoDeSom): Timbre | null {
    return EPOCAS[ano as AnoDoEscritorio]?.[evento] ?? null;
}
