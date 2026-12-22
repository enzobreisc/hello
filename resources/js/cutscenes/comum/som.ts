/**
 * Núcleo do som das cenas: um único AudioContext, uma única saída (volume mestre) e um único
 * interruptor de mudo, compartilhados por todos os palcos, pelas idas e pelo botão da barra do diálogo.
 *
 * - Começa desligado. A escolha do jogador fica em localStorage e vale para todas as cenas e visitas.
 * - O navegador só deixa o áudio começar depois de um gesto. Se a preferência salva é "ligado", o botão já
 *   aparece ligado e o contexto nasce no primeiro clique ou tecla da página.
 * - Os dois conjuntos de timbres (somAbertura.ts e somFinal.ts) só desenham sons em cima de `audio()`.
 */
import { useSyncExternalStore } from 'react';

export const CHAVE_DO_SOM = 'hello.som';

export interface Audio {
    ctx: AudioContext;
    mestre: GainNode;
    /** Dois segundos de ruído branco, para chiados e laços. */
    ruido: AudioBuffer;
}

type Ouvinte = () => void;

let ligado = lerPreferencia();
let nucleo: Audio | null = null;
const ouvintes = new Set<Ouvinte>();

function lerPreferencia(): boolean {
    try {
        return typeof localStorage !== 'undefined' && localStorage.getItem(CHAVE_DO_SOM) === '1';
    } catch {
        return false;
    }
}

function gravarPreferencia(valor: boolean) {
    try {
        localStorage.setItem(CHAVE_DO_SOM, valor ? '1' : '0');
    } catch {
        /* armazenamento bloqueado: vale só nesta visita */
    }
}

function avisar() {
    ouvintes.forEach((f) => f());
}

function criar(): Audio | null {
    if (nucleo) {
        return nucleo;
    }
    if (typeof window === 'undefined') {
        return null;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) {
        return null;
    }
    const ctx = new Ctor();
    const mestre = ctx.createGain();
    mestre.gain.value = 0.5;
    mestre.connect(ctx.destination);
    const n = ctx.sampleRate * 2;
    const ruido = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < n; i++) {
        d[i] = Math.random() * 2 - 1;
    }
    nucleo = { ctx, mestre, ruido };
    return nucleo;
}

/** A preferência do jogador (o botão aparece ligado), mesmo antes do primeiro gesto da visita. */
export function somLigado(): boolean {
    return ligado;
}

/** Avisa quando o jogador liga ou desliga, e quando o áudio fica pronto depois do primeiro gesto. */
export function aoMudarSom(f: Ouvinte): () => void {
    ouvintes.add(f);
    return () => {
        ouvintes.delete(f);
    };
}

/** O áudio, só se estiver ligado e o navegador já tiver liberado o contexto. */
export function audio(): Audio | null {
    return ligado && nucleo && nucleo.ctx.state === 'running' ? nucleo : null;
}

function definir(valor: boolean) {
    ligado = valor;
    gravarPreferencia(valor);
    if (valor) {
        // Dentro de um gesto: pode criar e liberar o contexto agora.
        const a = criar();
        void a?.ctx.resume().then(avisar);
    } else {
        void nucleo?.ctx.suspend();
    }
    avisar();
}

/** Liga ou desliga o som para todas as cenas. Chame dentro de um clique ou tecla do jogador. */
export function alternarSom() {
    definir(!ligado);
}

/** Só para testes: volta ao estado de uma visita nova. */
export function reiniciarSomParaTestes() {
    ligado = lerPreferencia();
    nucleo = null;
    ouvintes.clear();
    esperarPrimeiroGesto();
}

export function useSomLigado(): boolean {
    return useSyncExternalStore(
        aoMudarSom,
        () => ligado,
        () => false,
    );
}

/** Preferência "ligado" salva: o primeiro gesto da visita libera o contexto. */
function esperarPrimeiroGesto() {
    if (typeof window === 'undefined' || !ligado) {
        return;
    }
    const acordar = () => {
        window.removeEventListener('pointerdown', acordar, true);
        window.removeEventListener('keydown', acordar, true);
        if (!ligado) {
            return;
        }
        const a = criar();
        void a?.ctx.resume().then(avisar);
    };
    window.addEventListener('pointerdown', acordar, true);
    window.addEventListener('keydown', acordar, true);
}

esperarPrimeiroGesto();

export function normalizar(s: string): string {
    return s
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase();
}
